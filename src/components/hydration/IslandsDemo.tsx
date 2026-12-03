import { useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import { buildIslandPlan, type IslandMode } from "./hydration";

const MODES: Array<{ value: IslandMode; label: string }> = [
	{ value: "full", label: "Full hydration" },
	{ value: "islands", label: "Islands" },
];

export function IslandsDemo() {
	const [mode, setMode] = useState<IslandMode>("full");
	const plan = buildIslandPlan(mode);
	const interactiveRegions = plan.regions.filter(
		(region) => region.hydrated && region.interactive,
	).length;

	return (
		<DemoSection
			title="Demo 4: Full hydration vs islands"
			description="One page with a static article, a search box, and a comments widget. Full hydration pays to hydrate every region. Islands ship JavaScript only to the regions that need behavior."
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
							JavaScript shipped
						</p>
						<p className="font-mono text-lg font-semibold text-zinc-50">
							{plan.totalJsKb} KB
						</p>
					</div>
					<div className="rounded-lg border border-zinc-700 bg-zinc-900 p-3">
						<p className="text-[10px] uppercase tracking-wider text-zinc-500">
							Hydration work
						</p>
						<p className="font-mono text-lg font-semibold text-zinc-50">
							{plan.totalWorkMs} ms
						</p>
					</div>
					<div className="col-span-2 rounded-lg border border-zinc-700 bg-zinc-900 p-3 sm:col-span-1">
						<p className="text-[10px] uppercase tracking-wider text-zinc-500">
							Interactive regions
						</p>
						<p className="font-mono text-lg font-semibold text-zinc-50">
							{interactiveRegions} of 3
						</p>
					</div>
				</div>

				<p className="text-[11px] text-zinc-500">
					The article never becomes interactive in either mode. Islands save its
					JavaScript and hydration work, not the count of interactive regions.
				</p>

				<div className="grid gap-3 lg:grid-cols-3">
					{plan.regions.map((region) => {
						const status = match(region)
							.with({ hydrated: false }, () => ({
								label: "Static HTML",
								className: "border-zinc-600 bg-zinc-700/30 text-zinc-300",
							}))
							.with({ interactive: true }, () => ({
								label: "Interactive",
								className:
									"border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
							}))
							.otherwise(() => ({
								label: "Hydrated, no behavior",
								className: "border-amber-500/30 bg-amber-500/10 text-amber-300",
							}));

						return (
							<div
								key={region.id}
								className="rounded-xl border border-zinc-700 bg-zinc-900 p-4"
							>
								<div className="flex items-start justify-between gap-2">
									<div>
										<p className="text-sm font-semibold text-zinc-50">
											{region.label}
										</p>
										<p className="mt-1 text-xs text-zinc-400">
											{region.description}
										</p>
									</div>
									<span
										className={`shrink-0 rounded-full border px-2 py-1 text-[10px] font-medium ${status.className}`}
									>
										{status.label}
									</span>
								</div>

								<div className="mt-4 grid grid-cols-2 gap-2 text-xs">
									<div className="rounded-lg bg-zinc-950 p-2">
										<p className="text-[10px] uppercase tracking-wider text-zinc-500">
											JS
										</p>
										<p className="font-mono text-zinc-200">{region.jsKb} KB</p>
									</div>
									<div className="rounded-lg bg-zinc-950 p-2">
										<p className="text-[10px] uppercase tracking-wider text-zinc-500">
											Work
										</p>
										<p className="font-mono text-zinc-200">
											{region.workMs} ms
										</p>
									</div>
								</div>

								<p className="mt-3 text-xs text-zinc-500">
									{region.hydrated && region.interactiveAtMs !== null
										? `${region.interactive ? "Interactive" : "Hydration work done"} at ${region.interactiveAtMs} ms`
										: "No JavaScript shipped to this region"}
								</p>
							</div>
						);
					})}
				</div>

				<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3">
					<p className="text-xs font-semibold text-zinc-200">What to notice</p>
					<ul className="mt-1 space-y-1 text-xs text-zinc-400">
						<li>
							Full hydration spends 8 KB and 6 ms hydrating the static article,
							even though the article has no behavior.
						</li>
						<li>
							Islands skip the article and drop the total from 48 KB / 30 ms to
							40 KB / 24 ms.
						</li>
						<li>
							Islands reduce work. They do not remove the JavaScript that the
							search box and comments widget still need.
						</li>
						<li>
							The article has no behavior in either mode. Full hydration still
							hydrates it; islands leaves it as static HTML. A region only
							becomes interactive when its own JavaScript runs.
						</li>
					</ul>
				</div>
			</div>
		</DemoSection>
	);
}
