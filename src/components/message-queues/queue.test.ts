import { describe, expect, it } from "vitest";
import {
	averageWait,
	buildDeliveryTimeline,
	createRetryState,
	createThroughputState,
	POISON_MESSAGE_ID,
	simulateDeliveryModel,
	simulateOrdering,
	stepRetry,
	stepThroughput,
} from "./queue";

const keepUp = {
	produceRate: 1,
	consumeRate: 1,
	capacity: 5,
	policy: "block" as const,
};

describe("stepThroughput", () => {
	it("never lets the queue exceed its capacity", () => {
		let state = createThroughputState();
		for (let tick = 0; tick < 50; tick++) {
			state = stepThroughput(state, {
				produceRate: 3,
				consumeRate: 1,
				capacity: 4,
				policy: "block",
			}).state;
			expect(state.queue.length).toBeLessThanOrEqual(4);
		}
	});

	it("blocks the producer when the queue is full", () => {
		const result = stepThroughput(createThroughputState(), {
			produceRate: 3,
			consumeRate: 0,
			capacity: 2,
			policy: "block",
		});

		expect(result.state.queue).toHaveLength(2);
		expect(result.state.pending).toHaveLength(1);
		expect(result.accepted).toBe(2);
		expect(result.blocked).toBe(1);
		expect(result.dropped).toBe(0);
	});

	it("accounts for every produced message under block", () => {
		let state = createThroughputState();
		let produced = 0;

		for (let tick = 0; tick < 10; tick++) {
			state = stepThroughput(state, {
				produceRate: 3,
				consumeRate: 1,
				capacity: 3,
				policy: "block",
			}).state;
			produced += 3;
			expect(state.accepted + state.pending.length + state.dropped).toBe(
				produced,
			);
		}

		expect(state.pending.length).toBeGreaterThan(0);
	});

	it("drains the backlog when the consumer catches up", () => {
		let state = createThroughputState();
		const overproduce = {
			produceRate: 3,
			consumeRate: 0,
			capacity: 2,
			policy: "block" as const,
		};

		for (let tick = 0; tick < 3; tick++) {
			state = stepThroughput(state, overproduce).state;
		}
		expect(state.pending).toHaveLength(7);

		const draining = {
			produceRate: 0,
			consumeRate: 3,
			capacity: 2,
			policy: "block" as const,
		};
		let previous = state.pending.length;

		for (let tick = 0; tick < 5; tick++) {
			state = stepThroughput(state, draining).state;
			expect(state.pending.length).toBeLessThanOrEqual(previous);
			previous = state.pending.length;
		}

		expect(state.pending).toHaveLength(0);
		expect(state.queue).toHaveLength(0);
		expect(state.delivered).toBe(9);
	});

	it("counts time in the backlog as wait time", () => {
		let state = stepThroughput(createThroughputState(), {
			produceRate: 2,
			consumeRate: 0,
			capacity: 1,
			policy: "block",
		}).state;

		for (let tick = 0; tick < 2; tick++) {
			state = stepThroughput(state, {
				produceRate: 0,
				consumeRate: 1,
				capacity: 1,
				policy: "block",
			}).state;
		}

		expect(state.delivered).toBe(2);
		expect(state.totalWaitTicks).toBe(3);
		expect(averageWait(state)).toBe(1.5);
	});

	it("drops the newest messages when the queue is full", () => {
		const result = stepThroughput(createThroughputState(), {
			produceRate: 3,
			consumeRate: 0,
			capacity: 2,
			policy: "drop",
		});

		expect(result.state.queue.map((message) => message.id)).toEqual([0, 1]);
		expect(result.accepted).toBe(2);
		expect(result.dropped).toBe(1);
		expect(result.blocked).toBe(0);
	});

	it("drains at the consume rate and leaves the rest queued", () => {
		let state = createThroughputState();
		state = stepThroughput(state, {
			produceRate: 5,
			consumeRate: 0,
			capacity: 10,
			policy: "block",
		}).state;

		const result = stepThroughput(state, {
			produceRate: 0,
			consumeRate: 2,
			capacity: 10,
			policy: "block",
		});

		expect(result.delivered).toBe(2);
		expect(result.state.queue).toHaveLength(3);
	});

	it("reports zero wait when production and consumption match", () => {
		let state = createThroughputState();
		for (let tick = 0; tick < 10; tick++) {
			state = stepThroughput(state, keepUp).state;
		}

		expect(state.delivered).toBe(10);
		expect(averageWait(state)).toBe(0);
	});

	it("reports a growing wait when production outpaces consumption", () => {
		let state = createThroughputState();
		for (let tick = 0; tick < 5; tick++) {
			state = stepThroughput(state, {
				produceRate: 2,
				consumeRate: 1,
				capacity: 20,
				policy: "block",
			}).state;
		}

		expect(averageWait(state)).toBeGreaterThan(0);
	});

	it("keeps dropping when the mismatch is permanent", () => {
		let state = createThroughputState();
		for (let tick = 0; tick < 20; tick++) {
			state = stepThroughput(state, {
				produceRate: 3,
				consumeRate: 1,
				capacity: 4,
				policy: "drop",
			}).state;
		}

		expect(state.queue.length).toBeGreaterThan(0);
		expect(state.queue.length).toBeLessThanOrEqual(4);
		expect(state.dropped).toBeGreaterThan(0);
		expect(state.delivered).toBe(20);
	});

	it("loses messages instead of queueing them under drop", () => {
		let state = createThroughputState();
		let produced = 0;

		for (let tick = 0; tick < 10; tick++) {
			state = stepThroughput(state, {
				produceRate: 3,
				consumeRate: 1,
				capacity: 2,
				policy: "drop",
			}).state;
			produced += 3;
		}

		expect(state.pending).toHaveLength(0);
		expect(state.dropped).toBeGreaterThan(0);
		expect(state.accepted + state.dropped).toBe(produced);
	});
});

describe("simulateDeliveryModel", () => {
	it("delivers each work-queue message to exactly one consumer", () => {
		const view = simulateDeliveryModel({ mode: "work-queue", restart: true });

		for (const event of view.events) {
			const deliveries = [event.consumerA, event.consumerB].filter(
				(cell) => cell === "delivered",
			);
			expect(deliveries).toHaveLength(1);
		}
		expect(view.consumerASeen + view.consumerBSeen).toBe(5);
	});

	it("hands a work-queue message to the other consumer while one is offline", () => {
		const view = simulateDeliveryModel({ mode: "work-queue", restart: true });
		const shipped = view.events.find((event) => event.id === "m3");

		expect(shipped?.consumerA).toBe("not-sent");
		expect(shipped?.consumerB).toBe("delivered");
	});

	it("fans every published message out to every subscriber", () => {
		const view = simulateDeliveryModel({ mode: "pubsub", restart: false });

		expect(view.events.every((event) => event.consumerB === "delivered")).toBe(
			true,
		);
		expect(view.consumerASeen).toBe(5);
		expect(view.consumerBSeen).toBe(5);
	});

	it("makes an offline pub/sub subscriber miss the messages sent meanwhile", () => {
		const view = simulateDeliveryModel({ mode: "pubsub", restart: true });
		const shipped = view.events.find((event) => event.id === "m3");

		expect(shipped?.consumerA).toBe("missed");
		expect(view.consumerASeen).toBe(4);
		expect(view.consumerBSeen).toBe(5);
	});

	it("lets a log consumer replay the message it missed from its offset", () => {
		const view = simulateDeliveryModel({ mode: "log", restart: true });
		const shipped = view.events.find((event) => event.id === "m3");

		expect(shipped?.consumerA).toBe("replayed");
		expect(view.consumerASeen).toBe(5);
		expect(view.consumerBSeen).toBe(5);
	});
});

describe("simulateOrdering", () => {
	it("applies one account's updates out of order on a shared queue", () => {
		const view = simulateOrdering("shared");
		const account = view.accounts.find((item) => item.key === "acct-42");

		expect(view.applyOrder).toEqual([2, 3, 4, 1]);
		expect(account?.stale).toBe(true);
		expect(account?.finalValue).toBe("name = Alice");
		expect(account?.finalVersion).toBe(1);
	});

	it("keeps per-key order when the partition key picks the consumer", () => {
		const view = simulateOrdering("partitioned");

		expect(view.applyOrder).toEqual([2, 4, 1, 3]);
		expect(view.accounts.every((account) => !account.stale)).toBe(true);
	});

	it("sends every event for a key to the same consumer when partitioned", () => {
		const view = simulateOrdering("partitioned");
		const account42 = view.assignments.filter(
			(item) => item.event.key === "acct-42",
		);

		expect(account42.map((item) => item.consumer)).toEqual([1, 1]);
		expect(account42.map((item) => item.event.version)).toEqual([1, 2]);
	});
});

describe("buildDeliveryTimeline", () => {
	it("loses the message when at-most-once crashes before processing", () => {
		const timeline = buildDeliveryTimeline({
			guarantee: "at-most-once",
			crashPoint: "before-processing",
			idempotent: false,
		});

		expect(timeline.lost).toBe(true);
		expect(timeline.effects).toBe(0);
		expect(timeline.stages.at(-1)?.title).toBe("Crash before processing");
	});

	it("applies the effect twice when at-least-once crashes before the ack", () => {
		const timeline = buildDeliveryTimeline({
			guarantee: "at-least-once",
			crashPoint: "after-processing",
			idempotent: false,
		});

		expect(timeline.lost).toBe(false);
		expect(timeline.effects).toBe(2);
		expect(timeline.duplicateDeliveries).toBe(1);
	});

	it("suppresses the duplicate with an idempotency key", () => {
		const timeline = buildDeliveryTimeline({
			guarantee: "at-least-once",
			crashPoint: "after-processing",
			idempotent: true,
		});

		expect(timeline.lost).toBe(false);
		expect(timeline.effects).toBe(1);
		expect(timeline.stages.map((stage) => stage.title)).toContain(
			"Duplicate suppressed",
		);
	});

	it("redelivers without a duplicate effect when the crash is before processing", () => {
		const timeline = buildDeliveryTimeline({
			guarantee: "at-least-once",
			crashPoint: "before-processing",
			idempotent: false,
		});

		expect(timeline.effects).toBe(1);
		expect(timeline.lost).toBe(false);
	});
});

describe("stepRetry", () => {
	it("moves the poison message to the dead-letter queue and delivers the good messages", () => {
		const config = { maxAttempts: 3, baseDelayTicks: 2 };
		let state = createRetryState();
		let guard = 0;

		while (!state.done && guard < 20) {
			state = stepRetry(state, config);
			guard++;
		}

		expect(state.delivered).toEqual(["msg-1", "msg-2", "msg-3"]);
		expect(state.deadLetter).toHaveLength(1);
		expect(state.deadLetter[0].id).toBe(POISON_MESSAGE_ID);
		expect(state.deadLetter[0].attempts).toBe(3);
		expect(state.done).toBe(true);
	});

	it("backs off further after every failure", () => {
		const config = { maxAttempts: 3, baseDelayTicks: 2 };
		let state = createRetryState();

		while (!state.done) {
			state = stepRetry(state, config);
		}

		const failures = state.log.filter((entry) => entry.kind === "failed");
		expect(failures.map((entry) => entry.delay)).toEqual([2, 4]);
	});

	it("keeps delivering good messages between the poison retries", () => {
		const config = { maxAttempts: 3, baseDelayTicks: 2 };
		let state = createRetryState();

		while (!state.done) {
			state = stepRetry(state, config);
		}

		const kinds = state.log.map((entry) => entry.kind);
		expect(kinds).toEqual([
			"failed",
			"delivered",
			"delivered",
			"delivered",
			"failed",
			"dead-lettered",
		]);
	});

	it("respects a lower attempt limit", () => {
		const config = { maxAttempts: 2, baseDelayTicks: 2 };
		let state = createRetryState();

		while (!state.done) {
			state = stepRetry(state, config);
		}

		expect(state.deadLetter[0].attempts).toBe(2);
		expect(state.log.filter((entry) => entry.kind === "failed")).toHaveLength(
			1,
		);
	});

	it("does nothing once finished", () => {
		const config = { maxAttempts: 2, baseDelayTicks: 2 };
		let state = createRetryState();

		while (!state.done) {
			state = stepRetry(state, config);
		}

		expect(stepRetry(state, config)).toBe(state);
	});
});
