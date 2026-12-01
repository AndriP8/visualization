import { match } from "ts-pattern";

export type ThisCaseId =
	| "standalone"
	| "method"
	| "call"
	| "apply"
	| "bind"
	| "new"
	| "arrow";

export interface ThisCase {
	id: ThisCaseId;
	label: string;
	code: string;
	rule: string;
	note: string;
}

export const THIS_CASES: readonly ThisCase[] = [
	{
		id: "standalone",
		label: "Standalone",
		code: `// ES modules are strict by default.
function readReceiver() {
  return this;
}

readReceiver(); // undefined`,
		rule: "No receiver at the call site. In strict mode, this is undefined.",
		note: "Without strict mode, a standalone call would use the global object. A module is strict, so it does not.",
	},
	{
		id: "method",
		label: "Method",
		code: `const user = {
  name: "Ada",
  readReceiver() {
    return this;
  },
};

user.readReceiver(); // user`,
		rule: "The object before the dot becomes the receiver.",
		note: "The function does not own this. The call site does.",
	},
	{
		id: "call",
		label: "call",
		code: `function readReceiver() {
  return this;
}

const user = { name: "Ada" };

readReceiver.call(user); // user`,
		rule: "call passes the receiver explicitly as its first argument.",
		note: "After the receiver, call takes the function arguments one by one.",
	},
	{
		id: "apply",
		label: "apply",
		code: `function readReceiver() {
  return this;
}

const user = { name: "Ada" };

readReceiver.apply(user, []); // user`,
		rule: "apply passes the receiver explicitly, then the arguments as an array.",
		note: "call and apply set the same this value. They differ only in how arguments are passed.",
	},
	{
		id: "bind",
		label: "bind",
		code: `function readReceiver() {
  return this;
}

const user = { name: "Ada" };
const bound = readReceiver.bind(user);

bound(); // user`,
		rule: "bind creates a new function with the receiver locked in.",
		note: "The original function is unchanged. The bound copy keeps user even when called with no receiver.",
	},
	{
		id: "new",
		label: "new",
		code: `class DemoDog {
  constructor(name) {
    this.name = name;
  }
}

const rex = new DemoDog("Rex");

// this is the new rex object`,
		rule: "new creates an object, links DemoDog.prototype, and binds this to it.",
		note: "The constructor writes own data. Shared methods come from DemoDog.prototype.",
	},
	{
		id: "arrow",
		label: "Arrow",
		code: `const user = {
  name: "Ada",
  makeReader() {
    return () => this;
  },
};

const read = user.makeReader();
read(); // user`,
		rule: "An arrow function has no this of its own; it captures lexical this.",
		note: "The arrow kept the this of makeReader, even after it was detached from user.",
	},
];

const user = {
	label: "user",
	name: "Ada",
	readReceiver(this: unknown) {
		return this;
	},
	greet(this: { name: string }) {
		return `Hello, ${this.name}`;
	},
};

function readReceiver(this: unknown): unknown {
	return this;
}

class DemoDog {
	label: string;
	name: string;

	constructor(name: string) {
		this.label = "new DemoDog";
		this.name = name;
	}
}

const arrowOwner = {
	label: "user",
	name: "Ada",
	makeReader(this: unknown) {
		return () => this;
	},
};

export function receiverName(value: unknown): string {
	if (value === undefined) return "undefined";
	if (value === null) return "null";
	if (typeof value === "object") {
		const label = (value as { label?: unknown }).label;
		if (typeof label === "string") return label;
	}
	return typeof value === "object" ? "object" : String(value);
}

export interface ThisReading extends ThisCase {
	thisValue: string;
	output: string;
}

export function runThisCase(id: ThisCaseId): ThisReading {
	const definition = THIS_CASES.find((item) => item.id === id) ?? THIS_CASES[0];

	const reading = match(id)
		.with("standalone", () => ({
			thisValue: receiverName(readReceiver()),
			output: "Reading this.name here would throw, because this is undefined.",
		}))
		.with("method", () => ({
			thisValue: receiverName(user.readReceiver()),
			output: 'this.name is "Ada", because this is user.',
		}))
		.with("call", () => ({
			thisValue: receiverName(readReceiver.call(user)),
			output: 'this.name is "Ada", because call set this to user.',
		}))
		.with("apply", () => ({
			thisValue: receiverName(readReceiver.apply(user, [])),
			output: 'this.name is "Ada", because apply set this to user.',
		}))
		.with("bind", () => {
			const bound = readReceiver.bind(user);
			return {
				thisValue: receiverName(bound()),
				output:
					'this.name is "Ada", even when the bound function is called alone.',
			};
		})
		.with("new", () => {
			const rex = new DemoDog("Rex");
			return {
				thisValue: receiverName(rex),
				output: 'The new object owns name = "Rex".',
			};
		})
		.with("arrow", () => {
			const read = arrowOwner.makeReader();
			return {
				thisValue: receiverName(read()),
				output:
					'this.name is "Ada", because the arrow kept makeReader\'s this.',
			};
		})
		.exhaustive();

	return { ...definition, ...reading };
}

export type LostThisCaseId = "detached" | "bind" | "arrow" | "direct";

export interface LostThisCase {
	id: LostThisCaseId;
	label: string;
	code: string;
	diagnosis: string;
}

export const LOST_THIS_CASES: readonly LostThisCase[] = [
	{
		id: "detached",
		label: "Detach the method",
		code: `const greet = user.greet;
greet(); // TypeError: this is undefined`,
		diagnosis:
			"greet is called with no receiver. In strict or module code, this is undefined, so reading this.name throws.",
	},
	{
		id: "bind",
		label: "Fix with bind",
		code: `setTimeout(user.greet.bind(user), 0);`,
		diagnosis:
			"bind returns a new function with this fixed to user. The callback can be passed anywhere.",
	},
	{
		id: "arrow",
		label: "Fix with an arrow",
		code: `setTimeout(() => user.greet(), 0);`,
		diagnosis:
			"The arrow calls greet as a method on user. The call site is a method call, so this is user.",
	},
	{
		id: "direct",
		label: "Call as a method",
		code: `user.greet();`,
		diagnosis:
			"The object before the dot is the receiver. No callback is involved.",
	},
];

interface CallResult {
	output: string;
	works: boolean;
}

function invoke(callback: () => string): CallResult {
	try {
		return { output: callback(), works: true };
	} catch {
		return {
			output: "TypeError: this is undefined, so this.name cannot be read.",
			works: false,
		};
	}
}

export interface LostThisReading extends LostThisCase, CallResult {
	thisValue: string;
}

export function runLostThisCase(id: LostThisCaseId): LostThisReading {
	const definition =
		LOST_THIS_CASES.find((item) => item.id === id) ?? LOST_THIS_CASES[0];

	const execution = match(id)
		.with("detached", () => {
			// Calling the detached function removes the receiver. That is the bug.
			const detached = user.greet as unknown as () => string;
			return invoke(detached);
		})
		.with("bind", () => invoke(user.greet.bind(user)))
		.with("arrow", () => invoke(() => user.greet()))
		.with("direct", () => invoke(() => user.greet()))
		.exhaustive();

	const thisValue = match(id)
		.with("detached", () => "undefined")
		.with("bind", () => "user")
		.with("arrow", () => "user (through the method call inside the arrow)")
		.with("direct", () => "user")
		.exhaustive();

	return { ...definition, ...execution, thisValue };
}
