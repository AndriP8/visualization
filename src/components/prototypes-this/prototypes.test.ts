import { describe, expect, it } from "vitest";
import { runLostThisCase, runThisCase } from "./prototypes";

describe("runThisCase", () => {
	it("shows undefined for a standalone call in strict mode", () => {
		const reading = runThisCase("standalone");

		expect(reading.thisValue).toBe("undefined");
		expect(reading.rule).toMatch(/strict mode/);
	});

	it("uses the object before the dot for a method call", () => {
		expect(runThisCase("method").thisValue).toBe("user");
	});

	it("uses the explicit receiver for call, apply, and bind", () => {
		expect(runThisCase("call").thisValue).toBe("user");
		expect(runThisCase("apply").thisValue).toBe("user");
		expect(runThisCase("bind").thisValue).toBe("user");
	});

	it("uses the new instance for new", () => {
		expect(runThisCase("new").thisValue).toBe("new DemoDog");
	});

	it("keeps lexical this for an arrow function", () => {
		const reading = runThisCase("arrow");

		expect(reading.thisValue).toBe("user");
		expect(reading.rule).toMatch(/lexical/);
	});
});

describe("runLostThisCase", () => {
	it("loses this when the method is passed as a callback", () => {
		const reading = runLostThisCase("detached");

		expect(reading.works).toBe(false);
		expect(reading.thisValue).toBe("undefined");
	});

	it("keeps this with bind, an arrow wrapper, or a direct method call", () => {
		for (const id of ["bind", "arrow", "direct"] as const) {
			const reading = runLostThisCase(id);
			expect(reading.works).toBe(true);
			expect(reading.output).toBe("Hello, Ada");
			expect(reading.thisValue).toMatch(/^user/);
		}
	});
});
