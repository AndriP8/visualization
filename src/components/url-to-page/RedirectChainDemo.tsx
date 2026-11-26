import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import {
	buildRedirectPlan,
	type ConnectionState,
	type RedirectTarget,
	RTT_MS,
} from "./requestModel";

const TARGET_OPTIONS: Array<{ value: RedirectTarget; label: string }> = [
	{ value: "chain", label: "Redirect chain" },
	{ value: "direct", label: "Direct URL" },
];

const CONNECTION_OPTIONS: Array<{
	value: ConnectionState;
	label: string;
}> = [
	{ value: "new", label: "New connection" },
	{ value: "reused", label: "Reused connection" },
];

export function RedirectChainDemo() {
	const [target, setTarget] = useState<RedirectTarget>("chain");
	const [connection, setConnection] = useState<ConnectionState>("new");

	const plan = buildRedirectPlan({ target, connection });
	const setupCount =
		(connection === "new" ? 1 : 0) +
		plan.hops.filter((hop) => hop.setupMs > 0).length;

	return (
		<DemoSection
			title="Demo 3: Redirect chain"
			description="A redirect is a response that tells the browser to request a different URL. It is a full request and response cycle, not a free rewrite. This chain changes paths twice and the host once before the final HTML."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap gap-6">
					<fieldset className="m-0 min-w-0 border-0 p-0 space-y-2">
						<legend className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
							Requested URL
						</legend>
						<div className="flex gap-2">
							{TARGET_OPTIONS.map((option) => (
								<button
									key={option.value}
									type="button"
									aria-pressed={target === option.value}
									onClick={() => setTarget(option.value)}
									className={`px-4 py-2 rounded-lg text-sm font-semibold border transition-all ${
										target === option.value
											? "bg-teal-500/15 text-teal-300 border-teal-500/40"
											: "bg-zinc-800 text-zinc-400 border-zinc-700 hover:border-zinc-600"
									}`}
								>
									{option.label}
								</button>
							))}
						</div>
					</fieldset>

					<fieldset className="m-0 min-w-0 border-0 p-0 space-y-2">
						<legend className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
							Connection
						</legend>
						<div className="flex gap-2">
							{CONNECTION_OPTIONS.map((option) => (
								<button
									key={option.value}
									type="button"
									aria-pressed={connection === option.value}
									onClick={() => setConnection(option.value)}
									className={`px-4 py-2 rounded-lg text-sm font-semibold border transition-all ${
										connection === option.value
											? "bg-teal-500/15 text-teal-300 border-teal-500/40"
											: "bg-zinc-800 text-zinc-400 border-zinc-700 hover:border-zinc-600"
									}`}
								>
									{option.label}
								</button>
							))}
						</div>
					</fieldset>
				</div>

				<div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
					<div className="rounded-lg border border-zinc-700 bg-zinc-900 p-3">
						<p className="text-xs text-zinc-400">Redirect overhead</p>
						<p className="text-2xl font-semibold text-rose-300">
							{plan.redirectMs} ms
						</p>
						<p className="text-xs text-zinc-500">
							{plan.redirectCount} redirect{plan.redirectCount === 1 ? "" : "s"}
						</p>
					</div>
					<div className="rounded-lg border border-zinc-700 bg-zinc-900 p-3">
						<p className="text-xs text-zinc-400">Network setup</p>
						<p className="text-2xl font-semibold text-cyan-300">
							{plan.setupMs} ms
						</p>
						<p className="text-xs text-zinc-500">
							{setupCount === 0
								? "First origin already open"
								: `${setupCount} connection${setupCount === 1 ? "" : "s"} in total`}
						</p>
					</div>
					<div className="rounded-lg border border-zinc-700 bg-zinc-900 p-3">
						<p className="text-xs text-zinc-400">Total before HTML</p>
						<p className="text-2xl font-semibold text-teal-300">
							{plan.totalMs} ms
						</p>
						<p className="text-xs text-zinc-500">Including the final request</p>
					</div>
				</div>

				<ol className="space-y-3">
					{plan.hops.map((hop) => (
						<li
							key={hop.id}
							className={`rounded-xl border p-3 ${
								hop.status === 200
									? "border-emerald-500/30 bg-emerald-500/5"
									: "border-rose-500/30 bg-rose-500/5"
							}`}
						>
							<div className="flex flex-wrap items-center gap-2">
								<span
									className={`rounded border px-2 py-0.5 font-mono text-xs font-semibold ${
										hop.status === 200
											? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
											: "border-rose-500/30 bg-rose-500/15 text-rose-300"
									}`}
								>
									{hop.status}
								</span>
								<span className="break-all font-mono text-xs text-zinc-300">
									{hop.url}
								</span>
							</div>
							{hop.location && (
								<p className="mt-2 break-all font-mono text-xs text-zinc-400">
									→ {hop.location}
								</p>
							)}
							<div className="mt-2 flex flex-wrap items-baseline justify-between gap-2 text-xs">
								<span className="text-zinc-400">{hop.note}</span>
								<span className="font-mono text-zinc-500">
									{hop.setupMs + hop.costMs} ms · {hop.costMs / RTT_MS} RTT
									{hop.costMs === RTT_MS ? "" : "s"}
								</span>
							</div>
							{hop.setupMs > 0 && hop.setupNote && (
								<p className="mt-1 text-xs text-cyan-300">
									+{hop.setupMs} ms setup — {hop.setupNote}
								</p>
							)}
						</li>
					))}
				</ol>

				<p className="text-xs text-zinc-500">
					Each origin pays for its own connection: the first request, then www
					(200 ms). Same-origin redirects add no setup. Each redirect's exchange
					costs one round trip at {RTT_MS} ms.
				</p>

				<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3">
					<p className="text-xs font-semibold text-zinc-200">What to notice</p>
					<ul className="mt-1 space-y-1 text-xs text-zinc-400">
						{target === "chain" ? (
							<>
								<li>
									Each redirect's exchange adds 1 RTT. The three exchanges cost
									120 ms, and the new www origin adds 200 ms more: 320 ms before
									the final HTML.
								</li>
								<li>
									Connection reuse only covers the first origin. A redirect to a
									new scheme or host still opens a connection, so this chain
									still pays 200 ms for www; a scheme change would pay its own
									setup too.
								</li>
							</>
						) : (
							<>
								<li>
									A direct URL removes all three redirect cycles. The final
									request and response still cost 80 ms.
								</li>
								<li>
									Connection reuse removes the initial 200 ms setup. The final
									request and response still cost 80 ms.
								</li>
							</>
						)}
					</ul>
				</div>
			</div>
		</DemoSection>
	);
}
