import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import type { BuildPhase } from "./bundleModel";
import { compareBuildModes } from "./bundleModel";

export function DevVsProdDemo() {
	const [phase, setPhase] = useState<BuildPhase>("load");
	const metrics = compareBuildModes(phase);

	return (
		<DemoSection
			title="Demo 5: Development vs production"
			description="A dev server optimizes for fast startup and hot reload. A production build optimizes for download size and caching. The same app, two different cost profiles."
		>
			<div className="space-y-6">
				<fieldset className="flex min-w-0 flex-wrap gap-2 border-0 p-0">
					<legend className="sr-only">Build phase</legend>
					<button
						type="button"
						onClick={() => setPhase("load")}
						aria-pressed={phase === "load"}
						className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-200 transition-colors hover:border-zinc-600 aria-pressed:border-indigo-500/50 aria-pressed:bg-indigo-500/15 aria-pressed:text-indigo-200"
					>
						First page load
					</button>
					<button
						type="button"
						onClick={() => setPhase("edit")}
						aria-pressed={phase === "edit"}
						className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-200 transition-colors hover:border-zinc-600 aria-pressed:border-indigo-500/50 aria-pressed:bg-indigo-500/15 aria-pressed:text-indigo-200"
					>
						Edit a module
					</button>
				</fieldset>

				<div className="grid gap-3 sm:grid-cols-2">
					<div className="rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-3">
						<p className="text-sm font-semibold text-emerald-300">
							Development server
						</p>
						<p className="mt-1 text-xs text-zinc-400">
							Fast startup and hot module replacement (HMR). Serves modules on
							demand, unminified, with inline source maps.
						</p>
					</div>
					<div className="rounded-lg border border-indigo-500/30 bg-indigo-500/5 p-3">
						<p className="text-sm font-semibold text-indigo-300">
							Production build
						</p>
						<p className="mt-1 text-xs text-zinc-400">
							Small cached downloads. Bundles, minifies, tree-shakes, and splits
							ahead of time.
						</p>
					</div>
				</div>

				<div className="space-y-2">
					{metrics.map((metric) => (
						<div
							key={metric.id}
							className="rounded-lg border border-zinc-700 bg-zinc-900 p-3"
						>
							<div className="flex flex-wrap items-center justify-between gap-2">
								<p className="text-sm font-medium text-zinc-100">
									{metric.label}
								</p>
								{metric.better && (
									<span className="text-xs text-zinc-500">
										Better here:{" "}
										{metric.better === "dev" ? "Development" : "Production"}
									</span>
								)}
							</div>
							<div className="mt-2 grid gap-2 sm:grid-cols-2">
								<div className="rounded-md border border-emerald-500/20 bg-emerald-500/5 px-3 py-2">
									<p className="text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
										Dev
									</p>
									<p className="mt-0.5 font-mono text-sm text-zinc-100">
										{metric.dev}
									</p>
								</div>
								<div className="rounded-md border border-indigo-500/20 bg-indigo-500/5 px-3 py-2">
									<p className="text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
										Prod
									</p>
									<p className="mt-0.5 font-mono text-sm text-zinc-100">
										{metric.prod}
									</p>
								</div>
							</div>
							<p className="mt-2 text-xs text-zinc-400">{metric.detail}</p>
						</div>
					))}
				</div>

				<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3 text-xs text-zinc-400">
					<p>
						<span className="font-semibold text-zinc-200">Source maps:</span> a
						source map is a file that maps bundled code back to the original
						modules for debugging. Development inlines it in each response;
						production writes separate files, which teams often keep private and
						upload to error tracking instead of serving publicly.
					</p>
				</div>

				<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3">
					<p className="text-xs font-semibold text-zinc-200">What to notice</p>
					<ul className="mt-1 space-y-1 text-xs text-zinc-400">
						<li>
							Dev serves 135 modules on the first load; production ships 4
							chunks. The request count differs, not the bytes: dev code is
							unminified and untree-shaken, which is why the transfer is 1.4 MB
							against 180 KB.
						</li>
						<li>
							Dev has no full build step, so an edit appears in 48 ms with hot
							module replacement. A production rebuild takes about 8.2 s.
						</li>
						<li>
							Production optimizes what users download and cache; development
							optimizes how fast the developer sees a change.
						</li>
					</ul>
				</div>
			</div>
		</DemoSection>
	);
}
