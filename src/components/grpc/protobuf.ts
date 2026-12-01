export type ProtoType = "int64" | "string" | "bool";
export type DemoValue = string | number | boolean | string[];

export interface ProtoField {
	tag: number;
	name: string;
	type: ProtoType;
	repeated?: boolean;
}

export interface DemoField extends ProtoField {
	value: DemoValue;
}

export const DEMO_FIELDS: DemoField[] = [
	{ tag: 1, name: "id", type: "int64", value: 12345 },
	{ tag: 2, name: "name", type: "string", value: "Ada Lovelace" },
	{ tag: 3, name: "email", type: "string", value: "ada@example.com" },
	{ tag: 4, name: "active", type: "bool", value: true },
];

export const ROLES_FIELD: DemoField = {
	tag: 5,
	name: "roles",
	type: "string",
	repeated: true,
	value: ["admin", "editor"],
};

export function utf8Bytes(value: string): number {
	return new TextEncoder().encode(value).length;
}

export function varintBytes(value: number): number {
	let remaining = Math.max(0, Math.trunc(value));
	let bytes = 1;
	while (remaining >= 0x80) {
		bytes += 1;
		remaining = Math.floor(remaining / 0x80);
	}
	return bytes;
}

export function fieldWireBytes(field: DemoField): number {
	const tagBytes = varintBytes(field.tag << 3);

	if (field.type === "int64") {
		return tagBytes + varintBytes(Number(field.value));
	}

	if (field.type === "bool") {
		return tagBytes + 1;
	}

	if (field.repeated) {
		const items = Array.isArray(field.value)
			? field.value
			: [String(field.value)];
		return items.reduce((total, item) => {
			const size = utf8Bytes(item);
			return total + tagBytes + varintBytes(size) + size;
		}, 0);
	}

	const size = utf8Bytes(String(field.value));
	return tagBytes + varintBytes(size) + size;
}

export function protobufBytes(fields: DemoField[]): number {
	return fields.reduce((total, field) => total + fieldWireBytes(field), 0);
}

function jsonValue(field: DemoField): string {
	if (Array.isArray(field.value)) {
		return `[${field.value.map((item) => JSON.stringify(item)).join(",")}]`;
	}
	if (typeof field.value === "string") {
		return JSON.stringify(field.value);
	}
	return String(field.value);
}

export function toJsonPayload(fields: DemoField[]): string {
	const entries = fields.map(
		(field) => `${JSON.stringify(field.name)}:${jsonValue(field)}`,
	);
	return `{${entries.join(",")}}`;
}

export interface WireComparison {
	jsonBytes: number;
	protobufBytes: number;
	savedBytes: number;
	percentSmaller: number;
}

export function compareWireSizes(fields: DemoField[]): WireComparison {
	const jsonBytes = utf8Bytes(toJsonPayload(fields));
	const protoBytes = protobufBytes(fields);
	const savedBytes = jsonBytes - protoBytes;
	return {
		jsonBytes,
		protobufBytes: protoBytes,
		savedBytes,
		percentSmaller: Math.round((savedBytes / jsonBytes) * 100),
	};
}

export interface FieldRow {
	tag: number;
	name: string;
	jsonOnWire: string;
	protobufBytes: number;
}

export function fieldRows(fields: DemoField[]): FieldRow[] {
	return fields.map((field) => ({
		tag: field.tag,
		name: field.name,
		jsonOnWire: `"${field.name}"`,
		protobufBytes: fieldWireBytes(field),
	}));
}

export function toProtoSchema(fields: ProtoField[]): string {
	const lines = fields.map(
		(field) =>
			`  ${field.repeated ? "repeated " : ""}${field.type} ${field.name} = ${field.tag};`,
	);
	return `message User {\n${lines.join("\n")}\n}`;
}

export interface ParseStep {
	label: string;
	detail: string;
}

export const JSON_PARSE_STEPS: ParseStep[] = [
	{
		label: "Scan the text",
		detail: "Read UTF-8 characters and track braces, quotes, and commas.",
	},
	{
		label: "Match each key",
		detail:
			'Compare strings such as "email" with the field name the code expects.',
	},
	{
		label: "Convert values",
		detail: "Turn text into numbers and booleans, then allocate the result.",
	},
];

export const PROTOBUF_PARSE_STEPS: ParseStep[] = [
	{
		label: "Read the tag",
		detail:
			"A varint key packs the field tag and the wire type. Tags 1–15 fit in one byte.",
	},
	{
		label: "Read the value",
		detail: "The wire type says varint, fixed bytes, or length-prefixed bytes.",
	},
	{
		label: "Map the tag",
		detail: "Generated code maps tag 3 to email. No name is compared.",
	},
];

export type SchemaVerdict = "compatible" | "breaking";
export type SchemaChangeId = "add" | "remove-reserved" | "reuse-tag";

export interface SchemaField {
	tag: number;
	name: string;
	type: ProtoType;
}

export interface MessageSchema {
	fields: SchemaField[];
	reserved: number[];
}

export const BASE_SCHEMA: MessageSchema = {
	fields: [
		{ tag: 1, name: "id", type: "int64" },
		{ tag: 2, name: "name", type: "string" },
		{ tag: 3, name: "email", type: "string" },
		{ tag: 4, name: "active", type: "bool" },
	],
	reserved: [],
};

export function tagName(schema: MessageSchema, tag: number): string | null {
	return schema.fields.find((field) => field.tag === tag)?.name ?? null;
}

export interface SchemaTagRow {
	tag: number;
	oldName: string | null;
	newName: string | null;
	note: string;
	tone: "same" | "ignored" | "danger";
}

export interface SchemaChangeResult {
	id: SchemaChangeId;
	label: string;
	nextSchema: MessageSchema;
	verdict: SchemaVerdict;
	oldToNew: string;
	newToOld: string;
	tagRows: SchemaTagRow[];
	summary: string;
}

function sameRow(tag: number, name: string): SchemaTagRow {
	return {
		tag,
		oldName: name,
		newName: name,
		note: "Same tag and type.",
		tone: "same",
	};
}

const ID_ROW = sameRow(1, "id");
const NAME_ROW = sameRow(2, "name");
const ACTIVE_ROW = sameRow(4, "active");

export function evaluateSchemaChange(
	change: SchemaChangeId,
): SchemaChangeResult {
	switch (change) {
		case "add": {
			const nextSchema: MessageSchema = {
				...BASE_SCHEMA,
				fields: [
					...BASE_SCHEMA.fields,
					{ tag: 6, name: "phone", type: "string" },
				],
			};
			return {
				id: change,
				label: "Add phone = 6",
				nextSchema,
				verdict: "compatible",
				oldToNew:
					"Old clients never send tag 6, so the new reader leaves phone empty.",
				newToOld:
					"New clients may send tag 6. Old readers skip the tag they do not know.",
				tagRows: [
					ID_ROW,
					NAME_ROW,
					sameRow(3, "email"),
					ACTIVE_ROW,
					{
						tag: 6,
						oldName: null,
						newName: "phone",
						note: "New tag. Old readers skip it.",
						tone: "ignored",
					},
				],
				summary:
					"Adding a field with a fresh tag is safe. Old readers skip unknown tags and new readers use a default when the value is absent.",
			};
		}
		case "remove-reserved": {
			const nextSchema: MessageSchema = {
				fields: BASE_SCHEMA.fields.filter((field) => field.tag !== 3),
				reserved: [3],
			};
			return {
				id: change,
				label: "Remove email, reserve 3",
				nextSchema,
				verdict: "compatible",
				oldToNew:
					"Old clients still send tag 3. New readers skip it because the field is gone.",
				newToOld: "New clients omit tag 3. Old readers show email as empty.",
				tagRows: [
					ID_ROW,
					NAME_ROW,
					{
						tag: 3,
						oldName: "email",
						newName: null,
						note: "Reserved. The tag can never be reassigned.",
						tone: "ignored",
					},
					ACTIVE_ROW,
				],
				summary:
					"Removing a field is safe when its tag is reserved. The tag stays off limits, so old email bytes can never be mistaken for a new field.",
			};
		}
		case "reuse-tag": {
			const nextSchema: MessageSchema = {
				fields: BASE_SCHEMA.fields.map((field) =>
					field.tag === 3 ? { tag: 3, name: "phone", type: "string" } : field,
				),
				reserved: [],
			};
			return {
				id: change,
				label: "Reuse tag 3 for phone",
				nextSchema,
				verdict: "breaking",
				oldToNew:
					'Old clients send email text at tag 3. The new reader decodes "ada@example.com" as phone.',
				newToOld:
					"New clients send phone numbers at tag 3. Old readers decode them as email.",
				tagRows: [
					ID_ROW,
					NAME_ROW,
					{
						tag: 3,
						oldName: "email",
						newName: "phone",
						note: "Same tag, different meaning. Old bytes now decode as phone.",
						tone: "danger",
					},
					ACTIVE_ROW,
				],
				summary:
					"Tag 3 was deleted and reused without a reservation. The wire format still parses, but old email values become phone values.",
			};
		}
	}
}
