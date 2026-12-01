import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { authorRequests, scheduleLoads } from "./queryModel";

const WINDOWS = [2, 6, 12] as const;

export function DataLoaderDemo() {
	const [windowMs, setWindowMs] = useState(12);
	const [cache, setCache] = useState(true);
	const requests = authorRequests(1);
	const plan = scheduleLoads({ requests, windowMs, cache });
	const perRowQueries = requests.length;

	return (
		<DemoSection
			title="Demo 3: DataLoader batching and a custom delay"
			description="Ten author lookups arrive 1 ms apart. Compare one query per row with collecting keys, batching them after a custom delay, and caching repeats. Default DataLoader batches within one tick; this demo simulates an added scheduler delay."
		>
			<div className="space-y-5">
				<div className="grid gap-3 sm:grid-cols-2">
					<div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
						<p className="text-[11px] uppercase tracking-wider text-zinc-500">
							Per-row lookup
						</p>
						<p className="mt-1 text-2xl font-bold text-rose-300">
							{perRowQueries} queries
						</p>
						<p className="mt-1 text-xs leading-relaxed text-zinc-400">
							Every post calls the author lookup directly. Nothing is shared,
							even when two posts have the same author.
						</p>
					</div>

					<div className="rounded-xl border border-teal-500/25 bg-teal-500/5 p-4">
						<p className="text-[11px] uppercase tracking-wider text-zinc-500">
							DataLoader
						</p>
						<p className="mt-1 text-2xl font-bold text-teal-300">
							{plan.queryCount} {plan.queryCount === 1 ? "query" : "queries"}
						</p>
						<p className="mt-1 text-xs leading-relaxed text-zinc-400">
							{plan.batches.length}{" "}
							{plan.batches.length === 1 ? "batch" : "batches"} ·{" "}
							{plan.cacheHits} cache {plan.cacheHits === 1 ? "hit" : "hits"} ·{" "}
							{plan.coalescedKeys} coalesced · {plan.uniqueAuthorCount} unique
							authors
						</p>
					</div>
				</div>

				<div className="flex flex-wrap items-end gap-x-6 gap-y-3">
					<fieldset>
						<legend className="mb-1.5 text-[11px] uppercase tracking-wider text-zinc-500">
							Custom delay
						</legend>
						<div className="flex gap-2">
							{WINDOWS.map((value) => (
								<button
									key={value}
									type="button"
									aria-pressed={windowMs === value}
									onClick={() => setWindowMs(value)}
									className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
										windowMs === value
											? "border-teal-500/40 bg-teal-500/10 text-teal-300"
											: "border-zinc-800 bg-zinc-950/50 text-zinc-400 hover:border-zinc-700"
									}`}
								>
									{value} ms
								</button>
							))}
						</div>
					</fieldset>

					<button
						type="button"
						aria-pressed={cache}
						onClick={() => setCache((value) => !value)}
						className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
							cache
								? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
								: "border-zinc-800 bg-zinc-950/50 text-zinc-400 hover:border-zinc-700"
						}`}
					>
						Per-request cache: {cache ? "On" : "Off"}
					</button>
				</div>

				<p className="text-xs text-zinc-400">
					Default DataLoader batches loads issued in the same tick, with no
					timer. This demo simulates a custom scheduler that waits {windowMs} ms
					before dispatch. Ten lookups arrive 1 ms apart, so they span 9 ms.
				</p>

				<div className="grid gap-2 sm:grid-cols-2">
					{plan.batches.map((batch, index) => (
						<div
							key={`${batch.startMs}-${index}`}
							className={`rounded-lg border p-3 ${
								batch.query
									? "border-teal-500/20 bg-teal-500/5"
									: "border-zinc-800 bg-zinc-950/40"
							}`}
						>
							<div className="flex flex-wrap items-center justify-between gap-2">
								<span className="text-xs font-semibold text-zinc-200">
									Batch {index + 1}
								</span>
								<span className="font-mono text-[10px] text-zinc-500">
									{batch.startMs}–{batch.endMs} ms
								</span>
							</div>
							<div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-zinc-400">
								<span>{batch.requests.length} requests</span>
								<span>{batch.newAuthorIds.length} new keys</span>
								<span>{batch.cacheHits} cache hits</span>
								<span>{batch.coalescedKeys} coalesced</span>
								<span
									className={batch.query ? "text-teal-300" : "text-zinc-500"}
								>
									{batch.query ? "1 query" : "0 queries"}
								</span>
							</div>
							<p className="mt-2 break-all font-mono text-[10px] text-zinc-500">
								{batch.newAuthorIds.length > 0
									? `SELECT * FROM authors WHERE id IN (${batch.newAuthorIds.join(", ")});`
									: "no keys to fetch — batch fully served from cache"}
							</p>
						</div>
					))}
				</div>

				<div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs leading-relaxed text-zinc-400">
					<strong className="text-emerald-300">What to notice:</strong> The
					delay trades latency for fewer queries. The request cache coalesces
					duplicate keys; without it, duplicates go to the batch function. A
					batch made only of cached keys sends no query at all.
				</div>
			</div>
		</DemoSection>
	);
}
