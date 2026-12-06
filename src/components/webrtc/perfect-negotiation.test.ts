import { describe, expect, it } from "vitest";
import { NEGOTIATION_STEPS } from "./perfect-negotiation";

describe("NEGOTIATION_STEPS", () => {
	it("shows both peers implicitly rolling back before answering", () => {
		expect(NEGOTIATION_STEPS.naive[3]).toMatchObject({
			stateA: "have-remote-offer",
			stateB: "have-remote-offer",
		});
	});

	it("ends with crossed answers rejected in stable state", () => {
		const last = NEGOTIATION_STEPS.naive.at(-1);
		expect(last).toMatchObject({ stateA: "stable", stateB: "stable" });
		expect(last?.events.map((event) => event.text).join(" ")).toContain(
			"InvalidStateError",
		);
	});

	it("resolves the perfect-negotiation collision to stable", () => {
		const [collision, resolved] = NEGOTIATION_STEPS.perfect.slice(-2);
		expect(collision).toMatchObject({
			stateA: "have-local-offer",
			stateB: "have-remote-offer",
		});
		expect(resolved).toMatchObject({
			stateA: "stable",
			stateB: "stable",
		});
	});

	it("shows both offers outstanding before the tie-break", () => {
		expect(NEGOTIATION_STEPS.perfect[2]).toMatchObject({
			stateA: "have-local-offer",
			stateB: "have-local-offer",
		});
	});
});
