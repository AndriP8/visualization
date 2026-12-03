import { useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import { evaluateReadPolicy, type ReadPolicy } from "./replication";

const POLICIES = [
	{
		id: "leader",
		label: "Leader only",
		icon: "👑",
		description:
			"Every read goes to the leader. Fresh, but the leader does all the work.",
	},
	{
		id: "follower",
		label: "Follower only",
		icon: "🪞",
		description:
			"Every read goes to a follower. Fast, but stale while replication lags.",
	},
	{
		id: "time-based",
		label: "Time-based",
		icon: "⏱️",
		description:
			"After a write, reads stay on the leader for one lag window, then move to a follower.",
	},
] as const;

function staleTone(percent: number): string {
	return match(percent)
		.when(
			(value) => value >= 50,
			() => "text-rose-300",
		)
		.when(
			(value) => value > 0,
			() => "text-amber-300",
		)
		.otherwise(() => "text-emerald-300");
}

export function ConsistencyTradeoffDemo() {
	const [policy, setPolicy] = useState<ReadPolicy>("follower");
	const [lagMs, setLagMs] = useState(250);

	const results = POLICIES.map((item) => ({
		...item,
		...evaluateReadPolicy({ policy: item.id, lagMs }),
	}));
	const active = results.find((item) => item.id === policy) ?? results[0];

	return (
		<DemoSection
			title="Demo 2: Consistency vs Latency"
			description="Drag the replication lag to compare stale reads and latency across leader, follower, and time-based read routing."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap gap-2">
					{POLICIES.map((item) => (
						<button
							key={item.id}
							type="button"
							aria-pressed={policy === item.id}
							onClick={() => setPolicy(item.id)}
							className={`rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
								policy === item.id
									? "border-blue-500/40 bg-blue-500/15 text-blue-200"
									: "border-zinc-700 bg-zinc-800 text-zinc-400 hover:text-zinc-200"
							}`}
						>
							{item.icon} {item.label}
						</button>
					))}
				</div>

				<label className="block rounded-lg border border-zinc-800 bg-zinc-950/40 p-4 text-sm text-zinc-300">
					<span className="font-medium">Replication lag: {lagMs} ms</span>
					<input
						type="range"
						min="0"
						max="1000"
						step="50"
						value={lagMs}
						aria-label="Replication lag in milliseconds"
						onChange={(event) => setLagMs(Number(event.target.value))}
						className="mt-3 w-full accent-blue-400"
					/>
					<span className="mt-1 block text-xs text-zinc-500">
						How far the follower is behind the leader. Writes are assumed to
						arrive every 500 ms.
					</span>
				</label>

				<div className="grid gap-3 md:grid-cols-3">
					{results.map((item) => (
						<button
							key={item.id}
							type="button"
							onClick={() => setPolicy(item.id)}
							aria-pressed={policy === item.id}
							className={`rounded-xl border p-4 text-left transition-colors ${
								policy === item.id
									? "border-blue-500/50 bg-blue-500/10"
									: "border-zinc-800 bg-zinc-900/60 hover:border-zinc-700"
							}`}
						>
							<h4 className="font-semibold text-zinc-50">
								{item.icon} {item.label}
							</h4>
							<p className="mt-1 min-h-10 text-xs text-zinc-400">
								{item.description}
							</p>
							<div className="mt-4 grid grid-cols-2 gap-3">
								<div>
									<p className="text-xs text-zinc-500">Stale reads</p>
									<p
										className={`font-mono text-xl font-semibold ${staleTone(item.stalePercent)}`}
									>
										{item.stalePercent}%
									</p>
								</div>
								<div>
									<p className="text-xs text-zinc-500">Read latency</p>
									<p className="font-mono text-xl font-semibold text-zinc-50">
										{item.latencyMs} ms
									</p>
								</div>
							</div>
						</button>
					))}
				</div>

				<div className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-4">
					<div className="flex flex-wrap items-center justify-between gap-2 text-sm">
						<span className="font-semibold text-zinc-200">
							{active.icon} {active.label}
						</span>
						<span className="text-xs text-zinc-400">
							{active.stalePercent}% stale · {active.latencyMs} ms average
							latency
						</span>
					</div>
					<div className="mt-3 flex h-3 overflow-hidden rounded-full bg-zinc-800">
						<div
							className="bg-rose-400 transition-all text-on-accent"
							style={{ width: `${active.stalePercent}%` }}
						/>
						<div
							className="bg-emerald-400 transition-all text-on-accent"
							style={{ width: `${100 - active.stalePercent}%` }}
						/>
					</div>
					<div className="mt-2 flex flex-wrap gap-3 text-xs">
						<span className="text-rose-300">
							■ {active.stalePercent}% stale
						</span>
						<span className="text-emerald-300">
							■ {100 - active.stalePercent}% fresh
						</span>
					</div>
				</div>

				<div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-4 text-sm text-zinc-300">
					<span className="font-semibold text-blue-300">What to notice: </span>
					{match(policy)
						.with(
							"leader",
							() =>
								"Leader reads are always fresh, but every read pays 12 ms and lands on the database that also handles writes.",
						)
						.with(
							"follower",
							() =>
								"Follower reads are the fastest at 4 ms. At 250 ms of lag, half the reads can return a value that is one write behind.",
						)
						.with(
							"time-based",
							() =>
								"Time-based routing avoids stale reads by keeping recent reads on the leader. Its latency rises as lag grows, because more reads fall back to the leader.",
						)
						.exhaustive()}
				</div>
			</div>
		</DemoSection>
	);
}
