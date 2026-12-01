import { describe, expect, it } from "vitest";
import {
	dogLayout,
	lookupProperty,
	newDogLayout,
	type PollutionPayloadId,
	simulateMerge,
	UNTRUSTED_PAYLOADS,
	type UntrustedPayload,
} from "./prototypeLookup";

function payload(id: PollutionPayloadId): UntrustedPayload {
	const found = UNTRUSTED_PAYLOADS.find((item) => item.id === id);
	if (!found) throw new Error(`Missing payload: ${id}`);
	return found;
}

describe("lookupProperty", () => {
	it("finds an own property on the first object and stops there", () => {
		const result = lookupProperty("name");

		expect(result.foundAtLabel).toBe("dog (Rex)");
		expect(result.value).toBe("Rex");
		expect(result.own).toBe(true);
		expect(result.inherited).toBe(false);
		expect(result.steps).toHaveLength(1);
	});

	it("finds an inherited property by walking the chain", () => {
		const result = lookupProperty("bark");

		expect(result.own).toBe(false);
		expect(result.inherited).toBe(true);
		expect(result.foundAtLabel).toBe("Dog.prototype");
		expect(result.value).toBe("function bark()");
		expect(result.steps.map((step) => step.nodeId)).toEqual([
			"dog",
			"dog-prototype",
		]);
	});

	it("stops at the nearest property and records shadowed copies", () => {
		const result = lookupProperty("describe");

		expect(result.foundAtLabel).toBe("dog (Rex)");
		expect(result.shadowedAt).toEqual(["Dog.prototype", "Animal.prototype"]);
		expect(result.steps).toHaveLength(1);
	});

	it("walks to null when the property is missing everywhere", () => {
		const result = lookupProperty("isAdmin");

		expect(result.foundAtId).toBeNull();
		expect(result.value).toBeNull();
		expect(result.inOperator).toBe(false);
		expect(result.steps.at(-1)?.nodeId).toBe("null");
		expect(result.steps.at(-1)?.note).toMatch(/undefined/);
	});

	it("separates hasOwnProperty from the in operator", () => {
		expect(lookupProperty("name").own).toBe(true);
		expect(lookupProperty("name").inOperator).toBe(true);
		expect(lookupProperty("bark").own).toBe(false);
		expect(lookupProperty("bark").inOperator).toBe(true);
	});
});

describe("dogLayout", () => {
	it("puts fields on the instance and methods on prototypes", () => {
		const layout = dogLayout("class");

		expect(layout.entries.find((entry) => entry.key === "name")?.location).toBe(
			"instance",
		);
		expect(layout.entries.find((entry) => entry.key === "bark")?.location).toBe(
			"Dog.prototype",
		);
		expect(layout.entries.find((entry) => entry.key === "eat")?.location).toBe(
			"Animal.prototype",
		);
	});

	it("gives class syntax and constructor functions the same layout", () => {
		const classView = dogLayout("class");
		const functionView = dogLayout("constructor-function");

		expect(classView.entries).toEqual(functionView.entries);
		expect(classView.chain).toEqual(functionView.chain);
	});
});

describe("newDogLayout", () => {
	it("puts name on the instance and methods on the chain", () => {
		const layout = newDogLayout("Rex");

		expect(layout.own).toEqual([{ key: "name", value: "Rex" }]);
		expect(layout.inherited.map((property) => property.key)).toContain("bark");
		expect(layout.prototypeLink).toBe("Dog.prototype");
	});
});

describe("simulateMerge", () => {
	it("pollutes a shared prototype through __proto__", () => {
		const result = simulateMerge(payload("proto-key"), "none");

		expect(result.sharedPrototype.isAdmin).toBe("true");
		expect(result.victimIsAdmin).toBe("true");
		expect(Object.hasOwn(result.victimOwn, "isAdmin")).toBe(false);
	});

	it("pollutes a shared prototype through constructor.prototype", () => {
		const result = simulateMerge(payload("constructor-key"), "none");

		expect(result.sharedPrototype.isAdmin).toBe("true");
		expect(result.victimIsAdmin).toBe("true");
	});

	it("rejects dangerous keys before copying them", () => {
		const result = simulateMerge(payload("proto-key"), "reject-keys");

		expect(result.rejectedKeys).toContain("__proto__");
		expect(result.sharedPrototype).toEqual({});
		expect(result.victimIsAdmin).toBeNull();
	});

	it("gives a null-prototype target nothing to inherit", () => {
		const result = simulateMerge(payload("constructor-key"), "null-prototype");

		expect(result.targetPrototype).toBe("null");
		expect(result.victimOwn).toEqual({ name: "guest" });
		expect(result.victimInherited).toEqual({});
		expect(result.victimIsAdmin).toBeNull();
	});

	it("leaves a safe payload alone", () => {
		const result = simulateMerge(payload("safe"), "none");

		expect(result.sharedPrototype).toEqual({});
		expect(result.victimOwn).toEqual({ theme: "dark", name: "guest" });
		expect(result.victimIsAdmin).toBeNull();
	});
});
