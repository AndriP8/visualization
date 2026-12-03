import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { GRAPH_MODULES, traceModuleGraph } from "./bundleModel";

interface TreeRow {
	id: string;
	depth: number;
	via: string;
}

const TREE_ROWS: readonly TreeRow[] = [
	{
		id: "entry",
		depth: 0,
		via: "entry point: the first module the page loads",
	},
	{ id: "routes", depth: 1, via: 'import { renderDashboard } from "./routes"' },
	{ id: "chart", depth: 2, via: "renderDashboard imports Chart" },
	{ id: "format", depth: 3, via: "chart imports formatDate" },
	{ id: "ui", depth: 2, via: "routes imports Button at module level" },
	{ id: "editor", depth: 2, via: "only renderAdmin imports Editor" },
	{ id: "utils", depth: 1, via: 'import { formatDate } from "./utils"' },
	{ id: "csv", depth: 2, via: "only parseCsv imports csv" },
	{ id: "theme", depth: 1, via: 'import "./theme" runs on import' },
];

export function ModuleGraphDemo() {
	const [treeShaking, setTreeShaking] = useState(false);
	const result = traceModuleGraph({ treeShaking });
	const byId = new Map(GRAPH_MODULES.map((module) => [module.id, module]));

	return (
		<DemoSection
			title="Demo 1: The module graph"
			description="The bundler starts at the entry point and follows every import. Tree shaking removes an unused export, then any module that only that export reached."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap items-center gap-3">
					<button
						type="button"
						onClick={() => setTreeShaking((current) => !current)}
						aria-pressed={treeShaking}
						className="rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-4 py-2 text-sm font-semibold text-indigo-200 transition-colors hover:border-indigo-400"
					>
						{treeShaking ? "Turn tree shaking off" : "Turn tree shaking on"}
					</button>
					<span aria-live="polite" className="text-sm text-zinc-400">
						Tree shaking is {treeShaking ? "on" : "off"}
					</span>
				</div>

				<div className="grid gap-3 sm:grid-cols-3">
					<div className="rounded-lg border border-zinc-700 bg-zinc-900 p-3">
						<p className="text-xl font-bold text-zinc-50">
							{result.included.length} of {GRAPH_MODULES.length}
						</p>
						<p className="text-xs text-zinc-400">modules in the bundle</p>
					</div>
					<div className="rounded-lg border border-zinc-700 bg-zinc-900 p-3">
						<p className="text-xl font-bold text-indigo-300">
							{result.includedKb} KB
						</p>
						<p className="text-xs text-zinc-400">module bytes included</p>
					</div>
					<div className="rounded-lg border border-zinc-700 bg-zinc-900 p-3">
						<p className="text-xl font-bold text-amber-300">
							{result.removedKb} KB
						</p>
						<p className="text-xs text-zinc-400">module bytes removed</p>
					</div>
				</div>

				<ul className="space-y-2">
					{TREE_ROWS.map((row) => {
						const module = byId.get(row.id);
						if (!module) return null;

						const included = result.included.includes(row.id);
						const cut = result.cutEdges.find((edge) => edge.to === row.id);
						const duplicate = result.duplicates.find(
							(item) => item.id === row.id,
						);

						return (
							<li key={row.id} style={{ marginLeft: row.depth * 16 }}>
								<div
									className={`rounded-lg border p-3 ${
										included
											? "border-zinc-700 bg-zinc-900"
											: "border-amber-500/30 bg-amber-500/5"
									}`}
								>
									<div className="flex flex-wrap items-center gap-2">
										<span
											className={`font-mono text-sm ${
												included
													? "text-zinc-100"
													: "text-zinc-500 line-through"
											}`}
										>
											{module.label}
										</span>
										<span className="text-xs text-zinc-500">
											{module.sizeKb} KB
										</span>
										{!included && (
											<span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-300">
												Removed
											</span>
										)}
										{module.sideEffects && (
											<span className="rounded-full border border-violet-500/40 bg-violet-500/10 px-2 py-0.5 text-xs font-medium text-violet-300">
												Side effect
											</span>
										)}
										{duplicate && (
											<span className="rounded-full border border-cyan-500/40 bg-cyan-500/10 px-2 py-0.5 text-xs font-medium text-cyan-300">
												{duplicate.importers} importers, 1 copy
											</span>
										)}
									</div>
									<p className="mt-1 text-xs text-zinc-400">{row.via}</p>
									{cut && !included && (
										<p className="mt-1 text-xs text-amber-300">
											Cut because {cut.from}.{cut.exportName} is never imported.
										</p>
									)}
								</div>
							</li>
						);
					})}
				</ul>

				{result.duplicates.length > 0 && (
					<div className="rounded-lg border border-cyan-500/30 bg-cyan-500/5 p-3 text-xs text-cyan-200">
						{result.duplicates
							.map(
								(duplicate) =>
									`${byId.get(duplicate.id)?.label} is imported by two modules but ships once (${duplicate.sizeKb} KB, not ${duplicate.sizeKb * 2} KB).`,
							)
							.join(" ")}
					</div>
				)}

				<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3">
					<p className="text-xs font-semibold text-zinc-200">What to notice</p>
					<ul className="mt-1 space-y-1 text-xs text-zinc-400">
						<li>
							editor.tsx is 80 KB, but the entry only uses renderDashboard.
							Removing the unused renderAdmin export also removes the editor
							module.
						</li>
						<li>
							A side-effect import such as theme.ts still runs, so the bundler
							keeps it even when tree shaking is on.
						</li>
						<li>
							{treeShaking
								? "Tree shaking removes 92 KB of module code here."
								: "Turning tree shaking on removes 92 KB of module code."}
						</li>
					</ul>
				</div>
			</div>
		</DemoSection>
	);
}
