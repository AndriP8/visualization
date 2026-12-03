import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { type BoundaryMode, buildBoundaryPlan } from "./hydration";

const MODES: Array<{ value: BoundaryMode; label: string }> = [
	{ value: "full", label: "Full hydration" },
	{ value: "selective", label: "Selective hydration" },
];

export function SelectiveHydrationDemo() {
	const [mode, setMode] = useState<BoundaryMode>("full");
	const plan = buildBoundaryPlan(mode);
	const fullPlan = buildBoundaryPlan("full");
	const savedMs = fullPlan.searchInteractiveAtMs - plan.searchInteractiveAtMs;

	return (
		<DemoSection
			title="Demo 5: Selective hydration (simplified priority)"
			description="Two Suspense boundaries: comments takes 40 ms to hydrate and search takes 8 ms. Full hydration walks the tree in order, so search waits behind comments. This demo uses a fixed priority to show the ordering; React itself raises the boundary the user interacts with first, then hydrates the rest in idle time."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap gap-2">
					{MODES.map((option) => (
						<button
							key={option.value}
							type="button"
							aria-pressed={mode === option.value}
							onClick={() => setMode(option.value)}
							className={`rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
								mode === option.value
									? "border-indigo-500/40 bg-indigo-500/15 text-indigo-200"
									: "border-zinc-700 bg-zinc-800 text-zinc-300 hover:border-zinc-600"
							}`}
						>
							{option.label}
						</button>
					))}
				</div>

				<div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
					<div className="rounded-lg border border-zinc-700 bg-zinc-900 p-3">
						<p className="text-[10px] uppercase tracking-wider text-zinc-500">
							Search interactive at
						</p>
						<p className="font-mono text-lg font-semibold text-zinc-50">
							{plan.searchInteractiveAtMs} ms
						</p>
					</div>
					<div className="rounded-lg border border-zinc-700 bg-zinc-900 p-3">
						<p className="text-[10px] uppercase tracking-wider text-zinc-500">
							Comments interactive at
						</p>
						<p className="font-mono text-lg font-semibold text-zinc-50">
							{plan.commentsInteractiveAtMs} ms
						</p>
					</div>
					<div className="col-span-2 rounded-lg border border-zinc-700 bg-zinc-900 p-3 sm:col-span-1">
						<p className="text-[10px] uppercase tracking-wider text-zinc-500">
							Total hydration work
						</p>
						<p className="font-mono text-lg font-semibold text-zinc-50">
							{plan.totalMs} ms
						</p>
					</div>
				</div>

				<div className="rounded-xl border border-zinc-700 bg-zinc-900 p-4">
					<p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
						Hydration order
					</p>
					<ol className="mt-3 space-y-2">
						{plan.boundaries.map((boundary, index) => (
							<li
								key={boundary.id}
								className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950 p-3"
							>
								<div className="flex items-center gap-3">
									<span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-500/15 font-mono text-xs font-semibold text-indigo-300">
										{index + 1}
									</span>
									<div>
										<p className="text-sm font-semibold text-zinc-50">
											{boundary.label}
										</p>
										<p className="text-xs text-zinc-500">
											{boundary.costMs} ms of hydration work
										</p>
									</div>
								</div>
								<span className="rounded-full border border-zinc-700 bg-zinc-800 px-2 py-1 font-mono text-xs text-zinc-300">
									interactive at {boundary.interactiveAtMs} ms
								</span>
							</li>
						))}
					</ol>
				</div>

				<div className="rounded-xl border border-zinc-700 bg-zinc-900 p-4">
					<div className="flex items-center justify-between gap-2">
						<span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
							Timeline
						</span>
						<span className="font-mono text-xs text-zinc-500">
							scale: 0–{plan.totalMs} ms
						</span>
					</div>

					<div className="mt-4 space-y-3">
						{plan.boundaries.map((boundary) => {
							const left =
								((boundary.interactiveAtMs - boundary.costMs) / plan.totalMs) *
								100;
							const width = (boundary.costMs / plan.totalMs) * 100;
							const barColor =
								boundary.id === "search" ? "bg-indigo-500" : "bg-violet-500";

							return (
								<div key={boundary.id}>
									<div className="flex items-baseline justify-between gap-2">
										<span className="text-xs text-zinc-300">
											{boundary.label}
										</span>
										<span className="font-mono text-xs text-zinc-400">
											{boundary.costMs} ms
										</span>
									</div>
									<div className="mt-1 h-4 overflow-hidden rounded bg-zinc-800">
										<div
											className={`h-full rounded ${barColor} transition-all duration-300`}
											style={{
												marginLeft: `${left}%`,
												width: `${width}%`,
											}}
										/>
									</div>
								</div>
							);
						})}
					</div>

					<div className="mt-3 flex justify-between font-mono text-[10px] text-zinc-500">
						<span>0 ms</span>
						<span>{plan.totalMs / 2} ms</span>
						<span>{plan.totalMs} ms</span>
					</div>
				</div>

				<div
					aria-live="polite"
					className="rounded-lg border border-indigo-500/20 bg-indigo-500/5 p-3"
				>
					<p className="text-sm text-zinc-200">
						{mode === "selective"
							? `The search box becomes interactive at ${
									plan.searchInteractiveAtMs
								} ms, ${savedMs} ms before full hydration.`
							: `The search box waits until ${plan.searchInteractiveAtMs} ms because comments hydrate first.`}
					</p>
					<p className="mt-1 text-xs text-zinc-400">
						Total work is still {plan.totalMs} ms in both modes. Selective
						hydration changes the order, not the amount of work.
					</p>
				</div>

				<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3">
					<p className="text-xs font-semibold text-zinc-200">What to notice</p>
					<ul className="mt-1 space-y-1 text-xs text-zinc-400">
						<li>
							Full hydration follows tree order. The fast search box sits behind
							the slow comments widget, so it waits 48 ms.
						</li>
						<li>
							This simplified scheduler gives the search boundary priority, so
							search becomes interactive at 8 ms instead of 48 ms.
						</li>
						<li>
							The comments widget still spends 40 ms of work. Selective
							hydration does not make slow work disappear; it stops fast
							boundaries from waiting behind it.
						</li>
						<li>
							This is not React's exact policy. React prioritizes by
							interaction, not cost: a click raises the Suspense boundary it
							hits, and the remaining boundaries hydrate in idle time.
						</li>
					</ul>
				</div>
			</div>
		</DemoSection>
	);
}
