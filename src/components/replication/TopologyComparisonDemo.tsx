import { useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import {
	type ClusterScenario,
	type ConflictRisk,
	evaluateTopology,
} from "./replication";

const TOPOLOGIES = [
	{
		id: "single-leader",
		label: "Single-leader",
		icon: "👑",
		description: "One leader takes writes and followers copy it.",
	},
	{
		id: "multi-leader",
		label: "Multi-leader",
		icon: "🌍",
		description: "Several leaders accept writes and exchange them.",
	},
	{
		id: "leaderless",
		label: "Leaderless",
		icon: "🔗",
		description: "Any replica can take a write; quorums decide success.",
	},
] as const;

const SCENARIOS = [
	{ id: "healthy", label: "Healthy cluster", icon: "✅" },
	{ id: "node-down", label: "One node down", icon: "⚠️" },
] as const;

function riskTone(risk: ConflictRisk): string {
	return match(risk)
		.with("none", () => "text-emerald-300")
		.with("medium", () => "text-amber-300")
		.with("high", () => "text-rose-300")
		.exhaustive();
}

function riskLabel(risk: ConflictRisk): string {
	return match(risk)
		.with("none", () => "None")
		.with("medium", () => "Medium")
		.with("high", () => "High")
		.exhaustive();
}

export function TopologyComparisonDemo() {
	const [scenario, setScenario] = useState<ClusterScenario>("healthy");

	return (
		<DemoSection
			title="Demo 6: Replication Topologies"
			description="Compare single-leader, multi-leader, and leaderless replication on the same write and read scenario."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap gap-2">
					{SCENARIOS.map((item) => (
						<button
							key={item.id}
							type="button"
							aria-pressed={scenario === item.id}
							onClick={() => setScenario(item.id)}
							className={`rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
								scenario === item.id
									? "border-blue-500/40 bg-blue-500/15 text-blue-200"
									: "border-zinc-700 bg-zinc-800 text-zinc-400 hover:text-zinc-200"
							}`}
						>
							{item.icon} {item.label}
						</button>
					))}
				</div>

				{scenario === "node-down" && (
					<p className="text-xs text-zinc-500">
						Assumes the failed node is the leader for single-leader and
						multi-leader, and one replica for leaderless. Single-leader reads
						fall back to a follower and may be stale while the leader is down.
						Leaderless assumes W = 2, R = 2 (W + R &gt; N), though Demo 3 shows
						1/1 can still miss writes.
					</p>
				)}

				<div className="grid gap-3 lg:grid-cols-3">
					{TOPOLOGIES.map((topology) => {
						const result = evaluateTopology({
							topology: topology.id,
							scenario,
						});

						return (
							<article
								key={topology.id}
								className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-4"
							>
								<h4 className="font-semibold text-zinc-50">
									{topology.icon} {topology.label}
								</h4>
								<p className="mt-1 min-h-10 text-xs text-zinc-400">
									{topology.description}
								</p>
								<dl className="mt-4 space-y-2 text-sm">
									<div className="flex items-center justify-between gap-3">
										<dt className="text-zinc-500">Write availability</dt>
										<dd
											className={`font-mono font-semibold ${
												result.writeAvailabilityPercent === 0
													? "text-rose-300"
													: "text-emerald-300"
											}`}
										>
											{result.writeAvailabilityPercent}%
										</dd>
									</div>
									<div className="flex items-center justify-between gap-3">
										<dt className="text-zinc-500">Read freshness</dt>
										<dd className="font-mono font-semibold text-zinc-50">
											{result.readFreshnessPercent}%
										</dd>
									</div>
									<div className="flex items-center justify-between gap-3">
										<dt className="text-zinc-500">Conflict risk</dt>
										<dd
											className={`font-semibold ${riskTone(result.conflictRisk)}`}
										>
											{riskLabel(result.conflictRisk)}
										</dd>
									</div>
									<div className="flex items-center justify-between gap-3">
										<dt className="text-zinc-500">Write latency</dt>
										<dd className="font-mono font-semibold text-zinc-50">
											{result.writeLatencyMs === null
												? "Blocked"
												: `${result.writeLatencyMs} ms`}
										</dd>
									</div>
									<div className="flex items-center justify-between gap-3">
										<dt className="text-zinc-500">Read latency</dt>
										<dd className="font-mono font-semibold text-zinc-50">
											{result.readLatencyMs} ms
										</dd>
									</div>
								</dl>
							</article>
						);
					})}
				</div>

				<div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-4 text-sm text-zinc-300">
					<span className="font-semibold text-blue-300">What to notice: </span>
					{match(scenario)
						.with(
							"healthy",
							() =>
								"With every node up, all three topologies accept writes. The difference is coordination cost and how much conflict risk each one carries.",
						)
						.with(
							"node-down",
							() =>
								"With the leader down, single-leader writes stop until failover. Multi-leader keeps writing at high conflict risk. Leaderless keeps a 2/2 quorum and pays extra round trips for it.",
						)
						.exhaustive()}
				</div>
			</div>
		</DemoSection>
	);
}
