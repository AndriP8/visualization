import { motion } from "motion/react";
import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import {
	evaluateWindow,
	type WindowAlgorithm,
	type WindowRequest,
	type WindowResult,
} from "./limiter";

const LIMIT = 5;
const WINDOW_SIZE = 10;
const TIMELINE_MAX = 20;

const REQUESTS: WindowRequest[] = [
	...[9.2, 9.4, 9.6, 9.8, 9.9].map((time, index) => ({
		id: index + 1,
		time,
	})),
	...[10.2, 10.4, 10.6, 10.8, 10.9].map((time, index) => ({
		id: index + 6,
		time,
	})),
];

export function WindowComparisonDemo() {
	const [algorithm, setAlgorithm] = useState<WindowAlgorithm>("fixed");

	const evaluation = evaluateWindow({
		algorithm,
		requests: REQUESTS,
		limit: LIMIT,
		windowSize: WINDOW_SIZE,
	});

	const firstBurst = evaluation.results.filter(
		(result) => result.time < WINDOW_SIZE,
	);
	const secondBurst = evaluation.results.filter(
		(result) => result.time >= WINDOW_SIZE,
	);
	const lastTime = REQUESTS[REQUESTS.length - 1].time;
	const lookbackStart = lastTime - WINDOW_SIZE;

	return (
		<DemoSection
			title="Demo 3: Fixed vs sliding window at the boundary"
			description="The same two bursts of five requests sit on opposite sides of a 10-second boundary. A fixed window resets its counter at 10s; a sliding window looks back from each request."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap items-center gap-2">
					<button
						type="button"
						aria-pressed={algorithm === "fixed"}
						onClick={() => setAlgorithm("fixed")}
						className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
							algorithm === "fixed"
								? "border-blue-500/40 bg-blue-500/15 text-blue-200"
								: "border-zinc-800 text-zinc-400 hover:border-zinc-700"
						}`}
					>
						Fixed window
					</button>
					<button
						type="button"
						aria-pressed={algorithm === "sliding"}
						onClick={() => setAlgorithm("sliding")}
						className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
							algorithm === "sliding"
								? "border-sky-500/40 bg-sky-500/15 text-sky-200"
								: "border-zinc-800 text-zinc-400 hover:border-zinc-700"
						}`}
					>
						Sliding window
					</button>
					<span className="text-xs text-zinc-500">
						Limit: {LIMIT} requests per {WINDOW_SIZE}s
					</span>
				</div>

				<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
					<Stat
						label="Accepted"
						value={evaluation.accepted}
						testId="window-accepted"
					/>
					<Stat
						label="Rejected"
						value={evaluation.rejected}
						testId="window-rejected"
					/>
					<Stat label="Limit" value={`${LIMIT} / ${WINDOW_SIZE}s`} />
					<Stat
						label="State per client"
						value={
							algorithm === "fixed"
								? "1 counter"
								: `${evaluation.stateCost} timestamps`
						}
					/>
				</div>

				<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-5">
					<div className="mb-2 flex items-center justify-between text-[11px] text-zinc-500">
						<span>0s</span>
						<span className="text-blue-300">10s boundary</span>
						<span>20s</span>
					</div>
					<div className="relative h-2 rounded-full bg-zinc-800">
						{algorithm === "fixed" ? (
							<div className="absolute inset-y-0 left-0 w-1/2 rounded-full bg-blue-500/40" />
						) : (
							<div
								className="absolute inset-y-0 rounded-full bg-amber-500/30"
								style={{
									left: `${(lookbackStart / TIMELINE_MAX) * 100}%`,
									width: `${(WINDOW_SIZE / TIMELINE_MAX) * 100}%`,
								}}
							/>
						)}
						<div className="absolute left-1/2 top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-blue-300 bg-zinc-950" />
					</div>
					<p className="mt-2 text-[11px] text-zinc-500">
						{algorithm === "fixed"
							? "Blue: fixed window 1 (0–10s)."
							: `Amber: lookback at ${lastTime.toFixed(1)}s (${lookbackStart.toFixed(1)}–${lastTime.toFixed(1)}s).`}
					</p>

					<div className="mt-5 grid gap-4 sm:grid-cols-2">
						<BurstCard
							title="First burst"
							subtitle={
								algorithm === "fixed"
									? "Window 1 · 0–10s"
									: "Still inside the lookback"
							}
							results={firstBurst}
						/>
						<BurstCard
							title="Second burst"
							subtitle={
								algorithm === "fixed"
									? "Window 2 · 10–20s"
									: "Arrives 0.2–0.9s after the boundary"
							}
							results={secondBurst}
						/>
					</div>

					<motion.div
						key={algorithm}
						initial={{ opacity: 0, y: 4 }}
						animate={{ opacity: 1, y: 0 }}
						className={`mt-4 rounded-lg border px-4 py-3 text-sm ${
							algorithm === "fixed"
								? "border-blue-500/30 bg-blue-500/10 text-blue-100"
								: "border-amber-500/30 bg-amber-500/10 text-amber-100"
						}`}
					>
						{algorithm === "fixed" ? (
							<>
								<span className="font-semibold">Fixed window: </span>
								Both bursts land in different clock windows, so both counters
								start at zero. Ten requests pass in about 1.7 seconds even
								though the limit is five per ten seconds.
							</>
						) : (
							<>
								<span className="font-semibold">Sliding window: </span>
								At the last request ({lastTime.toFixed(1)}s), the window looks
								back to {lookbackStart.toFixed(1)}s. The first burst is still
								inside that range, so only five requests pass in total.
							</>
						)}
					</motion.div>

					<div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-zinc-400">
						<span className="text-emerald-300">✓ accepted</span>
						<span className="text-rose-300">✗ rejected</span>
						<span>
							{algorithm === "fixed"
								? "State: one counter per client for the current window."
								: "State: up to five accepted timestamps per client, pruned on every request."}
						</span>
					</div>
				</div>

				<ShikiCode
					language="javascript"
					showLineNumbers={false}
					className="text-xs"
					code={`// Fixed window: one counter per clock window.
// Prune old window keys with a TTL so the map does not grow forever.
const window = Math.floor(now / windowMs);
if ((counts.get(window) ?? 0) < limit) {
  counts.set(window, (counts.get(window) ?? 0) + 1);
  allow();
}

// Sliding window: remember accepted timestamps
while (log[0] <= now - windowMs) log.shift();
if (log.length < limit) {
  log.push(now);
  allow();
}`}
				/>

				<div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
					<div className="flex items-start gap-3">
						<div className="text-2xl">💡</div>
						<div>
							<h4 className="mb-1 font-semibold text-amber-300">
								What to notice
							</h4>
							<p className="text-sm text-zinc-300">
								A fixed window only counts requests inside its own clock window,
								so a burst at the end and another at the start can deliver twice
								the limit around the boundary. A sliding window log counts the
								last {WINDOW_SIZE} seconds from every request and closes that
								gap, but it stores more state. A common middle ground is a
								sliding counter: two fixed counters and an estimate, which is
								cheaper but still slightly loose at the edges.
							</p>
						</div>
					</div>
				</div>
			</div>
		</DemoSection>
	);
}

interface BurstCardProps {
	title: string;
	subtitle: string;
	results: WindowResult[];
}

function BurstCard({ title, subtitle, results }: BurstCardProps) {
	const accepted = results.filter((result) => result.accepted).length;

	return (
		<div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
			<div className="flex items-start justify-between gap-2">
				<div>
					<h4 className="text-sm font-semibold text-zinc-200">{title}</h4>
					<p className="text-xs text-zinc-500">{subtitle}</p>
				</div>
				<span
					className={`rounded-full px-2 py-0.5 text-xs ${
						accepted === results.length
							? "bg-emerald-500/15 text-emerald-300"
							: "bg-rose-500/15 text-rose-300"
					}`}
				>
					{accepted} / {results.length} accepted
				</span>
			</div>
			<div className="mt-3 flex flex-wrap gap-1.5">
				{results.map((result) => (
					<span
						key={result.id}
						title={`Request at ${result.time}s: ${result.accepted ? "accepted" : "rejected"}`}
						className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-xs ${
							result.accepted
								? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
								: "border-rose-500/30 bg-rose-500/10 text-rose-200"
						}`}
					>
						<span aria-hidden="true">{result.accepted ? "✓" : "✗"}</span>
						{result.time.toFixed(1)}s
						<span className="sr-only">
							{result.accepted ? "accepted" : "rejected"}
						</span>
					</span>
				))}
			</div>
		</div>
	);
}

interface StatProps {
	label: string;
	value: string | number;
	testId?: string;
}

function Stat({ label, value, testId }: StatProps) {
	return (
		<div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
			<div className="text-[11px] uppercase tracking-wider text-zinc-500">
				{label}
			</div>
			<div
				data-testid={testId}
				className="mt-1 font-mono text-lg font-semibold text-zinc-100"
			>
				{value}
			</div>
		</div>
	);
}
