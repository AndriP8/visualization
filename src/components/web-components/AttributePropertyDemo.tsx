import { useEffect, useRef, useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";

const TAG = "attribute-probe";
const ATTR_EVENT = "attribute-demo";

class AttributeProbe extends HTMLElement {
	static observedAttributes = ["count"];

	private countValue = 0;
	private payloadValue: unknown = null;

	constructor() {
		super();
		const root = this.attachShadow({ mode: "open" });
		root.innerHTML = `
			<style>
				:host { display: block; }
				.shell {
					border: 1px solid var(--color-zinc-700);
					border-radius: 10px;
					background: var(--color-zinc-950);
					padding: 14px 16px;
					display: flex;
					flex-direction: column;
					gap: 10px;
				}
				.row {
					display: flex;
					align-items: center;
					justify-content: space-between;
					gap: 12px;
				}
				.label {
					font-size: 11px;
					letter-spacing: 0.08em;
					text-transform: uppercase;
					color: var(--color-zinc-400);
				}
				.value {
					font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
					font-size: 13px;
					color: var(--color-amber-300);
					word-break: break-all;
					text-align: right;
				}
			</style>
			<div class="shell">
				<div class="row">
					<span class="label">property count</span>
					<strong class="value" id="probe-count">0</strong>
				</div>
				<div class="row">
					<span class="label">property payload</span>
					<code class="value" id="probe-payload">null</code>
				</div>
			</div>
		`;
	}

	get count() {
		return this.countValue;
	}

	set count(next: number) {
		this.countValue = next;
		this.render();
	}

	get payload() {
		return this.payloadValue;
	}

	set payload(next: unknown) {
		this.payloadValue = next;
		this.render();
	}

	attributeChangedCallback(
		name: string,
		_oldValue: string | null,
		value: string | null,
	) {
		if (name !== "count") return;
		this.countValue = Number(value ?? 0);
		this.render();
		this.dispatchEvent(
			new CustomEvent(ATTR_EVENT, { detail: { name, value } }),
		);
	}

	private render() {
		const count = this.shadowRoot?.querySelector("#probe-count");
		const payload = this.shadowRoot?.querySelector("#probe-payload");
		if (count) count.textContent = String(this.countValue);
		if (payload) {
			payload.textContent = JSON.stringify(this.payloadValue) ?? "undefined";
		}
	}
}

if (typeof customElements !== "undefined" && !customElements.get(TAG)) {
	customElements.define(TAG, AttributeProbe);
}

interface Snapshot {
	attribute: string | null;
	property: number;
	payloadAttribute: string | null;
	payload: string;
}

const INITIAL_SNAPSHOT: Snapshot = {
	attribute: null,
	property: 0,
	payloadAttribute: null,
	payload: "null",
};

const PAYLOAD = { tier: "gold", seats: 2 };

export function AttributePropertyDemo() {
	const [snapshot, setSnapshot] = useState(INITIAL_SNAPSHOT);
	const [callbacks, setCallbacks] = useState(0);
	const hostRef = useRef<HTMLElement>(null);

	useEffect(() => {
		const host = hostRef.current;
		if (!host) return;
		const listener = () => setCallbacks((count) => count + 1);
		host.addEventListener(ATTR_EVENT, listener);
		return () => host.removeEventListener(ATTR_EVENT, listener);
	}, []);

	const readHost = () => {
		const host = hostRef.current as AttributeProbe | null;
		if (!host) return;
		setSnapshot({
			attribute: host.getAttribute("count"),
			property: host.count,
			payloadAttribute: host.getAttribute("payload"),
			payload: JSON.stringify(host.payload) ?? "undefined",
		});
	};

	const setAttributeCount = () => {
		hostRef.current?.setAttribute("count", "7");
		readHost();
	};

	const setPropertyCount = () => {
		const host = hostRef.current as AttributeProbe | null;
		if (!host) return;
		host.count = 9;
		readHost();
	};

	const setPayloadProperty = () => {
		const host = hostRef.current as AttributeProbe | null;
		if (!host) return;
		host.payload = PAYLOAD;
		readHost();
	};

	const setPayloadAttribute = () => {
		hostRef.current?.setAttribute("payload", String(PAYLOAD));
		readHost();
	};

	return (
		<DemoSection
			title="Demo 4: Attributes versus properties"
			description="An attribute is always a string, and only observed attributes trigger a callback. A property holds any JavaScript value. The two stay separate unless the element reflects one onto the other."
		>
			<div className="space-y-5">
				<div className="flex flex-wrap gap-2">
					<button
						type="button"
						onClick={setAttributeCount}
						className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 font-mono text-xs text-amber-300 hover:bg-amber-500/20"
					>
						Set count attribute
					</button>
					<button
						type="button"
						onClick={setPropertyCount}
						className="rounded-lg border border-zinc-700 px-3 py-2 font-mono text-xs text-zinc-300 hover:bg-zinc-900"
					>
						Set count property
					</button>
					<button
						type="button"
						onClick={setPayloadProperty}
						className="rounded-lg border border-zinc-700 px-3 py-2 font-mono text-xs text-zinc-300 hover:bg-zinc-900"
					>
						Set payload property
					</button>
					<button
						type="button"
						onClick={setPayloadAttribute}
						className="rounded-lg border border-zinc-700 px-3 py-2 font-mono text-xs text-zinc-300 hover:bg-zinc-900"
					>
						Set payload attribute
					</button>
				</div>

				<div className="grid gap-4 md:grid-cols-2">
					<attribute-probe ref={hostRef} />

					<div className="overflow-x-auto rounded-lg border border-zinc-800">
						<table className="w-full min-w-[380px] table-fixed text-left text-xs">
							<thead className="bg-zinc-900 text-zinc-400">
								<tr>
									<th className="px-3 py-2 font-medium">Read</th>
									<th className="px-3 py-2 font-medium">Value</th>
								</tr>
							</thead>
							<tbody>
								<tr className="border-t border-zinc-800/80 bg-zinc-950/40">
									<td className="px-3 py-2 font-mono text-amber-300">
										getAttribute("count")
									</td>
									<td className="px-3 py-2 font-mono break-all text-zinc-200">
										{snapshot.attribute ?? "null"}
									</td>
								</tr>
								<tr className="border-t border-zinc-800/80 bg-zinc-950/40">
									<td className="px-3 py-2 font-mono text-zinc-300">
										element.count
									</td>
									<td className="px-3 py-2 font-mono break-all text-zinc-200">
										{snapshot.property}
									</td>
								</tr>
								<tr className="border-t border-zinc-800/80 bg-zinc-950/40">
									<td className="px-3 py-2 font-mono text-zinc-400">
										getAttribute("payload")
									</td>
									<td className="px-3 py-2 font-mono break-all text-zinc-200">
										{snapshot.payloadAttribute ?? "null"}
									</td>
								</tr>
								<tr className="border-t border-zinc-800/80 bg-zinc-950/40">
									<td className="px-3 py-2 font-mono text-zinc-300">
										element.payload
									</td>
									<td className="px-3 py-2 font-mono break-all text-zinc-200">
										{snapshot.payload}
									</td>
								</tr>
								<tr className="border-t border-zinc-800/80 bg-zinc-950/40">
									<td className="px-3 py-2 text-zinc-400">
										attributeChangedCallback
									</td>
									<td className="px-3 py-2 font-medium text-emerald-300">
										{callbacks} call{callbacks === 1 ? "" : "s"}
									</td>
								</tr>
							</tbody>
						</table>
					</div>
				</div>

				<div className="rounded-lg border border-orange-500/20 bg-orange-500/5 p-4 text-xs leading-relaxed text-zinc-400">
					The <code className="text-amber-300">count</code> callback copies the
					observed attribute into the property, so an attribute change updates
					both columns. The property setter never writes back. The payload
					attribute shows why that matters: <code>setAttribute</code> stores a
					string like <code className="text-amber-300">[object Object]</code>,
					while the property keeps the live object.
				</div>

				<ShikiCode
					language="javascript"
					showLineNumbers={false}
					className="text-xs"
					code={`host.setAttribute("count", "7");   // observed → callback
host.count = 9;                    // property → no callback
host.setAttribute("payload", { tier: "gold", seats: 2 });
host.getAttribute("payload");      // "[object Object]"
host.payload;                      // null — payload attribute is not observed`}
				/>
			</div>
		</DemoSection>
	);
}
