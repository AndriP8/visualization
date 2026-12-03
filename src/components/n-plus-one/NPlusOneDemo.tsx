import { motion } from "motion/react";
import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import {
	type FlatLoadMode,
	flatLoadPlan,
	getAuthor,
	POSTS,
	QUERY_LATENCY_MS,
} from "./queryModel";

const MODES: { id: FlatLoadMode; label: string }[] = [
	{ id: "lazy", label: "Lazy loading" },
	{ id: "eager", label: "Eager loading" },
];

export function NPlusOneDemo() {
	const [mode, setMode] = useState<FlatLoadMode>("lazy");
	const [hasRun, setHasRun] = useState(false);
	const plan = flatLoadPlan(mode);
	const uniqueAuthors = new Set(POSTS.map((post) => post.authorId)).size;

	return (
		<DemoSection
			title="Demo 1: The flat N+1"
			description="Load 10 posts, then resolve each author. Toggle eager loading to replace 10 lookups with one batched query."
		>
			<div className="space-y-5">
				<div className="flex flex-wrap items-center gap-3">
					<fieldset className="flex flex-wrap gap-2">
						<legend className="sr-only">Loading strategy</legend>
						{MODES.map((item) => (
							<button
								key={item.id}
								type="button"
								aria-pressed={mode === item.id}
								onClick={() => setMode(item.id)}
								className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
									mode === item.id
										? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
										: "border-zinc-800 bg-zinc-950/50 text-zinc-400 hover:border-zinc-700"
								}`}
							>
								{item.label}
							</button>
						))}
					</fieldset>
					<button
						type="button"
						onClick={() => setHasRun(true)}
						className="rounded-lg border border-teal-500/30 bg-teal-600/20 px-4 py-2 text-xs font-medium text-teal-300 transition-colors hover:bg-teal-600/30"
					>
						Run query plan
					</button>
				</div>

				{hasRun && (
					<div className="grid grid-cols-2 gap-3">
						<div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
							<p className="text-[11px] uppercase tracking-wider text-zinc-500">
								Queries
							</p>
							<p className="mt-1 text-2xl font-bold text-zinc-50">
								<span>{plan.queryCount} queries</span>
							</p>
						</div>
						<div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
							<p className="text-[11px] uppercase tracking-wider text-zinc-500">
								Modeled latency
							</p>
							<p className="mt-1 text-2xl font-bold text-zinc-50">
								{plan.latencyMs.toFixed(1)} ms
							</p>
							<p className="text-[11px] text-zinc-500">
								at {QUERY_LATENCY_MS} ms per round trip
							</p>
						</div>
					</div>
				)}

				<div className="grid gap-4 lg:grid-cols-2">
					<div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950/40">
						<div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 px-4 py-3">
							<span className="text-sm font-semibold text-zinc-200">Posts</span>
							<span className="text-[11px] text-zinc-500">
								{POSTS.length} rows · {uniqueAuthors} unique authors
							</span>
						</div>
						<div className="max-h-72 divide-y divide-zinc-800/60 overflow-y-auto">
							{POSTS.map((post) => (
								<div
									key={post.id}
									className="flex items-start gap-3 px-4 py-2.5"
								>
									<span className="w-6 shrink-0 pt-0.5 font-mono text-[11px] text-zinc-600">
										#{post.id}
									</span>
									<div className="min-w-0">
										<p className="truncate text-xs text-zinc-300">
											{post.title}
										</p>
										<p className="mt-0.5 text-[11px] text-zinc-500">
											{hasRun
												? `author: ${getAuthor(post.authorId).name}`
												: "author: not loaded"}
										</p>
									</div>
								</div>
							))}
						</div>
					</div>

					<div className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950/40">
						<div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800 px-4 py-3">
							<span className="text-sm font-semibold text-zinc-200">
								Query log
							</span>
							<span className="text-[11px] text-zinc-500">
								{hasRun ? `${plan.queryCount} round trips` : "not run yet"}
							</span>
						</div>

						{hasRun ? (
							<div className="max-h-72 divide-y divide-zinc-800/60 overflow-y-auto">
								{plan.queries.map((query, index) => (
									<motion.div
										key={query.id}
										initial={{ opacity: 0, x: -6 }}
										animate={{ opacity: 1, x: 0 }}
										transition={{ delay: Math.min(index * 0.03, 0.25) }}
										className={`px-4 py-2.5 ${
											query.kind === "author" && mode === "lazy"
												? "bg-amber-500/5"
												: ""
										}`}
									>
										<div className="flex flex-wrap items-center gap-2">
											<span className="font-mono text-[11px] text-zinc-600">
												{String(index + 1).padStart(2, "0")}
											</span>
											<span className="text-[11px] text-zinc-300">
												{query.label}
											</span>
											<span className="ml-auto font-mono text-[10px] text-zinc-500">
												{query.durationMs.toFixed(1)} ms
											</span>
										</div>
										{/* Live log rows, not static code blocks: Shiki per row would be one highlighter per query. */}
										<code className="mt-1 block break-all font-mono text-[11px] leading-relaxed text-teal-300/80">
											{query.sql}
										</code>
									</motion.div>
								))}
							</div>
						) : (
							<p className="px-4 py-8 text-center text-xs text-zinc-500">
								Run the plan to see every query the page sends.
							</p>
						)}
					</div>
				</div>

				<div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs leading-relaxed text-zinc-400">
					<strong className="text-emerald-300">What to notice:</strong> Lazy
					loading runs 10 author lookups even though only 5 authors are unique.
					Eager loading replaces those 10 lookups with one{" "}
					<code className="text-emerald-200">IN</code> query, so the page pays 2
					round trips instead of 11. Each query may be fast; the count is the
					problem.
				</div>
			</div>
		</DemoSection>
	);
}
