import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import {
	type NestedBatch,
	nestedLoadPlan,
	QUERY_LATENCY_MS,
} from "./queryModel";

const POST_COUNTS = [5, 10, 25] as const;
const AVATAR_COUNTS = [1, 3, 5] as const;
const BATCH_OPTIONS: { id: NestedBatch; label: string }[] = [
	{ id: "none", label: "No batching" },
	{ id: "authors", label: "Batch authors" },
	{ id: "all", label: "Batch both levels" },
];

interface QueryStageProps {
	step: string;
	title: string;
	count: number;
	detail: string;
}

function QueryStage({ step, title, count, detail }: QueryStageProps) {
	const fixed = count === 1;
	return (
		<div
			className={`rounded-xl border p-4 ${
				fixed
					? "border-emerald-500/25 bg-emerald-500/5"
					: "border-amber-500/25 bg-amber-500/5"
			}`}
		>
			<p className="text-[11px] uppercase tracking-wider text-zinc-500">
				{step}
			</p>
			<p className="mt-1 text-sm font-semibold text-zinc-200">{title}</p>
			<p
				className={`mt-3 text-2xl font-bold ${
					fixed ? "text-emerald-300" : "text-amber-300"
				}`}
			>
				{count} {count === 1 ? "query" : "queries"}
			</p>
			<p className="mt-1 text-[11px] leading-relaxed text-zinc-500">{detail}</p>
		</div>
	);
}

export function NestedNPlusOneDemo() {
	const [postCount, setPostCount] = useState(10);
	const [avatarsPerAuthor, setAvatarsPerAuthor] = useState(3);
	const [batch, setBatch] = useState<NestedBatch>("none");
	const plan = nestedLoadPlan({ postCount, avatarsPerAuthor, batch });
	const total = plan.totalQueries;

	return (
		<DemoSection
			title="Demo 2: Nested N+1"
			description="Posts need authors, and each avatar row needs its own lookup. Watch the query count grow as 1 + N + N×M, then batch one level at a time. This model assumes one author per post and does not dedupe repeated authors."
		>
			<div className="space-y-5">
				<div className="flex flex-wrap gap-x-6 gap-y-3">
					<fieldset>
						<legend className="mb-1.5 text-[11px] uppercase tracking-wider text-zinc-500">
							Posts
						</legend>
						<div className="flex gap-2">
							{POST_COUNTS.map((count) => (
								<button
									key={count}
									type="button"
									aria-pressed={postCount === count}
									onClick={() => setPostCount(count)}
									className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
										postCount === count
											? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
											: "border-zinc-800 bg-zinc-950/50 text-zinc-400 hover:border-zinc-700"
									}`}
								>
									{count}
								</button>
							))}
						</div>
					</fieldset>

					<fieldset>
						<legend className="mb-1.5 text-[11px] uppercase tracking-wider text-zinc-500">
							Avatar lookups per post's author
						</legend>
						<div className="flex gap-2">
							{AVATAR_COUNTS.map((count) => (
								<button
									key={count}
									type="button"
									aria-pressed={avatarsPerAuthor === count}
									onClick={() => setAvatarsPerAuthor(count)}
									className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
										avatarsPerAuthor === count
											? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
											: "border-zinc-800 bg-zinc-950/50 text-zinc-400 hover:border-zinc-700"
									}`}
								>
									{count}
								</button>
							))}
						</div>
					</fieldset>
				</div>

				<fieldset>
					<legend className="mb-2 text-[11px] uppercase tracking-wider text-zinc-500">
						Batching
					</legend>
					<div className="flex flex-wrap gap-2">
						{BATCH_OPTIONS.map((option) => (
							<button
								key={option.id}
								type="button"
								aria-pressed={batch === option.id}
								onClick={() => setBatch(option.id)}
								className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
									batch === option.id
										? "border-teal-500/40 bg-teal-500/10 text-teal-300"
										: "border-zinc-800 bg-zinc-950/50 text-zinc-400 hover:border-zinc-700"
								}`}
							>
								{option.label}
							</button>
						))}
					</div>
				</fieldset>

				<div className="grid gap-3 md:grid-cols-3">
					<QueryStage
						step="1 · List"
						title="Posts"
						count={plan.postQueries}
						detail="One list query returns every post row."
					/>
					<QueryStage
						step="2 · Relationship"
						title="Authors"
						count={plan.authorQueries}
						detail={
							batch === "none"
								? "One author lookup per post."
								: "One batch collects every author id."
						}
					/>
					<QueryStage
						step="3 · Relationship of a relationship"
						title="Avatar lookups"
						count={plan.avatarQueries}
						detail={
							batch === "all"
								? "One batch collects every author's avatar lookups."
								: "One lookup per avatar row; batching authors does not reduce this level."
						}
					/>
				</div>

				<div className="rounded-xl border border-zinc-700 bg-zinc-950/60 p-5">
					<div className="flex flex-wrap items-end justify-between gap-3">
						<div>
							<p className="text-[11px] uppercase tracking-wider text-zinc-500">
								Total
							</p>
							<p className="mt-1 text-3xl font-bold text-zinc-50">
								{total} {total === 1 ? "query" : "queries"}
							</p>
							<p className="mt-1 text-[11px] text-zinc-500">
								{plan.latencyMs.toFixed(1)} ms at {QUERY_LATENCY_MS} ms per
								round trip
							</p>
						</div>
						<p className="font-mono text-[11px] text-zinc-400">
							1 list + {plan.authorQueries} author{" "}
							{plan.authorQueries === 1 ? "query" : "queries"} +{" "}
							{plan.avatarQueries} avatar{" "}
							{plan.avatarQueries === 1 ? "query" : "queries"} = {total}
						</p>
					</div>

					<div className="mt-4 flex h-3 overflow-hidden rounded-full bg-zinc-800">
						<div
							className="bg-emerald-500"
							style={{ width: `${(plan.postQueries / total) * 100}%` }}
						/>
						<div
							className="bg-amber-500"
							style={{ width: `${(plan.authorQueries / total) * 100}%` }}
						/>
						<div
							className="bg-rose-500"
							style={{ width: `${(plan.avatarQueries / total) * 100}%` }}
						/>
					</div>
					<div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[10px] text-zinc-500">
						<span>
							<span className="mr-1 inline-block h-2 w-2 rounded-full bg-emerald-500" />
							posts
						</span>
						<span>
							<span className="mr-1 inline-block h-2 w-2 rounded-full bg-amber-500" />
							authors
						</span>
						<span>
							<span className="mr-1 inline-block h-2 w-2 rounded-full bg-rose-500" />
							avatars
						</span>
					</div>
				</div>

				<div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs leading-relaxed text-zinc-400">
					<strong className="text-emerald-300">What to notice:</strong> Each
					level adds another multiplier. Batching authors removes the N author
					lookups but leaves N×M avatar lookups. Batching both levels gives a
					fixed three queries. Without batching, adding a fourth relationship
					multiplies the count again.
				</div>
			</div>
		</DemoSection>
	);
}
