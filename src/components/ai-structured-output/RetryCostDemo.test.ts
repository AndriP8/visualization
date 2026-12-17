import { describe, expect, it } from "vitest";
import { simulate } from "./RetryCostDemo";

describe("simulate", () => {
	it("is deterministic for a given seed", () => {
		const a = simulate(0.35, 1000, 6.25, 42);
		const b = simulate(0.35, 1000, 6.25, 42);
		expect(a).toEqual(b);
	});

	it("keeps retry outcomes stable across pricing changes", () => {
		const cheap = simulate(0.35, 1000, 1, 42);
		const expensive = simulate(0.35, 1000, 10, 42);
		expect(expensive.naive.requestsSent).toBe(cheap.naive.requestsSent);
		expect(expensive.naive.tokensUsed).toBe(cheap.naive.tokensUsed);
		expect(expensive.naive.dollarCost).toBeGreaterThan(cheap.naive.dollarCost);
	});
});
