import { describe, expect, it } from "vitest";
import {
	drainLeaky,
	enqueueLeaky,
	evaluateDistributed,
	evaluateScope,
	evaluateWindow,
	refillBucket,
	type ScopeRequest,
	sendBurst,
	type WindowRequest,
} from "./limiter";

describe("token bucket", () => {
	it("accepts a burst until the bucket is empty", () => {
		const result = sendBurst(5, 5);

		expect(result).toEqual({ tokens: 0, accepted: 5, rejected: 0 });
		expect(sendBurst(result.tokens, 1).accepted).toBe(0);
	});

	it("accepts one request when the capacity is one", () => {
		const result = sendBurst(1, 3);

		expect(result.accepted).toBe(1);
		expect(result.rejected).toBe(2);
	});

	it("refills at the configured rate and clamps at capacity", () => {
		expect(refillBucket(0, { capacity: 5, refillRate: 2 })).toBe(2);
		expect(refillBucket(2, { capacity: 5, refillRate: 2, ticks: 2 })).toBe(5);
		expect(refillBucket(0, { capacity: 5, refillRate: 0 })).toBe(0);
	});
});

describe("leaky bucket", () => {
	it("queues up to capacity and drops the overflow", () => {
		const result = enqueueLeaky({ queued: 0, capacity: 5, incoming: 10 });

		expect(result.queued).toBe(5);
		expect(result.accepted).toBe(5);
		expect(result.overflowed).toBe(5);
	});

	it("drains at a steady rate", () => {
		expect(drainLeaky({ queued: 5, drainRate: 2 })).toEqual({
			queued: 3,
			delivered: 2,
		});
		expect(drainLeaky({ queued: 0, drainRate: 2 })).toEqual({
			queued: 0,
			delivered: 0,
		});
	});

	it("handles a capacity of one", () => {
		const result = enqueueLeaky({ queued: 0, capacity: 1, incoming: 3 });

		expect(result.accepted).toBe(1);
		expect(result.overflowed).toBe(2);
		expect(drainLeaky({ queued: result.queued, drainRate: 1 })).toEqual({
			queued: 0,
			delivered: 1,
		});
	});
});

const boundaryRequests: WindowRequest[] = [
	...[9.2, 9.4, 9.6, 9.8, 9.9].map((time, index) => ({
		id: index + 1,
		time,
	})),
	...[10.2, 10.4, 10.6, 10.8, 10.9].map((time, index) => ({
		id: index + 6,
		time,
	})),
];

describe("window counting", () => {
	it("lets a fixed window accept twice the limit across a boundary", () => {
		const result = evaluateWindow({
			algorithm: "fixed",
			requests: boundaryRequests,
			limit: 5,
			windowSize: 10,
		});

		expect(result.accepted).toBe(10);
		expect(result.rejected).toBe(0);
	});

	it("makes a sliding window count the first burst against the second", () => {
		const result = evaluateWindow({
			algorithm: "sliding",
			requests: boundaryRequests,
			limit: 5,
			windowSize: 10,
		});

		expect(result.accepted).toBe(5);
		expect(result.rejected).toBe(5);
	});

	it("agrees inside one window", () => {
		const requests = [1, 2, 3, 4, 5].map((time) => ({ id: time, time }));

		expect(
			evaluateWindow({
				algorithm: "fixed",
				requests,
				limit: 5,
				windowSize: 10,
			}).accepted,
		).toBe(5);
		expect(
			evaluateWindow({
				algorithm: "sliding",
				requests,
				limit: 5,
				windowSize: 10,
			}).accepted,
		).toBe(5);
	});
});

const scopedRequests: ScopeRequest[] = [
	{ id: 1, time: 1, user: "alice", ip: "203.0.113.7" },
	{ id: 2, time: 2, user: "bob", ip: "203.0.113.7" },
	{ id: 3, time: 3, user: "alice", ip: "203.0.113.7" },
	{ id: 4, time: 4, user: "bob", ip: "203.0.113.7" },
	{ id: 5, time: 5, user: "carol", ip: "198.51.100.2" },
	{ id: 6, time: 6, user: "alice", ip: "203.0.113.7" },
	{ id: 7, time: 7, user: "bob", ip: "203.0.113.7" },
	{ id: 8, time: 8, user: "carol", ip: "198.51.100.2" },
	{ id: 9, time: 9, user: "carol", ip: "198.51.100.2" },
];

describe("limiter scope", () => {
	it("makes users behind one NAT share a per-IP budget", () => {
		const result = evaluateScope({
			requests: scopedRequests,
			scope: "ip",
			limit: 3,
		});

		expect(result.accepted).toBe(6);
		expect(result.counters["203.0.113.7"]).toBe(3);
		expect(result.counters["198.51.100.2"]).toBe(3);
	});

	it("gives every user a separate per-user budget", () => {
		const result = evaluateScope({
			requests: scopedRequests,
			scope: "user",
			limit: 3,
		});

		expect(result.accepted).toBe(9);
		expect(result.counters).toEqual({ alice: 3, bob: 3, carol: 3 });
	});

	it("caps the whole service with a global budget", () => {
		const result = evaluateScope({
			requests: scopedRequests,
			scope: "global",
			limit: 3,
		});

		expect(result.accepted).toBe(3);
		expect(result.rejected).toBe(6);
	});
});

describe("distributed limiter", () => {
	const servers = [
		{ id: "A", requests: 5 },
		{ id: "B", requests: 5 },
		{ id: "C", requests: 5 },
	];

	it("accepts three times the limit with local counters", () => {
		const result = evaluateDistributed({
			servers,
			limit: 5,
			mode: "local",
		});

		expect(result.accepted).toBe(15);
		expect(result.rejected).toBe(0);
		expect(result.servers.map((server) => server.accepted)).toEqual([5, 5, 5]);
	});

	it("enforces the global limit with a shared counter", () => {
		const result = evaluateDistributed({
			servers,
			limit: 5,
			mode: "shared",
		});

		expect(result.accepted).toBe(5);
		expect(result.rejected).toBe(10);
		expect(result.servers.map((server) => server.accepted)).toEqual([2, 2, 1]);
	});
});
