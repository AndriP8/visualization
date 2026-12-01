import { useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import { compareJoinVsBatch, POSTS } from "./queryModel";

const COMMENT_COUNTS = [1, 3, 8] as const;

function formatBytes(bytes: number): string {
	return `${(bytes / 1000).toFixed(1)} KB`;
}

function Metric({ label, value }: { label: string; value: string }) {
	return (
		<div>
			<p className="text-[10px] uppercase tracking-wider text-zinc-500">
				{label}
			</p>
			<p className="mt-0.5 font-mono text-xs text-zinc-200">{value}</p>
		</div>
	);
}

export function JoinVsBatchDemo() {
	const [commentsPerPost, setCommentsPerPost] = useState(3);
	const metrics = compareJoinVsBatch({
		postCount: POSTS.length,
		commentsPerPost,
	});
	const firstPost = POSTS[0];
	const sampleCommentNumbers = Array.from(
		{ length: Math.min(commentsPerPost, 3) },
		(_, index) => index + 1,
	);
	const verdict = match(metrics.winner)
		.with("join", () => ({
			title: "Join wins at this size",
			body: `One round trip is cheap, and ${metrics.join.rows} joined rows stay small. The join is a good fit when one consumer needs one flat shape.`,
			className: "border-emerald-500/25 bg-emerald-500/5",
			titleClass: "text-emerald-300",
		}))
		.with("batch", () => ({
			title: "Batching wins at this size",
			body: `The join copies each post title ${commentsPerPost} times, producing ${metrics.commentCount} wide rows. Two narrower result sets transfer fewer bytes and can be cached by key.`,
			className: "border-teal-500/25 bg-teal-500/5",
			titleClass: "text-teal-300",
		}))
		.exhaustive();

	return (
		<DemoSection
			title="Demo 4: One join vs two batched queries"
			description="A join returns one wide result set. Two batched queries keep the result sets separate. Change the number of comments per post to see the trade-off move."
		>
			<div className="space-y-5">
				<fieldset>
					<legend className="mb-2 text-[11px] uppercase tracking-wider text-zinc-500">
						Comments per post
					</legend>
					<div className="flex flex-wrap gap-2">
						{COMMENT_COUNTS.map((count) => (
							<button
								key={count}
								type="button"
								aria-pressed={commentsPerPost === count}
								onClick={() => setCommentsPerPost(count)}
								className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
									commentsPerPost === count
										? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
										: "border-zinc-800 bg-zinc-950/50 text-zinc-400 hover:border-zinc-700"
								}`}
							>
								{count}
							</button>
						))}
					</div>
				</fieldset>

				<div className="grid gap-4 lg:grid-cols-2">
					<div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-4">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<h4 className="text-sm font-semibold text-zinc-100">
								Single join
							</h4>
							<span className="rounded-full border border-zinc-700 px-2 py-0.5 text-[10px] text-zinc-400">
								one shape · poor cache reuse
							</span>
						</div>
						<div className="mt-3 grid grid-cols-3 gap-2">
							<Metric label="Queries" value={`${metrics.join.queries}`} />
							<Metric label="Rows" value={`${metrics.join.rows}`} />
							<Metric label="Payload" value={formatBytes(metrics.join.bytes)} />
						</div>
						<div className="mt-3 rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
							<p className="text-[10px] uppercase tracking-wider text-zinc-500">
								Result shape
							</p>
							<div className="mt-2 space-y-1">
								{sampleCommentNumbers.map((commentNumber) => (
									<div
										key={`join-${commentNumber}`}
										className="grid grid-cols-[1fr_auto] gap-2 text-[11px]"
									>
										<span className="truncate text-zinc-300">
											{firstPost.title}
										</span>
										<span className="text-zinc-500">
											comment {commentNumber}
										</span>
									</div>
								))}
							</div>
							<p className="mt-2 text-[10px] leading-relaxed text-zinc-500">
								Showing {sampleCommentNumbers.length} of {metrics.join.rows}{" "}
								rows. The post title repeats on every joined row.
							</p>
						</div>
						<p className="mt-3 text-[11px] text-zinc-500">
							Modeled latency:{" "}
							<span className="font-mono text-zinc-300">
								{metrics.join.latencyMs.toFixed(1)} ms
							</span>
						</p>
					</div>

					<div className="rounded-xl border border-teal-500/20 bg-teal-500/5 p-4">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<h4 className="text-sm font-semibold text-zinc-100">
								Two batched queries
							</h4>
							<span className="rounded-full border border-teal-500/30 px-2 py-0.5 text-[10px] text-teal-300">
								cacheable by key
							</span>
						</div>
						<div className="mt-3 grid grid-cols-3 gap-2">
							<Metric label="Queries" value={`${metrics.batch.queries}`} />
							<Metric label="Rows" value={`${metrics.batch.rows}`} />
							<Metric
								label="Payload"
								value={formatBytes(metrics.batch.bytes)}
							/>
						</div>
						<div className="mt-3 grid gap-2 sm:grid-cols-2">
							<div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
								<p className="text-[10px] uppercase tracking-wider text-zinc-500">
									Posts
								</p>
								<div className="mt-2 space-y-1">
									{POSTS.slice(0, 3).map((post) => (
										<p
											key={post.id}
											className="truncate text-[11px] text-zinc-300"
										>
											{post.title}
										</p>
									))}
								</div>
							</div>
							<div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
								<p className="text-[10px] uppercase tracking-wider text-zinc-500">
									Comments
								</p>
								<div className="mt-2 space-y-1">
									{sampleCommentNumbers.map((commentNumber) => (
										<p
											key={`batch-${commentNumber}`}
											className="text-[11px] text-zinc-400"
										>
											comment {commentNumber} · post #{firstPost.id}
										</p>
									))}
								</div>
							</div>
						</div>
						<p className="mt-2 text-[10px] leading-relaxed text-zinc-500">
							Showing 3 posts and {sampleCommentNumbers.length} of{" "}
							{metrics.commentCount} comments from separate result sets.
						</p>
						<p className="mt-3 text-[11px] text-zinc-500">
							Modeled latency:{" "}
							<span className="font-mono text-zinc-300">
								{metrics.batch.latencyMs.toFixed(1)} ms
							</span>
						</p>
					</div>
				</div>

				<div className={`rounded-lg border p-4 ${verdict.className}`}>
					<p className={`text-sm font-semibold ${verdict.titleClass}`}>
						{verdict.title}
					</p>
					<p className="mt-1 text-xs leading-relaxed text-zinc-400">
						{verdict.body} The modeled winner is based on round trips plus
						payload size, not a real benchmark.
					</p>
				</div>

				<div className="grid gap-3 sm:grid-cols-2">
					<div className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-3 text-xs text-zinc-400">
						<strong className="text-zinc-200">Join when:</strong> the set is
						small, one consumer needs the combined shape, and the rows will not
						be reused.
					</div>
					<div className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-3 text-xs text-zinc-400">
						<strong className="text-zinc-200">Batch when:</strong> the set is
						large, parent columns would repeat, or separate result sets can be
						cached and reused.
					</div>
				</div>

				<div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4 text-xs leading-relaxed text-zinc-400">
					<strong className="text-emerald-300">What to notice:</strong> A
					one-to-many join multiplies rows. Batching keeps the post rows and
					comment rows in separate result sets, so each one can be cached by its
					own key.
				</div>
			</div>
		</DemoSection>
	);
}
