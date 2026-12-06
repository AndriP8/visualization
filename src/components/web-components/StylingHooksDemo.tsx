import { useEffect, useRef, useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";

const TAG = "styling-probe";

const ACCENTS = [
	{ id: "orange", label: "Orange", value: "var(--color-orange-500)" },
	{ id: "cyan", label: "Cyan", value: "var(--color-cyan-500)" },
	{ id: "rose", label: "Rose", value: "var(--color-rose-500)" },
] as const;

type AccentId = (typeof ACCENTS)[number]["id"];

class StylingProbe extends HTMLElement {
	constructor() {
		super();
		const root = this.attachShadow({ mode: "open" });
		root.innerHTML = `
			<style>
				:host {
					display: block;
					--probe-accent: var(--color-orange-500);
				}
				.shell {
					border: 1px solid var(--color-zinc-700);
					border-radius: 10px;
					background: var(--color-zinc-950);
					padding: 16px;
					display: flex;
					flex-direction: column;
					align-items: flex-start;
					gap: 12px;
				}
				.inner {
					border: 1px solid var(--color-zinc-700);
					border-radius: 6px;
					padding: 6px 10px;
					font-size: 12px;
					color: var(--color-zinc-300);
				}
				button {
					border: 1px solid var(--probe-accent);
					border-radius: 6px;
					background: var(--probe-accent);
					color: var(--color-on-accent);
					padding: 8px 14px;
					font-size: 13px;
					font-weight: 600;
					cursor: pointer;
				}
			</style>
			<div class="shell">
				<span class="inner">.inner — shadow markup</span>
				<button part="action" type="button">Themed action</button>
			</div>
		`;
	}
}

if (typeof customElements !== "undefined" && !customElements.get(TAG)) {
	customElements.define(TAG, StylingProbe);
}

export function StylingHooksDemo() {
	const [accentId, setAccentId] = useState<AccentId>("orange");
	const [partRule, setPartRule] = useState(false);
	const [leakRule, setLeakRule] = useState(false);
	const hostRef = useRef<HTMLElement>(null);

	useEffect(() => {
		const host = hostRef.current;
		const accent = ACCENTS.find((item) => item.id === accentId);
		if (!host || !accent) return;
		host.style.setProperty("--probe-accent", accent.value);
	}, [accentId]);

	const channels = [
		{
			label: "CSS custom property",
			selector: "--probe-accent",
			status: "Inherited",
			tone: "text-emerald-300",
			detail: "Custom properties inherit through the boundary.",
		},
		{
			label: "::part()",
			selector: "::part(action)",
			status: partRule ? "Styled" : "Rule off",
			tone: partRule ? "text-emerald-300" : "text-zinc-500",
			detail: "Only internals marked with part= can be styled.",
		},
		{
			label: "Global page rule",
			selector: ".inner",
			status: leakRule ? "Blocked by boundary" : "Rule off",
			tone: leakRule ? "text-rose-300" : "text-zinc-500",
			detail: "The page selector cannot match inside the shadow root.",
		},
	];

	return (
		<DemoSection
			title="Demo 5: Styling across the boundary"
			description="Page selectors cannot match inside shadow markup, so components expose controlled hooks. A custom property inherits through the boundary; ::part() styles one named internal. Inherited properties still flow in; selector rules stay out."
		>
			<div className="space-y-5">
				<style>{`
					.wc-part-on ::part(action) {
						text-transform: uppercase;
						letter-spacing: 0.08em;
						border-style: dashed;
					}
					.wc-leak-on .inner {
						color: var(--color-rose-300);
						border-color: var(--color-rose-500);
						background: color-mix(in oklab, var(--color-rose-500) 15%, transparent);
					}
				`}</style>

				<div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-zinc-300">
					<fieldset className="flex flex-wrap items-center gap-2">
						<legend className="sr-only">Choose an accent color</legend>
						{ACCENTS.map((accent) => (
							<button
								key={accent.id}
								type="button"
								aria-pressed={accentId === accent.id}
								onClick={() => setAccentId(accent.id)}
								className={`flex items-center gap-2 rounded-md border px-2 py-1 text-xs ${accentId === accent.id ? "border-orange-500/40 bg-orange-500/10 text-orange-300" : "border-zinc-700 text-zinc-400 hover:bg-zinc-900"}`}
							>
								<span
									className="h-3 w-3 rounded-full"
									style={{ backgroundColor: accent.value }}
								/>
								{accent.label}
							</button>
						))}
					</fieldset>
					<label className="flex items-center gap-2 text-xs">
						<input
							type="checkbox"
							checked={partRule}
							onChange={(event) => setPartRule(event.target.checked)}
							className="accent-emerald-400"
						/>
						Style the exposed part with ::part()
					</label>
					<label className="flex items-center gap-2 text-xs">
						<input
							type="checkbox"
							checked={leakRule}
							onChange={(event) => setLeakRule(event.target.checked)}
							className="accent-rose-400"
						/>
						Try a global .inner rule
					</label>
				</div>

				<div className="grid gap-4 md:grid-cols-2">
					<div
						className={`${partRule ? "wc-part-on " : ""}${leakRule ? "wc-leak-on " : ""}rounded-lg border border-zinc-800 bg-zinc-950/50 p-4`}
					>
						<div className="mb-3 text-xs uppercase tracking-wider text-zinc-500">
							Preview
						</div>
						<styling-probe ref={hostRef} />
					</div>

					<div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4">
						<div className="mb-2 text-xs uppercase tracking-wider text-zinc-500">
							What crossed the boundary
						</div>
						<div className="space-y-3">
							{channels.map((channel) => (
								<div key={channel.label}>
									<div className="flex items-center justify-between gap-3">
										<span className="text-sm text-zinc-200">
											{channel.label}
										</span>
										<span className={`text-xs font-medium ${channel.tone}`}>
											{channel.status}
										</span>
									</div>
									<div className="font-mono text-xs text-zinc-500">
										{channel.selector}
									</div>
									<p className="mt-1 text-xs text-zinc-400">{channel.detail}</p>
								</div>
							))}
						</div>
					</div>
				</div>

				<ShikiCode
					language="css"
					showLineNumbers={false}
					className="text-xs"
					code={`/* inherits through the boundary */
themed-button { --accent: var(--color-cyan-500); }

/* reaches an exposed part only */
themed-button::part(action) {
  text-transform: uppercase;
}

/* blocked: .inner lives inside the shadow root */
.page .inner { color: red; }`}
				/>
			</div>
		</DemoSection>
	);
}
