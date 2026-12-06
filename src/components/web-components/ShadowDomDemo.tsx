import { useRef, useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";

const TAG = "shadow-probe";

class ShadowProbe extends HTMLElement {
	constructor() {
		super();
		const root = this.attachShadow({ mode: "open" });
		root.innerHTML = `
			<style>
				:host { display: block; }
				.shell {
					border: 1px solid var(--color-amber-500);
					background: color-mix(in oklab, var(--color-amber-500) 8%, transparent);
					border-radius: 8px;
					padding: 14px 16px;
				}
				.heading {
					font-size: 11px;
					letter-spacing: 0.08em;
					text-transform: uppercase;
					color: var(--color-zinc-400);
				}
				.secret {
					display: inline-flex;
					margin-top: 10px;
					border: 1px solid var(--color-amber-500);
					border-radius: 999px;
					padding: 4px 10px;
					font-size: 12px;
					color: var(--color-amber-300);
					background: color-mix(in oklab, var(--color-amber-500) 12%, transparent);
				}
				p {
					margin: 10px 0 0;
					font-size: 12px;
					line-height: 1.5;
					color: var(--color-zinc-400);
				}
			</style>
			<div class="shell">
				<div class="heading">Inside the shadow root</div>
				<span class="secret">.secret</span>
				<p>This copy keeps its own style. The page rule never reaches it.</p>
			</div>
		`;
	}
}

if (typeof customElements !== "undefined" && !customElements.get(TAG)) {
	customElements.define(TAG, ShadowProbe);
}

type ProbeResult = "host" | "shadow";

const RESULT_COPY: Record<ProbeResult, { path: string; note: string }> = {
	host: {
		path: 'host.querySelector(".secret")',
		note: "The light tree has no matching node. Shadow content is not part of it.",
	},
	shadow: {
		path: 'host.shadowRoot.querySelector(".secret")',
		note: "The open shadow root is a separate tree, reachable only through the host.",
	},
};

export function ShadowDomDemo() {
	const [pageCss, setPageCss] = useState(true);
	const [probe, setProbe] = useState<ProbeResult>("host");
	const hostRef = useRef<HTMLElement>(null);
	const result = RESULT_COPY[probe];
	const host = hostRef.current;
	const found = host
		? probe === "host"
			? host.querySelector(".secret")
			: host.shadowRoot?.querySelector(".secret")
		: null;

	return (
		<DemoSection
			title="Demo 2: Shadow DOM encapsulation"
			description="The same markup and class name appear in two trees. Page CSS recolors only the light-DOM copy, and an ordinary selector cannot see into the shadow root."
		>
			<div className="space-y-5">
				<style>{`
					.shadow-demo-page .secret {
						color: var(--color-rose-300);
						border-color: var(--color-rose-500);
						background: color-mix(in oklab, var(--color-rose-500) 12%, transparent);
					}
				`}</style>
				<div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-zinc-300">
					<label className="flex items-center gap-2">
						<input
							type="checkbox"
							checked={pageCss}
							onChange={(event) => setPageCss(event.target.checked)}
							className="accent-rose-400"
						/>
						Page stylesheet targets{" "}
						<code className="text-rose-300">.secret</code>
					</label>
					<div className="ml-auto flex gap-2">
						<button
							type="button"
							onClick={() => setProbe("host")}
							className={`rounded-md border px-2 py-1 font-mono text-xs ${probe === "host" ? "border-orange-500/40 bg-orange-500/10 text-orange-300" : "border-zinc-700 text-zinc-400 hover:bg-zinc-900"}`}
						>
							host.querySelector
						</button>
						<button
							type="button"
							onClick={() => setProbe("shadow")}
							className={`rounded-md border px-2 py-1 font-mono text-xs ${probe === "shadow" ? "border-orange-500/40 bg-orange-500/10 text-orange-300" : "border-zinc-700 text-zinc-400 hover:bg-zinc-900"}`}
						>
							host.shadowRoot.querySelector
						</button>
					</div>
				</div>

				<div
					className={`grid gap-4 md:grid-cols-2 ${pageCss ? "shadow-demo-page" : ""}`}
				>
					<div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4">
						<div className="text-xs uppercase tracking-wider text-zinc-500">
							Light DOM
						</div>
						<span className="secret mt-3 inline-flex rounded-full border border-zinc-600 px-3 py-1 text-xs text-zinc-300">
							.secret
						</span>
						<p className="mt-3 text-xs text-zinc-400">
							A page stylesheet can match this node, so the toggle recolors it.
						</p>
					</div>

					<div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4">
						<div className="text-xs uppercase tracking-wider text-zinc-500">
							Shadow DOM
						</div>
						<div className="mt-3">
							<shadow-probe ref={hostRef} />
						</div>
					</div>
				</div>

				<div className="rounded-lg border border-orange-500/20 bg-orange-500/5 p-4">
					<div className="font-mono text-xs text-zinc-300">{result.path}</div>
					<div
						className={`mt-1 text-sm font-semibold ${found ? "text-emerald-300" : "text-rose-300"}`}
					>
						→ {found ? "found the span" : "null"}
					</div>
					<p className="mt-2 text-xs text-zinc-400">{result.note}</p>
					<p className="mt-2 text-xs text-zinc-500">
						<code>mode: "open"</code> exposes{" "}
						<code className="text-orange-300">host.shadowRoot</code>. With{" "}
						<code>mode: "closed"</code> that property is{" "}
						<code className="text-zinc-300">null</code>.
					</p>
				</div>

				<ShikiCode
					language="javascript"
					showLineNumbers={false}
					className="text-xs"
					code={`class ShadowProbe extends HTMLElement {
  constructor() {
    super();
    const root = this.attachShadow({ mode: "open" });
    root.innerHTML = \`
      <style>.secret { color: var(--color-amber-300); }</style>
      <span class="secret">.secret</span>
    \`;
  }
}`}
				/>
			</div>
		</DemoSection>
	);
}
