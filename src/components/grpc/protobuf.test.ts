import { describe, expect, it } from "vitest";
import {
	BASE_SCHEMA,
	compareWireSizes,
	DEMO_FIELDS,
	evaluateSchemaChange,
	fieldRows,
	fieldWireBytes,
	ROLES_FIELD,
	tagName,
	toJsonPayload,
	toProtoSchema,
	varintBytes,
} from "./protobuf";

describe("wire sizes", () => {
	it("compares the same user payload in JSON and Protobuf", () => {
		expect(toJsonPayload(DEMO_FIELDS)).toBe(
			'{"id":12345,"name":"Ada Lovelace","email":"ada@example.com","active":true}',
		);
		expect(compareWireSizes(DEMO_FIELDS)).toEqual({
			jsonBytes: 74,
			protobufBytes: 36,
			savedBytes: 38,
			percentSmaller: 51,
		});
	});

	it("keeps Protobuf smaller when repeated roles are added", () => {
		const comparison = compareWireSizes([...DEMO_FIELDS, ROLES_FIELD]);
		expect(comparison.jsonBytes).toBe(101);
		expect(comparison.protobufBytes).toBe(51);
		expect(comparison.percentSmaller).toBe(50);
	});

	it("encodes repeated values as one tag-and-value pair per item", () => {
		expect(fieldWireBytes(ROLES_FIELD)).toBe(15);
		expect(fieldWireBytes(DEMO_FIELDS[0])).toBe(3);
	});

	it("counts varint bytes at byte boundaries", () => {
		expect(varintBytes(127)).toBe(1);
		expect(varintBytes(128)).toBe(2);
		expect(varintBytes(12345)).toBe(2);
	});

	it("uses a multi-byte key above tag 15", () => {
		expect(varintBytes(16 << 3)).toBe(2);
		expect(
			fieldWireBytes({ tag: 16, name: "x", type: "string", value: "a" }),
		).toBe(4);
	});
});

describe("field tags", () => {
	it("lists the name JSON sends and the tag Protobuf sends", () => {
		const rows = fieldRows(DEMO_FIELDS);
		expect(rows[2]).toEqual({
			tag: 3,
			name: "email",
			jsonOnWire: '"email"',
			protobufBytes: 17,
		});
	});

	it("includes field names in the schema but not in field tags", () => {
		const schema = toProtoSchema(DEMO_FIELDS);
		expect(schema).toContain("string email = 3;");
		expect(fieldRows(DEMO_FIELDS)[2]?.protobufBytes).toBe(17);
	});
});

describe("schema evolution", () => {
	it("accepts a newly added field with a fresh tag", () => {
		const result = evaluateSchemaChange("add");
		expect(result.verdict).toBe("compatible");
		expect(tagName(result.nextSchema, 6)).toBe("phone");
		expect(result.tagRows.at(-1)?.tone).toBe("ignored");
	});

	it("accepts a removed field when its tag is reserved", () => {
		const result = evaluateSchemaChange("remove-reserved");
		expect(result.verdict).toBe("compatible");
		expect(result.nextSchema.reserved).toEqual([3]);
		expect(tagName(result.nextSchema, 3)).toBeNull();
	});

	it("rejects reusing a tag for a field with a new meaning", () => {
		const result = evaluateSchemaChange("reuse-tag");
		expect(result.verdict).toBe("breaking");
		expect(tagName(result.nextSchema, 3)).toBe("phone");
		expect(result.oldToNew).toContain("decodes");
		expect(result.oldToNew).toContain("phone");
	});

	it("keeps the base schema unchanged", () => {
		expect(BASE_SCHEMA.reserved).toEqual([]);
		expect(tagName(BASE_SCHEMA, 3)).toBe("email");
	});
});
