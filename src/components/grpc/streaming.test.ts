import { describe, expect, it } from "vitest";
import {
	buildGrpcFrames,
	buildStreamingPlan,
	callAt,
	DEADLINE_SCENARIOS,
	type DeadlineScenario,
	propagateDeadline,
} from "./streaming";

describe("streaming message counts", () => {
	it("counts one message each way for unary calls", () => {
		const plan = buildStreamingPlan("unary", 5);
		expect(plan.requestCount).toBe(1);
		expect(plan.responseCount).toBe(1);
		expect(plan.steps).toHaveLength(2);
	});

	it("counts one request and many responses for server streaming", () => {
		const plan = buildStreamingPlan("server", 4);
		expect(plan.requestCount).toBe(1);
		expect(plan.responseCount).toBe(4);
		expect(
			plan.steps.filter((step) => step.direction === "response"),
		).toHaveLength(4);
	});

	it("counts many requests and one response for client streaming", () => {
		const plan = buildStreamingPlan("client", 3);
		expect(plan.requestCount).toBe(3);
		expect(plan.responseCount).toBe(1);
		expect(plan.steps.at(-1)?.direction).toBe("response");
	});

	it("interleaves both directions for bidirectional streaming", () => {
		const plan = buildStreamingPlan("bidi", 3);
		expect(plan.requestCount).toBe(3);
		expect(plan.responseCount).toBe(3);
		expect(plan.steps.map((step) => step.direction)).toEqual([
			"request",
			"response",
			"request",
			"response",
			"request",
			"response",
		]);
	});
});

describe("deadline expiry", () => {
	it("lets a call without a deadline run until the work finishes", () => {
		const scenario = DEADLINE_SCENARIOS.none;
		expect(callAt({ scenario, elapsedMs: 2000 }).outcome).toBe("running");
		expect(callAt({ scenario, elapsedMs: 8000 }).outcome).toBe("ok");
	});

	it("fails the call when the deadline passes before the work finishes", () => {
		const snapshot = callAt({
			scenario: DEADLINE_SCENARIOS.deadline,
			elapsedMs: 3000,
		});
		expect(snapshot.outcome).toBe("deadline-exceeded");
		expect(snapshot.serverWorkMs).toBe(3000);
		expect(snapshot.serverStopped).toBe(true);
		expect(snapshot.remainingMs).toBe(0);
	});

	it("keeps the result OK when the server finishes inside the deadline", () => {
		const scenario: DeadlineScenario = {
			mode: "deadline",
			deadlineMs: 3000,
			workMs: 2000,
			cancelAtMs: null,
		};
		expect(callAt({ scenario, elapsedMs: 2000 }).outcome).toBe("ok");
	});

	it("stops the server when the caller cancels", () => {
		const scenario: DeadlineScenario = {
			mode: "cancel",
			deadlineMs: null,
			workMs: 8000,
			cancelAtMs: 1500,
		};
		expect(callAt({ scenario, elapsedMs: 1400 }).outcome).toBe("running");
		const cancelled = callAt({ scenario, elapsedMs: 1500 });
		expect(cancelled.outcome).toBe("cancelled");
		expect(cancelled.serverWorkMs).toBe(1500);
		expect(cancelled.serverStopped).toBe(true);
	});
});

describe("deadline propagation", () => {
	it("passes the time remaining, not a fresh timeout", () => {
		const budgets = propagateDeadline(3000, [
			{ name: "Gateway", workMs: 400 },
			{ name: "Orders", workMs: 700 },
			{ name: "Inventory", workMs: 4000 },
		]);
		expect(budgets.map((hop) => hop.budgetMs)).toEqual([3000, 2600, 1900]);
	});
});

describe("gRPC over HTTP/2 frames", () => {
	it("puts the real status in trailers for native gRPC", () => {
		const flow = buildGrpcFrames({
			transport: "native",
			status: "deadline-exceeded",
			responseCount: 2,
		});
		expect(flow.response[0]?.lines).toContain(":status: 200");
		expect(flow.response.at(-1)?.kind).toBe("TRAILERS");
		expect(flow.response.at(-1)?.lines).toContain("grpc-status: 4");
		expect(flow.browserCanReadStatus).toBe(false);
		expect(flow.request.filter((frame) => frame.kind === "DATA")).toHaveLength(
			1,
		);
	});

	it("moves the status into the body for gRPC-Web", () => {
		const flow = buildGrpcFrames({
			transport: "web",
			status: "ok",
			responseCount: 2,
		});
		expect(flow.response.some((frame) => frame.kind === "TRAILERS")).toBe(
			false,
		);
		expect(flow.response.at(-1)?.lines).toContain("grpc-status: 0");
		expect(flow.browserCanReadStatus).toBe(true);
	});

	it("puts a trailers-only status in the response headers", () => {
		const flow = buildGrpcFrames({
			transport: "web",
			status: "deadline-exceeded",
			responseCount: 2,
			trailersOnly: true,
		});

		expect(flow.response).toHaveLength(1);
		expect(flow.response[0]?.lines).toContain("grpc-status: 4");
		expect(flow.response[0]?.lines).toContain(
			"grpc-message: deadline exceeded",
		);
		expect(flow.response.some((frame) => frame.kind === "TRAILERS")).toBe(
			false,
		);
		expect(flow.browserCanReadStatus).toBe(true);
	});

	it("puts a native trailers-only status in readable headers", () => {
		const flow = buildGrpcFrames({
			transport: "native",
			status: "deadline-exceeded",
			responseCount: 2,
			trailersOnly: true,
		});

		expect(flow.response).toHaveLength(1);
		expect(flow.response[0]?.kind).toBe("HEADERS");
		expect(flow.response[0]?.lines).toContain("grpc-status: 4");
		expect(flow.browserCanReadStatus).toBe(true);
	});
});
