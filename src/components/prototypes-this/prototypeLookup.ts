export interface PrototypeNode {
	id: string;
	label: string;
	kind: "instance" | "prototype" | "end";
	properties: Record<string, string>;
}

export const PROTOTYPE_CHAIN: readonly PrototypeNode[] = [
	{
		id: "dog",
		label: "dog (Rex)",
		kind: "instance",
		properties: {
			name: "Rex",
			describe: "Rex the corgi",
		},
	},
	{
		id: "dog-prototype",
		label: "Dog.prototype",
		kind: "prototype",
		properties: {
			bark: "function bark()",
			describe: "a dog",
			constructor: "Dog",
		},
	},
	{
		id: "animal-prototype",
		label: "Animal.prototype",
		kind: "prototype",
		properties: {
			eat: "function eat()",
			describe: "an animal",
			constructor: "Animal",
		},
	},
	{
		id: "object-prototype",
		label: "Object.prototype",
		kind: "prototype",
		properties: {
			toString: "function toString()",
			hasOwnProperty: "function hasOwnProperty()",
		},
	},
	{
		id: "null",
		label: "null",
		kind: "end",
		properties: {},
	},
];

export interface LookupChoice {
	property: string;
	hint: string;
}

export const LOOKUP_CHOICES: readonly LookupChoice[] = [
	{ property: "name", hint: "Own data on the dog." },
	{ property: "describe", hint: "Exists at three levels. The first one wins." },
	{ property: "bark", hint: "Shared method on Dog.prototype." },
	{ property: "eat", hint: "Inherited from Animal.prototype." },
	{ property: "toString", hint: "Inherited from Object.prototype." },
	{ property: "isAdmin", hint: "Nowhere in the chain." },
];

export interface LookupStep {
	nodeId: string;
	nodeLabel: string;
	hasProperty: boolean;
	note: string;
}

export interface LookupResult {
	property: string;
	steps: LookupStep[];
	foundAtId: string | null;
	foundAtLabel: string | null;
	value: string | null;
	own: boolean;
	inherited: boolean;
	inOperator: boolean;
	shadowedAt: string[];
}

export function lookupProperty(
	property: string,
	chain: readonly PrototypeNode[] = PROTOTYPE_CHAIN,
): LookupResult {
	const steps: LookupStep[] = [];
	let foundIndex = -1;

	for (let index = 0; index < chain.length; index += 1) {
		const node = chain[index];
		if (node.kind === "end") {
			steps.push({
				nodeId: node.id,
				nodeLabel: node.label,
				hasProperty: false,
				note: "Reached null. The chain ends, so the property is undefined.",
			});
			break;
		}

		const hasProperty = Object.hasOwn(node.properties, property);
		steps.push({
			nodeId: node.id,
			nodeLabel: node.label,
			hasProperty,
			note: hasProperty
				? "Found here. Lookup stops; lower nodes are not checked."
				: "Not here. Follow the prototype link.",
		});

		if (hasProperty) {
			foundIndex = index;
			break;
		}
	}

	const found = foundIndex >= 0 ? chain[foundIndex] : null;
	const shadowedAt =
		foundIndex >= 0
			? chain
					.slice(foundIndex + 1)
					.filter(
						(node) =>
							node.kind !== "end" && Object.hasOwn(node.properties, property),
					)
					.map((node) => node.label)
			: [];

	return {
		property,
		steps,
		foundAtId: found?.id ?? null,
		foundAtLabel: found?.label ?? null,
		value: found?.properties[property] ?? null,
		own: foundIndex === 0,
		inherited: foundIndex > 0,
		inOperator: foundIndex >= 0,
		shadowedAt,
	};
}

export interface PrototypeIdentityRow {
	expression: string;
	resolvesTo: string;
	note: string;
}

export const PROTOTYPE_IDENTITY: readonly PrototypeIdentityRow[] = [
	{
		expression: "Dog.prototype",
		resolvesTo: "The shared method object for dogs",
		note: "A property on the Dog function. It is not the prototype of Dog itself.",
	},
	{
		expression: "Object.getPrototypeOf(rex)",
		resolvesTo: "Dog.prototype",
		note: "The object rex actually inherits from.",
	},
	{
		expression: "Object.getPrototypeOf(Dog)",
		resolvesTo: "Function.prototype",
		note: "Dog is a function, so its own prototype is Function.prototype, not Dog.prototype.",
	},
];

export interface NewStep {
	id: string;
	title: string;
	detail: string;
}

export const NEW_DOG_STEPS: readonly NewStep[] = [
	{
		id: "create",
		title: "Create a new empty object",
		detail: "new starts with a fresh object: {}.",
	},
	{
		id: "link",
		title: "Link the object to Dog.prototype",
		detail:
			"The object's actual prototype becomes Dog.prototype, so it can inherit bark().",
	},
	{
		id: "bind",
		title: "Bind this and run Dog",
		detail:
			"The constructor runs with this pointing at the new object. this.name = name writes an own property.",
	},
	{
		id: "return",
		title: "Return the object",
		detail:
			"Dog returns undefined, so new returns the object it created. If a constructor returns another object, that object wins instead.",
	},
];

export interface OwnProperty {
	key: string;
	value: string;
}

export interface InheritedProperty extends OwnProperty {
	from: string;
}

export interface NewDogLayout {
	own: OwnProperty[];
	inherited: InheritedProperty[];
	prototypeLink: string;
}

export function newDogLayout(name: string): NewDogLayout {
	return {
		own: [{ key: "name", value: name }],
		inherited: [
			{ key: "bark", value: "function bark()", from: "Dog.prototype" },
			{
				key: "toString",
				value: "function toString()",
				from: "Object.prototype",
			},
		],
		prototypeLink: "Dog.prototype",
	};
}

export type DogStyle = "class" | "constructor-function";

export interface LayoutEntry {
	key: string;
	value: string;
	location:
		| "instance"
		| "Dog.prototype"
		| "Animal.prototype"
		| "Object.prototype";
	kind: "field" | "method" | "built-in";
}

export const DOG_LAYOUT: readonly LayoutEntry[] = [
	{ key: "name", value: '"Rex"', location: "instance", kind: "field" },
	{ key: "breed", value: '"Corgi"', location: "instance", kind: "field" },
	{
		key: "bark",
		value: "function bark()",
		location: "Dog.prototype",
		kind: "method",
	},
	{
		key: "constructor",
		value: "Dog",
		location: "Dog.prototype",
		kind: "built-in",
	},
	{
		key: "eat",
		value: "function eat()",
		location: "Animal.prototype",
		kind: "method",
	},
	{
		key: "toString",
		value: "function toString()",
		location: "Object.prototype",
		kind: "built-in",
	},
];

export interface DogLayout {
	style: DogStyle;
	entries: readonly LayoutEntry[];
	chain: readonly string[];
	summary: string;
}

export function dogLayout(style: DogStyle): DogLayout {
	return {
		style,
		entries: DOG_LAYOUT,
		chain: ["Dog.prototype", "Animal.prototype", "Object.prototype", "null"],
		summary:
			style === "class"
				? "class Dog extends Animal wires the chain Dog.prototype → Animal.prototype → Object.prototype → null."
				: "Object.create(Animal.prototype) wires the same chain: Dog.prototype → Animal.prototype → Object.prototype → null.",
	};
}

export type PollutionGuard = "none" | "reject-keys" | "null-prototype";

export type PollutionPayloadId = "proto-key" | "constructor-key" | "safe";

export interface UntrustedPayload {
	id: PollutionPayloadId;
	label: string;
	json: string;
	entries: ReadonlyArray<readonly [string, unknown]>;
}

export const UNTRUSTED_PAYLOADS: readonly UntrustedPayload[] = [
	{
		id: "proto-key",
		label: "__proto__ key",
		json: `{
  "theme": "dark",
  "__proto__": { "isAdmin": true }
}`,
		entries: [
			["theme", "dark"],
			["__proto__", { isAdmin: true }],
		],
	},
	{
		id: "constructor-key",
		label: "constructor.prototype",
		json: `{
  "name": "guest",
  "constructor": {
    "prototype": { "isAdmin": true }
  }
}`,
		entries: [
			["name", "guest"],
			["constructor", { prototype: { isAdmin: true } }],
		],
	},
	{
		id: "safe",
		label: "Safe payload",
		json: `{
  "theme": "dark",
  "name": "guest"
}`,
		entries: [
			["theme", "dark"],
			["name", "guest"],
		],
	},
];

export interface PollutionGuardOption {
	id: PollutionGuard;
	label: string;
	description: string;
}

export const POLLUTION_GUARDS: readonly PollutionGuardOption[] = [
	{
		id: "none",
		label: "No guard",
		description:
			"A recursive merge follows __proto__ and constructor.prototype into the shared prototype.",
	},
	{
		id: "reject-keys",
		label: "Reject keys",
		description:
			"Skip __proto__, constructor, and prototype before copying anything.",
	},
	{
		id: "null-prototype",
		label: "Null-prototype target",
		description:
			"Reject dangerous keys, then merge into Object.create(null). The target inherits nothing.",
	},
];

export interface PollutionResult {
	sharedPrototype: Record<string, string>;
	victimOwn: Record<string, string>;
	victimInherited: Record<string, string>;
	victimIsAdmin: string | null;
	rejectedKeys: string[];
	targetPrototype: "Object.prototype" | "null";
	verdict: string;
}

const DANGEROUS_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function displayValue(value: unknown): string {
	if (typeof value === "string") return value;
	if (typeof value === "number" || typeof value === "boolean") {
		return String(value);
	}
	return JSON.stringify(value) ?? String(value);
}

function copyEntries(
	target: Record<string, string>,
	values: Record<string, unknown>,
): void {
	for (const [key, value] of Object.entries(values)) {
		target[key] = displayValue(value);
	}
}

export function simulateMerge(
	payload: UntrustedPayload,
	guard: PollutionGuard,
): PollutionResult {
	const sharedPrototype: Record<string, string> = {};
	const victimOwn: Record<string, string> = {};
	const rejectedKeys: string[] = [];

	for (const [key, value] of payload.entries) {
		if (guard !== "none" && DANGEROUS_KEYS.has(key)) {
			rejectedKeys.push(key);
			continue;
		}

		if (guard === "none" && key === "__proto__" && isRecord(value)) {
			copyEntries(sharedPrototype, value);
			continue;
		}

		if (
			guard === "none" &&
			key === "constructor" &&
			isRecord(value) &&
			isRecord(value.prototype)
		) {
			copyEntries(sharedPrototype, value.prototype);
			continue;
		}

		victimOwn[key] = displayValue(value);
	}

	const victimInherited: Record<string, string> = {};
	for (const [key, value] of Object.entries(sharedPrototype)) {
		if (!Object.hasOwn(victimOwn, key)) victimInherited[key] = value;
	}

	const victimIsAdmin = Object.hasOwn(victimOwn, "isAdmin")
		? (victimOwn.isAdmin ?? null)
		: (victimInherited.isAdmin ?? null);

	const polluted = Object.hasOwn(sharedPrototype, "isAdmin");
	const verdict = polluted
		? "victim.isAdmin is true even though victim never had that key — it inherited the attacker's property."
		: guard === "none"
			? "No shared prototype was modified. This payload has no dangerous keys."
			: guard === "reject-keys"
				? rejectedKeys.length > 0
					? "No pollution. The merge rejected every dangerous key before copying."
					: "No pollution. This payload has no dangerous keys."
				: rejectedKeys.length > 0
					? "No pollution. Dangerous keys were rejected, and the target has no prototype to inherit from."
					: "No pollution. This payload has no dangerous keys, and the target has no prototype to inherit from.";

	return {
		sharedPrototype,
		victimOwn,
		victimInherited,
		victimIsAdmin,
		rejectedKeys,
		targetPrototype: guard === "null-prototype" ? "null" : "Object.prototype",
		verdict,
	};
}
