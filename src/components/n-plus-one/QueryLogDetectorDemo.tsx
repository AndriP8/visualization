import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import {
	FIXED_LOG,
	N_PLUS_ONE_LOG,
	normalizeQueryShape,
	summarizeQueryLog,
} from "./queryModel";

type LogScenario = "n-plus-one" | "fixed";

const SCENARIOS: { id: LogScenario; label: string }[] = [
	{ id: "n-plus-one", label: "Blog feed with N+1" },
	{ id: "fixed", label: "Fixed blog feed" },
];

export function QueryLogDetectorDemo() {
	const [scenario, setScenario] = useState<LogScenario>("n-plus-one");
	const log = scenario === "n-plus-one" ? N_PLUS_ONE_LOG : FIXED_LOG;
	const summary = summarizeQueryLog(log);
	const topGroup = summary.repeatedGroups[0];
	const repeatedIds = new Set(
		summary.repeatedGroups.flatMap((group) =>
			group.entries.map((entry) => entry.id),
		),
	);
	const shapeCounts = new Map(
		summary.groups.map((group) => [group.shape, group.count]),
	);

	return (
		<DemoSection
			title="Demo 5: Find N+1 in the query log"
			description="The SQL text changes only by an id. Normalize the literals, group by shape, and a repeated lookup pattern becomes visible."
		>
			<div className="space-y-5">
				<fieldset className="flex flex-wrap gap-2">
					<legend className="sr-only">Choose a query log</legend>
					{SCENARIOS.map((option) => (
						<button
							key={option.id}
							type="button"
							aria-pressed={scenario === option.id}
							onClick={() => setScenario(option.id)}
							className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
								scenario === option.id
									? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
									: "border-zinc-800 bg-zinc-950/50 text-zinc-400 hover:border-zinc-700"
							}`}
						>
							{option.label}
						</button>
					))}
				</fieldset>

				<div
					className={`rounded-xl border p-4 ${
						summary.nPlusOne
							? "border-amber-500/30 bg-amber-500/5"
							: "border-emerald-500/25 bg-emerald-500/5"
					}`}
				>
					<div className="flex flex-wrap items-center gap-2">
						<p
							className={`text-sm font-semibold ${
								summary.nPlusOne ? "text-amber-300" : "text-emerald-300"
							}`}
						>
							{summary.nPlusOne ? "N+1 candidate found" : "No N+1 candidate"}
						</p>
						<span className="rounded-full border border-zinc-700 px-2 py-0.5 text-[10px] text-zinc-400">
							{summary.duplicateCount} duplicate{" "}
							{summary.duplicateCount === 1 ? "query" : "queries"}
						</span>
						<span className="rounded-full border border-zinc-700 px-2 py-0.5 text-[10px] text-zinc-400">
							{log.length} queries · {summary.groups.length} shapes
						</span>
					</div>

					{topGroup ? (
						<p className="mt-2 text-xs leading-relaxed text-zinc-400">
							<code className="break-all text-amber-200">{topGroup.shape}</code>{" "}
							appears {topGroup.count} times. That is {topGroup.count - 1}{" "}
							{topGroup.count - 1 === 1 ? "duplicate" : "duplicates"} after the
							first.
						</p>
					) : (
						<p className="mt-2 text-xs leading-relaxed text-zinc-400">
							Every query shape appears once. This log looks like a fixed number
							of set-based queries instead of one lookup per row.
						</p>
					)}
				</div>

				<div className="max-h-96 divide-y divide-zinc-800/60 overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-950/40">
					{log.map((entry, index) => {
						const shape = normalizeQueryShape(entry.sql);
						const count = shapeCounts.get(shape) ?? 1;
						const repeated = repeatedIds.has(entry.id);

						return (
							<div
								key={entry.id}
								className={`px-4 py-2.5 ${
									repeated
										? "border-l-2 border-amber-500/50 bg-amber-500/5"
										: "border-l-2 border-transparent"
								}`}
							>
								<div className="flex flex-wrap items-center gap-2">
									<span className="font-mono text-[11px] text-zinc-600">
										{String(index + 1).padStart(2, "0")}
									</span>
									<span
										className={`text-[10px] uppercase tracking-wider ${
											repeated ? "text-amber-300" : "text-zinc-500"
										}`}
									>
										{repeated ? "repeated shape" : "unique shape"}
									</span>
									{repeated && (
										<span className="rounded-full border border-amber-500/30 px-1.5 py-0.5 font-mono text-[10px] text-amber-300">
											×{count}
										</span>
									)}
									<span className="ml-auto font-mono text-[10px] text-zinc-500">
										{entry.durationMs.toFixed(1)} ms
									</span>
								</div>
								{/* Live log rows, not static code blocks: Shiki per row would be one highlighter per query. */}
								<code className="mt-1 block break-all font-mono text-[11px] leading-relaxed text-teal-300/80">
									{entry.sql}
								</code>
								<p className="mt-0.5 break-all font-mono text-[10px] text-zinc-500">
									shape: {shape}
								</p>
							</div>
						);
					})}
				</div>

				<div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs leading-relaxed text-zinc-400">
					<strong className="text-emerald-300">What to notice:</strong> The 10
					author lookups differ only by the id literal. After normalization they
					collapse to one shape repeated 10 times. A sampler that shows the
					first few lines can miss it. Treat a repeated equality lookup as a
					candidate, then confirm it by finding the loop that calls it per row.
				</div>
			</div>
		</DemoSection>
	);
}
