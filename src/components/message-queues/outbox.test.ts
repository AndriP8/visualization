import { describe, expect, it } from "vitest";
import { simulateOutbox } from "./outbox";

describe("simulateOutbox", () => {
	it("stays consistent when a dual write finishes", () => {
		const run = simulateOutbox({
			mode: "dual-write",
			failure: "none",
			relayRetried: false,
		});

		expect(run.verdict.kind).toBe("consistent");
		expect(run.stages.at(-1)?.state).toEqual({
			db: "committed",
			outbox: "none",
			queue: "published",
		});
	});

	it("loses the message when a dual write crashes after the database commit", () => {
		const run = simulateOutbox({
			mode: "dual-write",
			failure: "after-db",
			relayRetried: false,
		});

		expect(run.verdict.kind).toBe("lost");
		expect(run.stages.at(-1)?.state).toEqual({
			db: "committed",
			outbox: "none",
			queue: "empty",
		});
	});

	it("publishes a phantom message when the database rolls back after a direct publish", () => {
		const run = simulateOutbox({
			mode: "dual-write",
			failure: "after-publish",
			relayRetried: false,
		});

		expect(run.verdict.kind).toBe("phantom");
		expect(run.stages.at(-1)?.state).toEqual({
			db: "rolled-back",
			outbox: "none",
			queue: "published",
		});
	});

	it("recovers a pending outbox row when the relay restarts", () => {
		const pending = simulateOutbox({
			mode: "outbox",
			failure: "after-db",
			relayRetried: false,
		});
		expect(pending.verdict.kind).toBe("pending");
		expect(pending.stages.at(-1)?.state.queue).toBe("empty");

		const recovered = simulateOutbox({
			mode: "outbox",
			failure: "after-db",
			relayRetried: true,
		});
		expect(recovered.verdict.kind).toBe("recovered");
		expect(recovered.stages.at(-1)?.state).toEqual({
			db: "committed",
			outbox: "sent",
			queue: "published",
		});
	});

	it("republishes and exposes a duplicate when the relay crashes after publishing", () => {
		const run = simulateOutbox({
			mode: "outbox",
			failure: "after-publish",
			relayRetried: true,
		});

		expect(run.verdict.kind).toBe("duplicate");
		expect(run.stages.at(-1)?.state).toEqual({
			db: "committed",
			outbox: "sent",
			queue: "duplicate",
		});
	});

	it("keeps the order and the message together in a clean outbox run", () => {
		const run = simulateOutbox({
			mode: "outbox",
			failure: "none",
			relayRetried: false,
		});

		expect(run.verdict.kind).toBe("consistent");
		expect(run.stages.at(-1)?.state).toEqual({
			db: "committed",
			outbox: "sent",
			queue: "published",
		});
	});
});
