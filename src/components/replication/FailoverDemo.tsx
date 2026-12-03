import { useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import { type ReplicationMode, simulateFailover } from "./replication";

type FailoverPhase = "running" | "leader-down" | "promoted";

const LEADER_WRITES = 10;
const FOLLOWER_A_OFFSET = 8;
const FOLLOWER_B_OFFSET = 6;
const WRITES_DURING_OUTAGE = 2;

interface SummaryProps {
	label: string;
	value: string;
}

function Summary({ label, value }: SummaryProps) {
	return (
		<div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-3">
			<p className="text-xs text-zinc-500">{label}</p>
			<p className="mt-1 text-lg font-semibold text-zinc-50">{value}</p>
		</div>
	);
}

export function FailoverDemo() {
	const [mode, setMode] = useState<ReplicationMode>("async");
	const [phase, setPhase] = useState<FailoverPhase>("running");

	const result = simulateFailover({
		mode,
		leaderWrites: LEADER_WRITES,
		promotedFollowerOffset: FOLLOWER_A_OFFSET,
		writesDuringOutage: WRITES_DURING_OUTAGE,
	});

	const promoted = phase === "promoted";
	const failoverErrors = phase === "running" ? 0 : result.clientErrors;

	const chooseMode = (next: ReplicationMode) => {
		setMode(next);
		setPhase("running");
	};

	const reset = () => {
		setPhase("running");
	};

	return (
		<DemoSection
			title="Demo 4: Leader Failover"
			description="Toggle async versus sync replication, kill the leader, and promote follower A to see which acknowledged writes survive. A is the replica that holds every acknowledged write; promoting a lagging follower loses acknowledged writes even in sync mode."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap items-center gap-3">
					<div className="flex flex-wrap gap-2">
						<button
							type="button"
							aria-pressed={mode === "async"}
							onClick={() => chooseMode("async")}
							className={`rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
								mode === "async"
									? "border-blue-500/40 bg-blue-500/15 text-blue-200"
									: "border-zinc-700 bg-zinc-800 text-zinc-400 hover:text-zinc-200"
							}`}
						>
							Async replication
						</button>
						<button
							type="button"
							aria-pressed={mode === "sync"}
							onClick={() => chooseMode("sync")}
							className={`rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
								mode === "sync"
									? "border-blue-500/40 bg-blue-500/15 text-blue-200"
									: "border-zinc-700 bg-zinc-800 text-zinc-400 hover:text-zinc-200"
							}`}
						>
							Sync replication
						</button>
					</div>

					<button
						type="button"
						onClick={() => setPhase("leader-down")}
						disabled={phase !== "running"}
						className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-on-accent transition-colors hover:bg-rose-500 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
					>
						Kill leader
					</button>
					<button
						type="button"
						onClick={() => setPhase("promoted")}
						disabled={phase !== "leader-down"}
						className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-on-accent transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
					>
						Promote follower A
					</button>
					<button
						type="button"
						onClick={reset}
						className="rounded-lg bg-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-50 transition-colors hover:bg-zinc-600"
					>
						Reset demo
					</button>
				</div>

				<div className="grid gap-4 lg:grid-cols-3">
					<div
						className={`rounded-xl border p-4 ${
							phase === "running"
								? "border-blue-500/40 bg-blue-500/5"
								: "border-rose-500/40 bg-rose-500/5"
						}`}
					>
						<div className="flex items-center justify-between gap-2">
							<h4 className="font-semibold text-zinc-50">
								{phase === "running" ? "👑 Leader" : "💀 Old leader"}
							</h4>
							<span
								className={`rounded-full px-2 py-0.5 text-xs ${
									phase === "running"
										? "bg-emerald-500/15 text-emerald-300"
										: "bg-rose-500/15 text-rose-300"
								}`}
							>
								{phase === "running" ? "alive" : "failed"}
							</span>
						</div>
						<p className="mt-3 font-mono text-2xl text-zinc-50">
							{LEADER_WRITES}
						</p>
						<p className="text-xs text-zinc-400">writes received</p>
						<p className="mt-1 text-xs text-zinc-500">
							{result.acknowledgedWrites} acknowledged to clients
						</p>
					</div>

					<div
						className={`rounded-xl border p-4 ${
							promoted
								? "border-emerald-500/40 bg-emerald-500/5"
								: "border-zinc-700 bg-zinc-900"
						}`}
					>
						<div className="flex items-center justify-between gap-2">
							<h4 className="font-semibold text-zinc-50">
								{promoted ? "👑 Follower A (promoted)" : "🪞 Follower A"}
							</h4>
							<span
								className={`rounded-full px-2 py-0.5 text-xs ${
									promoted
										? "bg-emerald-500/15 text-emerald-300"
										: "bg-amber-500/15 text-amber-300"
								}`}
							>
								{promoted ? "new leader" : "best candidate"}
							</span>
						</div>
						<p className="mt-3 font-mono text-2xl text-zinc-50">
							{FOLLOWER_A_OFFSET}
						</p>
						<p className="text-xs text-zinc-400">writes applied</p>
						{!promoted && (
							<p className="mt-1 text-xs text-zinc-500">
								{LEADER_WRITES - FOLLOWER_A_OFFSET} writes behind
							</p>
						)}
					</div>

					<div className="rounded-xl border border-zinc-700 bg-zinc-900 p-4">
						<div className="flex items-center justify-between gap-2">
							<h4 className="font-semibold text-zinc-50">🪞 Follower B</h4>
							<span className="rounded-full bg-zinc-700/60 px-2 py-0.5 text-xs text-zinc-400">
								lagging
							</span>
						</div>
						<p className="mt-3 font-mono text-2xl text-zinc-50">
							{FOLLOWER_B_OFFSET}
						</p>
						<p className="text-xs text-zinc-400">writes applied</p>
						<p className="mt-1 text-xs text-zinc-500">
							{promoted
								? `${FOLLOWER_A_OFFSET - FOLLOWER_B_OFFSET} writes behind the new leader`
								: `${LEADER_WRITES - FOLLOWER_B_OFFSET} writes behind`}
						</p>
					</div>
				</div>

				<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h4 className="text-sm font-semibold text-zinc-300">
							{promoted ? "Old leader write log" : "Leader write log"}
						</h4>
						{mode === "sync" && phase === "running" ? (
							<span className="text-xs text-amber-300">
								{LEADER_WRITES - FOLLOWER_A_OFFSET} writes waiting for a
								follower ack
							</span>
						) : (
							<span className="text-xs text-zinc-500">
								{LEADER_WRITES} writes
							</span>
						)}
					</div>
					<div className="mt-3 flex flex-wrap gap-1.5">
						{Array.from({ length: LEADER_WRITES }, (_, index) => {
							const write = index + 1;
							const survives = write <= FOLLOWER_A_OFFSET;
							const lostAfterOk = promoted && !survives && mode === "async";
							const neverAcknowledged =
								promoted && !survives && mode === "sync";

							return (
								<span
									key={write}
									className={`rounded-md border px-2 py-1 font-mono text-xs ${
										lostAfterOk
											? "border-rose-500/40 bg-rose-500/10 text-rose-300"
											: neverAcknowledged
												? "border-amber-500/40 bg-amber-500/10 text-amber-300"
												: survives && promoted
													? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
													: "border-zinc-700 bg-zinc-800 text-zinc-300"
									}`}
								>
									v{write}
								</span>
							);
						})}
					</div>
					{phase !== "promoted" && (
						<p className="mt-3 text-xs text-zinc-500">
							Follower A applied v1–v{FOLLOWER_A_OFFSET}. Writes v
							{FOLLOWER_A_OFFSET + 1}–v{LEADER_WRITES}{" "}
							{match({ phase, mode })
								.with(
									{ phase: "running", mode: "async" },
									() => "were acknowledged but have not reached the follower.",
								)
								.with(
									{ phase: "running", mode: "sync" },
									() =>
										"are waiting for the follower before the client gets an acknowledgement.",
								)
								.with(
									{ phase: "leader-down", mode: "async" },
									() =>
										"were stranded on the dead leader and are lost if A is promoted.",
								)
								.with(
									{ phase: "leader-down", mode: "sync" },
									() =>
										"were in flight when the leader died, so the clients never got OK.",
								)
								.exhaustive()}
						</p>
					)}
					{promoted && (
						<div className="mt-3 flex flex-wrap gap-3 text-xs">
							<span className="text-emerald-300">
								■ survives on the new leader
							</span>
							{result.lostWrites > 0 && (
								<span className="text-rose-300">
									■ lost after the client got OK
								</span>
							)}
							{result.unacknowledgedWrites > 0 && (
								<span className="text-amber-300">
									■ client never got OK (error)
								</span>
							)}
						</div>
					)}
				</div>

				<div className="grid gap-4 sm:grid-cols-2">
					<div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4">
						<p className="text-xs text-zinc-500">
							Write acknowledgment latency
						</p>
						<p className="mt-1 font-mono text-2xl text-zinc-50">
							{result.writeLatencyMs} ms
						</p>
						<p className="mt-2 text-xs text-zinc-400">
							{mode === "sync"
								? "The leader waits for follower A to apply each write before replying."
								: "The leader replies as soon as it appends the write locally."}
						</p>
					</div>

					<div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4">
						<p className="text-xs text-zinc-500">
							Client errors during failover
						</p>
						<p className="mt-1 font-mono text-2xl text-zinc-50">
							{failoverErrors}
						</p>
						<p className="mt-2 text-xs text-zinc-400">
							{phase === "running"
								? "No failover yet. Kill the leader to see writes fail while a new leader is chosen."
								: `${WRITES_DURING_OUTAGE} writes failed while no leader was active.${
										mode === "sync" && result.unacknowledgedWrites > 0
											? ` ${result.unacknowledgedWrites} in-flight writes also never got an acknowledgement.`
											: ""
									}`}
						</p>
					</div>
				</div>

				{match(phase)
					.with("running", () => (
						<div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-4 text-sm text-zinc-300">
							<span className="font-semibold text-blue-300">
								What to notice:{" "}
							</span>
							{mode === "async"
								? "Follower A is 2 writes behind, but all 10 clients already got OK. Kill the leader and promote A to see those 2 writes disappear."
								: "Follower A is 2 writes behind, and the last 2 clients are still waiting. Every write costs 12 ms instead of 2 ms, but nothing acknowledged is lost."}
						</div>
					))
					.with("leader-down", () => (
						<output className="block rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
							Leader is down. {WRITES_DURING_OUTAGE} writes failed while a new
							leader is chosen. Promote follower A to continue.
						</output>
					))
					.with("promoted", () => (
						<div className="space-y-4">
							<div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
								<Summary
									label="Acknowledged"
									value={`${result.acknowledgedWrites} of ${LEADER_WRITES}`}
								/>
								<Summary
									label="Survive on new leader"
									value={String(result.survivingWrites)}
								/>
								<Summary
									label="Lost after OK"
									value={`${result.lostWrites} writes lost`}
								/>
								<Summary
									label="Client errors"
									value={String(result.clientErrors)}
								/>
							</div>
							<div
								className={`rounded-lg border p-4 text-sm ${
									mode === "async"
										? "border-rose-500/30 bg-rose-500/10 text-rose-200"
										: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
								}`}
							>
								<span className="font-semibold">
									{mode === "async"
										? "Async cost: silent data loss. "
										: "Sync cost: slower writes. "}
								</span>
								{mode === "async"
									? `Clients got OK for v${FOLLOWER_A_OFFSET + 1}–v${LEADER_WRITES}, but follower A never applied them. Promotion discards them.`
									: `v${FOLLOWER_A_OFFSET + 1}–v${LEADER_WRITES} were never acknowledged, so clients got errors instead of false success. All acknowledged writes survived, at 12 ms per write.`}
							</div>
						</div>
					))
					.exhaustive()}

				<ShikiCode
					language="javascript"
					code={`// Async: acknowledge after the local append
await leader.append(write);
return { ok: true };

// Sync: wait for a follower before acknowledging
await leader.append(write);
await followerA.apply(write);
return { ok: true };`}
					showLineNumbers={false}
					className="text-xs"
				/>
			</div>
		</DemoSection>
	);
}
