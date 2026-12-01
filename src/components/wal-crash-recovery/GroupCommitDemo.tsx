import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { Stat, Takeaway } from "./WalUi";
import { simulateGroupCommit } from "./wal";

const COMMITS = 64;
const ARRIVAL_INTERVAL_MS = 0.5;

function ComparisonBar({
	label,
	baseline,
	current,
	unit,
}: {
	label: string;
	baseline: number;
	current: number;
	unit: string;
}) {
	const max = Math.max(baseline, current, 1);
	return (
		<div>
			<div className="mb-1 flex flex-wrap items-baseline justify-between gap-2 text-[10px]">
				<span className="text-zinc-400">{label}</span>
				<span className="font-mono text-zinc-500">
					1 fsync per commit: {baseline.toFixed(1)}
					{unit} · batched: {current.toFixed(1)}
					{unit}
				</span>
			</div>
			<div className="space-y-1">
				<div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
					<div
						className="h-full rounded-full bg-zinc-600"
						style={{ width: `${(baseline / max) * 100}%` }}
					/>
				</div>
				<div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
					<div
						className="h-full rounded-full bg-emerald-400"
						style={{ width: `${(current / max) * 100}%` }}
					/>
				</div>
			</div>
		</div>
	);
}

export function GroupCommitDemo() {
	const [batchSize, setBatchSize] = useState(8);
	const [fsyncLatencyMs, setFsyncLatencyMs] = useState(8);

	const result = simulateGroupCommit({
		commits: COMMITS,
		batchSize,
		fsyncLatencyMs,
		arrivalIntervalMs: ARRIVAL_INTERVAL_MS,
	});
	const single = simulateGroupCommit({
		commits: COMMITS,
		batchSize: 1,
		fsyncLatencyMs,
		arrivalIntervalMs: ARRIVAL_INTERVAL_MS,
	});

	const throughputGain =
		result.throughputPerSecond / single.throughputPerSecond;
	const latencyGrowth = result.averageLatencyMs / single.averageLatencyMs;
	let batchStart = 1;
	const visibleBatches = result.batches.slice(0, 16).map((size) => {
		const batch = { start: batchStart, size };
		batchStart += size;
		return batch;
	});

	return (
		<DemoSection
			title="Demo 5: Group commit"
			description="One fsync per commit pays the full disk flush every time. This fixed-batch model collects N commits, then shares one fsync, raising throughput while each commit waits for the batch to fill. Real group commit can overlap the next batch's arrivals with the fsync."
		>
			<div className="grid gap-4 sm:grid-cols-2">
				<div>
					<div className="mb-1 flex items-center justify-between gap-2">
						<label
							htmlFor="group-commit-batch"
							className="text-xs text-zinc-400"
						>
							Commits per batch
						</label>
						<span className="font-mono text-xs text-emerald-300">
							{batchSize}
						</span>
					</div>
					<input
						id="group-commit-batch"
						type="range"
						min={1}
						max={16}
						value={batchSize}
						onChange={(event) => setBatchSize(Number(event.target.value))}
						className="w-full accent-emerald-500"
					/>
				</div>
				<div>
					<div className="mb-1 flex items-center justify-between gap-2">
						<label
							htmlFor="group-commit-fsync"
							className="text-xs text-zinc-400"
						>
							fsync latency
						</label>
						<span className="font-mono text-xs text-emerald-300">
							{fsyncLatencyMs} ms
						</span>
					</div>
					<input
						id="group-commit-fsync"
						type="range"
						min={1}
						max={16}
						value={fsyncLatencyMs}
						onChange={(event) => setFsyncLatencyMs(Number(event.target.value))}
						className="w-full accent-emerald-500"
					/>
				</div>
			</div>

			<p className="mt-2 text-[10px] text-zinc-500">
				Closed-loop model: 64 commits are collected in batches of {batchSize} at{" "}
				{ARRIVAL_INTERVAL_MS} ms spacing, then each batch pays one fsync.
			</p>

			<div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
				<Stat
					label="fsyncs"
					value={result.fsyncs}
					hint={`for ${COMMITS} commits`}
				/>
				<Stat
					label="Throughput"
					value={`${Math.round(result.throughputPerSecond)} /s`}
					hint="Commits acknowledged per second"
				/>
				<Stat
					label="Average latency"
					value={`${result.averageLatencyMs.toFixed(1)} ms`}
					hint="Wait from arrival to fsync"
				/>
				<Stat
					label="Slowest commit"
					value={`${result.slowestLatencyMs.toFixed(1)} ms`}
					hint="First commit in the largest batch"
				/>
			</div>

			<div className="mt-3 grid gap-3 sm:grid-cols-2">
				<ComparisonBar
					label="Throughput"
					baseline={single.throughputPerSecond}
					current={result.throughputPerSecond}
					unit=" /s"
				/>
				<ComparisonBar
					label="Average latency"
					baseline={single.averageLatencyMs}
					current={result.averageLatencyMs}
					unit=" ms"
				/>
			</div>

			<div className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs leading-relaxed text-zinc-300">
				{batchSize === 1 ? (
					<>
						No batching: every commit pays one full fsync. Throughput is capped
						at {Math.round(single.throughputPerSecond)} commits/s and average
						latency stays at {single.averageLatencyMs.toFixed(1)} ms.
					</>
				) : (
					<>
						Batching {batchSize} commits turns {COMMITS} fsyncs into{" "}
						{result.fsyncs}. Throughput is {throughputGain.toFixed(1)}× the
						one-fsync-per-commit baseline, while average latency rises{" "}
						{latencyGrowth.toFixed(1)}× to {result.averageLatencyMs.toFixed(1)}{" "}
						ms. The trade-off is bounded: bigger batches help throughput until
						the fsync cost is small compared with the wait for the batch.
					</>
				)}
			</div>

			<div className="mt-3">
				<div className="mb-1 flex flex-wrap items-baseline justify-between gap-2 text-[10px] text-zinc-400">
					<span>Batch sizes in order</span>
					<span>{result.batches.length} batches</span>
				</div>
				<div className="flex flex-wrap gap-1">
					{visibleBatches.map((batch) => (
						<span
							key={batch.start}
							className="rounded border border-zinc-700 bg-zinc-800/70 px-1.5 py-0.5 font-mono text-[9px] text-zinc-300"
						>
							{batch.size}
						</span>
					))}
					{result.batches.length > visibleBatches.length && (
						<span className="px-1.5 py-0.5 text-[9px] text-zinc-500">
							+{result.batches.length - visibleBatches.length} batches
						</span>
					)}
				</div>
			</div>

			<Takeaway>
				{batchSize === 1
					? "No batching: every commit pays one full fsync, so throughput and latency stay at the one-fsync baseline."
					: `A group commit lets one fsync stand in for every commit in the batch. fsyncs drop from ${COMMITS} to ${result.fsyncs}, so throughput rises. The cost is paid as latency: the first commit in a batch waits for the rest of that batch before its fsync starts.`}
			</Takeaway>
		</DemoSection>
	);
}
