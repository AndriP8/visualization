import { useEffect, useRef, useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";

const TAG = "lifecycle-probe";
const EVENT = "lifecycle-demo";

interface LifecycleDetail {
	phase: string;
}

interface LogEntry extends LifecycleDetail {
	id: number;
}

class LifecycleProbe extends HTMLElement {
	static observedAttributes = ["count"];

	private output = document.createElement("strong");

	constructor() {
		super();
		const root = this.attachShadow({ mode: "open" });
		const style = document.createElement("style");
		style.textContent = `
			:host { display: block; }
			.shell {
				display: flex;
				align-items: center;
				justify-content: space-between;
				gap: 12px;
				padding: 14px 16px;
				border-radius: 10px;
				border: 1px solid var(--color-orange-500);
				background: color-mix(in oklab, var(--color-orange-500) 8%, transparent);
			}
			.label {
				font-size: 11px;
				letter-spacing: 0.08em;
				text-transform: uppercase;
				color: var(--color-zinc-400);
			}
			.value {
				font-size: 28px;
				font-weight: 700;
				color: var(--color-orange-300);
				font-variant-numeric: tabular-nums;
			}
		`;
		const shell = document.createElement("div");
		shell.className = "shell";
		const label = document.createElement("span");
		label.className = "label";
		label.textContent = "Element is live";
		this.output.className = "value";
		this.output.textContent = "0";
		shell.append(label, this.output);
		root.append(style, shell);
		this.emit("constructor()");
	}

	connectedCallback() {
		this.emit("connectedCallback()");
	}

	disconnectedCallback() {
		this.emit("disconnectedCallback()");
	}

	attributeChangedCallback(
		name: string,
		oldValue: string | null,
		value: string | null,
	) {
		if (name !== "count") return;
		this.output.textContent = value ?? "0";
		this.emit(
			`attributeChangedCallback(${name}, ${oldValue ?? "null"} → ${value ?? "null"})`,
		);
	}

	private emit(phase: string) {
		this.dispatchEvent(
			new CustomEvent<LifecycleDetail>(EVENT, { detail: { phase } }),
		);
	}
}

function isDefined() {
	return (
		typeof customElements !== "undefined" && Boolean(customElements.get(TAG))
	);
}

function phaseColor(phase: string) {
	if (phase.startsWith("constructor")) return "text-orange-300";
	if (phase.startsWith("connected")) return "text-emerald-300";
	if (phase.startsWith("attributeChanged")) return "text-amber-300";
	return "text-rose-300";
}

export function LifecycleDemo() {
	const [defined, setDefined] = useState(isDefined);
	const [attached, setAttached] = useState(true);
	const [note, setNote] = useState<string | null>(null);
	const [entries, setEntries] = useState<LogEntry[]>([]);
	const stageRef = useRef<HTMLDivElement>(null);
	const hostRef = useRef<HTMLElement>(null);
	const nextId = useRef(0);

	useEffect(() => {
		const host = hostRef.current;
		if (!host) return;

		const listener = (event: Event) => {
			const detail = (event as CustomEvent<LifecycleDetail>).detail;
			setEntries((previous) =>
				[...previous, { id: nextId.current++, phase: detail.phase }].slice(-8),
			);
		};

		host.addEventListener(EVENT, listener);
		return () => host.removeEventListener(EVENT, listener);
	}, []);

	const define = () => {
		if (!customElements.get(TAG)) {
			customElements.define(TAG, LifecycleProbe);
		}
		setDefined(true);
	};

	const changeCount = () => {
		const host = hostRef.current;
		if (!host) return;
		const next = Number(host.getAttribute("count") ?? "0") + 1;
		host.setAttribute("count", String(next));
	};

	const changeIgnored = () => {
		const host = hostRef.current;
		if (!host) return;
		const next = host.getAttribute("data-note") === "a" ? "b" : "a";
		host.setAttribute("data-note", next);
		setNote(next);
	};

	const remove = () => {
		hostRef.current?.remove();
		setAttached(false);
	};

	const reinsert = () => {
		const host = hostRef.current;
		const stage = stageRef.current;
		if (!host || !stage) return;
		stage.append(host);
		setAttached(true);
	};

	return (
		<DemoSection
			title="Demo 1: Definition, upgrade, and lifecycle"
			description="The tag is already in the document before its class exists. Define it to see the browser upgrade the waiting element in place, then watch which callbacks fire as you change it."
		>
			<div className="space-y-5">
				<div className="grid gap-4 lg:grid-cols-[1.1fr_1fr]">
					<div className="space-y-3">
						<div
							ref={stageRef}
							className="flex min-h-28 items-center rounded-lg border border-dashed border-zinc-700 bg-zinc-950/40 p-4"
						>
							<lifecycle-probe ref={hostRef} className="w-full" />
						</div>
						{!defined && (
							<p className="text-xs text-zinc-500">
								The element has no shadow root and no behavior yet — only a tag
								name waiting for a definition.
							</p>
						)}
						{defined && !attached && (
							<p className="text-xs text-zinc-500">
								The element is detached from the document. Re-insert it to run{" "}
								<code className="text-emerald-300">connectedCallback</code>{" "}
								again.
							</p>
						)}
						<div className="flex flex-wrap gap-2">
							<button
								type="button"
								onClick={define}
								disabled={defined}
								className="rounded-lg border border-orange-500/30 bg-orange-500/10 px-3 py-2 text-xs font-medium text-orange-300 hover:bg-orange-500/20 disabled:cursor-not-allowed disabled:opacity-40"
							>
								Define element
							</button>
							<button
								type="button"
								onClick={changeCount}
								disabled={!defined || !attached}
								className="rounded-lg border border-zinc-700 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-40"
							>
								Change count attribute
							</button>
							<button
								type="button"
								onClick={changeIgnored}
								disabled={!defined || !attached}
								className="rounded-lg border border-zinc-700 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-40"
							>
								Set ignored attribute
							</button>
							{attached ? (
								<button
									type="button"
									onClick={remove}
									disabled={!defined}
									className="rounded-lg border border-zinc-700 px-3 py-2 text-xs text-zinc-300 hover:bg-zinc-900 disabled:cursor-not-allowed disabled:opacity-40"
								>
									Remove from document
								</button>
							) : (
								<button
									type="button"
									onClick={reinsert}
									className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300 hover:bg-emerald-500/20"
								>
									Re-insert element
								</button>
							)}
						</div>
					</div>

					<div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4">
						<div className="mb-2 flex items-center justify-between text-xs uppercase tracking-wider text-zinc-500">
							<span>Callback log</span>
							<span className="text-orange-300">{entries.length}</span>
						</div>
						{entries.length === 0 ? (
							<p className="text-sm text-zinc-500">
								{defined
									? "Already defined in this session. Change the observed attribute or remove and re-insert the element to replay callbacks."
									: "Define the element, then change the observed attribute or move the element out and back."}
							</p>
						) : (
							<ol className="space-y-2">
								{entries.map((entry, index) => (
									<li
										key={entry.id}
										className="flex gap-3 rounded-md border border-zinc-800/80 bg-zinc-900/60 px-3 py-2 font-mono text-xs"
									>
										<span className="text-zinc-600">
											{String(index + 1).padStart(2, "0")}
										</span>
										<span className={phaseColor(entry.phase)}>
											{entry.phase}
										</span>
									</li>
								))}
							</ol>
						)}
						<p className="mt-3 text-xs text-zinc-500">
							<code className="text-amber-300">count</code> is observed, so it
							logs. <code className="text-zinc-300">data-note</code> is not in{" "}
							<code>observedAttributes</code>, so changing it stays silent — but
							the attribute still changes in the DOM:{" "}
							<span className="font-mono text-amber-300">
								{note === null ? "null" : `"${note}"`}
							</span>
							.
						</p>
					</div>
				</div>

				<ShikiCode
					language="javascript"
					showLineNumbers={false}
					className="text-xs"
					code={`class LifecycleProbe extends HTMLElement {
  static observedAttributes = ["count"];

  constructor() {
    super();
    this.attachShadow({ mode: "open" });
  }
  connectedCallback() {}
  attributeChangedCallback(name, oldValue, value) {}
  disconnectedCallback() {}
}

customElements.define("lifecycle-probe", LifecycleProbe);`}
				/>
			</div>
		</DemoSection>
	);
}
