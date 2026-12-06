import { useEffect, useRef, useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";

const TAG = "event-probe";
const EVENT_NAME = "probe:bump";

class EventProbe extends HTMLElement {
	private options = { bubbles: true, composed: true };
	private button: HTMLButtonElement | null = null;
	private count = 0;

	constructor() {
		super();
		const root = this.attachShadow({ mode: "open" });
		root.innerHTML = `
			<style>
				:host { display: block; }
				.shell {
					display: flex;
					align-items: center;
					gap: 12px;
					border: 1px solid var(--color-orange-500);
					border-radius: 10px;
					background: color-mix(in oklab, var(--color-orange-500) 8%, transparent);
					padding: 12px 14px;
				}
				.label {
					font-size: 11px;
					letter-spacing: 0.08em;
					text-transform: uppercase;
					color: var(--color-zinc-400);
				}
				button {
					border: 1px solid var(--color-orange-500);
					border-radius: 6px;
					background: var(--color-orange-500);
					color: var(--color-on-accent);
					padding: 7px 12px;
					font-size: 12px;
					font-weight: 600;
					cursor: pointer;
				}
				.count {
					margin-left: auto;
					font-size: 18px;
					font-weight: 700;
					color: var(--color-orange-300);
					font-variant-numeric: tabular-nums;
				}
			</style>
			<div class="shell">
				<span class="label">shadow root</span>
				<button type="button">Dispatch probe:bump</button>
				<span class="count">0</span>
			</div>
		`;
		this.button = root.querySelector<HTMLButtonElement>("button");
		this.button?.addEventListener("click", () => this.bump());
	}

	setOptions(options: { bubbles: boolean; composed: boolean }) {
		this.options = options;
	}

	private bump() {
		this.count += 1;
		const count = this.shadowRoot?.querySelector(".count");
		if (count) count.textContent = String(this.count);
		this.button?.dispatchEvent(
			new CustomEvent(EVENT_NAME, {
				bubbles: this.options.bubbles,
				composed: this.options.composed,
				detail: { count: this.count },
			}),
		);
	}
}

if (typeof customElements !== "undefined" && !customElements.get(TAG)) {
	customElements.define(TAG, EventProbe);
}

type Zone = "inside" | "host" | "outer";

interface Hit {
	id: number;
	zone: Zone;
	target: string;
	path: number;
}

const ZONES: { id: Zone; label: string; note: string }[] = [
	{
		id: "inside",
		label: "Inside shadow",
		note: "Direct listener on the internal button.",
	},
	{
		id: "host",
		label: "Host element",
		note: "target is retargeted to the host.",
	},
	{
		id: "outer",
		label: "Outer page",
		note: "Needs composed and bubbling to reach this ancestor.",
	},
];

export function EventBoundaryDemo() {
	const [bubbles, setBubbles] = useState(true);
	const [composed, setComposed] = useState(true);
	const [hits, setHits] = useState<Hit[]>([]);
	const hostRef = useRef<HTMLElement>(null);
	const outerRef = useRef<HTMLDivElement>(null);
	const nextId = useRef(0);

	useEffect(() => {
		const host = hostRef.current;
		const outer = outerRef.current;
		if (!host || !outer) return;

		const record = (zone: Zone) => (event: Event) => {
			const target =
				event.target instanceof Element
					? event.target.tagName.toLowerCase()
					: "unknown";
			const path = event.composedPath().length;
			setHits((previous) => [
				...previous,
				{
					id: nextId.current++,
					zone,
					target,
					path,
				},
			]);
		};

		const inner = host.shadowRoot?.querySelector("button");
		const onInside = record("inside");
		const onHost = record("host");
		const onOuter = record("outer");

		inner?.addEventListener(EVENT_NAME, onInside);
		host.addEventListener(EVENT_NAME, onHost);
		outer.addEventListener(EVENT_NAME, onOuter);

		return () => {
			inner?.removeEventListener(EVENT_NAME, onInside);
			host.removeEventListener(EVENT_NAME, onHost);
			outer.removeEventListener(EVENT_NAME, onOuter);
		};
	}, []);

	useEffect(() => {
		const host = hostRef.current as
			| (HTMLElement & {
					setOptions?: (options: {
						bubbles: boolean;
						composed: boolean;
					}) => void;
			  })
			| null;
		host?.setOptions?.({ bubbles, composed });
	}, [bubbles, composed]);

	return (
		<DemoSection
			title="Demo 6: Events across the boundary"
			description="The same event has two identities. Inside the shadow tree its target is the internal button; outside it is retargeted to the host. composed decides whether the event can cross at all."
		>
			<div className="space-y-5">
				<div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-zinc-300">
					<label className="flex items-center gap-2">
						<input
							type="checkbox"
							checked={bubbles}
							onChange={(event) => setBubbles(event.target.checked)}
							className="accent-orange-400"
						/>
						bubbles
					</label>
					<label className="flex items-center gap-2">
						<input
							type="checkbox"
							checked={composed}
							onChange={(event) => setComposed(event.target.checked)}
							className="accent-amber-400"
						/>
						composed
					</label>
					<span className="text-xs text-zinc-500">
						{hits.length} hit{hits.length === 1 ? "" : "s"} logged
					</span>
					<button
						type="button"
						onClick={() => setHits([])}
						className="ml-auto rounded-md border border-zinc-700 px-2 py-1 text-xs text-zinc-400 hover:bg-zinc-900"
					>
						Clear log
					</button>
				</div>

				<div
					ref={outerRef}
					className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4"
				>
					<div className="mb-3 text-xs uppercase tracking-wider text-zinc-500">
						Outer page · listens for "{EVENT_NAME}"
					</div>
					<event-probe ref={hostRef} />
				</div>

				<div className="grid gap-3 md:grid-cols-3">
					{ZONES.map((zone) => {
						const zoneHits = hits.filter((hit) => hit.zone === zone.id);
						const last = zoneHits[zoneHits.length - 1];
						return (
							<div
								key={zone.id}
								data-zone={zone.id}
								className={`rounded-lg border p-3 ${last ? "border-orange-500/30 bg-orange-500/5" : "border-zinc-800 bg-zinc-950/40"}`}
							>
								<div className="text-xs uppercase tracking-wider text-zinc-500">
									{zone.label}
								</div>
								<div className="mt-1 text-lg font-semibold text-zinc-100">
									{zoneHits.length}
								</div>
								<div className="text-xs text-zinc-500">
									{last ? `last target: ${last.target}` : zone.note}
								</div>
							</div>
						);
					})}
				</div>

				<div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4">
					<div className="mb-2 flex items-center justify-between text-xs uppercase tracking-wider text-zinc-500">
						<span>Delivery log</span>
						{hits.length > 8 && (
							<span className="normal-case text-zinc-600">
								last 8 of {hits.length}
							</span>
						)}
					</div>
					{hits.length === 0 ? (
						<p className="text-sm text-zinc-500">
							Click the button inside the shadow root to dispatch a real event.
						</p>
					) : (
						<ol className="space-y-2">
							{hits.slice(-8).map((hit) => (
								<li
									key={hit.id}
									className="flex flex-wrap items-center gap-3 rounded-md border border-zinc-800/80 bg-zinc-900/60 px-3 py-2 font-mono text-xs"
								>
									<span className="w-14 text-zinc-500">{hit.zone}</span>
									<span className="text-zinc-300">target: {hit.target}</span>
									<span className="ml-auto text-zinc-600">
										composedPath: {hit.path}
									</span>
								</li>
							))}
						</ol>
					)}
				</div>

				<p className="text-xs text-zinc-400">
					With <code className="text-orange-300">bubbles: false</code> and{" "}
					<code className="text-amber-300">composed: true</code>, the host still
					receives the event because it is the retargeted target outside the
					shadow tree; the outer page does not. With{" "}
					<code className="text-orange-300">composed: false</code>, the event
					stops at the shadow boundary even when{" "}
					<code className="text-amber-300">bubbles: true</code>. Turn both off
					and the internal listener still runs, because it sits on the target.
				</p>

				<ShikiCode
					language="javascript"
					showLineNumbers={false}
					className="text-xs"
					code={`button.dispatchEvent(new CustomEvent("probe:bump", {
  bubbles: true,
  composed: true,
  detail: { count: 1 },
}));

// inside the shadow root: event.target === button
// outside the boundary:   event.target === host`}
				/>
			</div>
		</DemoSection>
	);
}
