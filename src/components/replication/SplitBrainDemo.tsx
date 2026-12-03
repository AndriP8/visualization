import { useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import { evaluateFencedWrite } from "./replication";

type SplitBrainPhase = "healthy" | "partitioned" | "dual-leader" | "fenced";

const OLD_TOKEN = 7;
const NEW_TOKEN = 8;

export function SplitBrainDemo() {
	const [phase, setPhase] = useState<SplitBrainPhase>("healthy");

	const fencingEnabled = phase === "fenced";
	const newLeaderActive = phase === "dual-leader" || phase === "fenced";
	const oldWrite = evaluateFencedWrite({
		writeToken: OLD_TOKEN,
		latestToken: NEW_TOKEN,
		fencingEnabled,
	});
	const newWrite = evaluateFencedWrite({
		writeToken: NEW_TOKEN,
		latestToken: NEW_TOKEN,
		fencingEnabled,
	});
	const latestToken = newLeaderActive ? NEW_TOKEN : OLD_TOKEN;

	const reset = () => setPhase("healthy");

	return (
		<DemoSection
			title="Demo 5: Split-Brain and Fencing"
			description="Cut the network, promote a second leader, and see how a fencing token stops the old leader from writing after both sides believe they are in charge."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap gap-3">
					<button
						type="button"
						onClick={() => setPhase("partitioned")}
						disabled={phase !== "healthy"}
						className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-on-accent transition-colors hover:bg-rose-500 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
					>
						Cut network
					</button>
					<button
						type="button"
						onClick={() => setPhase("dual-leader")}
						disabled={phase !== "partitioned"}
						className="rounded-lg bg-amber-600 px-4 py-2 text-sm font-semibold text-on-accent transition-colors hover:bg-amber-500 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
					>
						Promote follower B
					</button>
					<button
						type="button"
						onClick={() => setPhase("fenced")}
						disabled={phase !== "dual-leader"}
						className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-on-accent transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500"
					>
						Enable fencing token
					</button>
					<button
						type="button"
						onClick={reset}
						className="rounded-lg bg-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-50 transition-colors hover:bg-zinc-600"
					>
						Reset demo
					</button>
				</div>

				<div className="grid gap-3 sm:grid-cols-3">
					<div
						className={`rounded-xl border p-4 ${
							phase === "healthy"
								? "border-blue-500/40 bg-blue-500/5"
								: "border-rose-500/40 bg-rose-500/5"
						}`}
					>
						<div className="flex items-center justify-between gap-2">
							<h4 className="font-semibold text-zinc-50">Replica A</h4>
							<span
								className={`rounded-full px-2 py-0.5 text-xs ${
									phase === "healthy"
										? "bg-emerald-500/15 text-emerald-300"
										: "bg-rose-500/15 text-rose-300"
								}`}
							>
								{match(phase)
									.with("healthy", () => "Leader · token 7")
									.with("partitioned", () => "Isolated · token 7")
									.otherwise(() => "Old leader · token 7")}
							</span>
						</div>
						<p className="mt-3 text-xs text-zinc-400">
							{phase === "healthy"
								? "Replicates to B and C."
								: phase === "partitioned"
									? "Cannot reach B or C, but still accepts writes."
									: "Still accepts writes locally; storage decides whether they land."}
						</p>
					</div>

					<div
						className={`rounded-xl border p-4 ${
							newLeaderActive
								? "border-emerald-500/40 bg-emerald-500/5"
								: "border-zinc-700 bg-zinc-900"
						}`}
					>
						<div className="flex items-center justify-between gap-2">
							<h4 className="font-semibold text-zinc-50">Replica B</h4>
							<span
								className={`rounded-full px-2 py-0.5 text-xs ${
									newLeaderActive
										? "bg-emerald-500/15 text-emerald-300"
										: "bg-zinc-700/60 text-zinc-400"
								}`}
							>
								{newLeaderActive ? "New leader · token 8" : "Follower"}
							</span>
						</div>
						<p className="mt-3 text-xs text-zinc-400">
							{newLeaderActive
								? "Promoted after the partition. Accepts writes with token 8."
								: phase === "partitioned"
									? "Connected to C. No leader on this side yet."
									: "Replays writes from A."}
						</p>
					</div>

					<div className="rounded-xl border border-zinc-700 bg-zinc-900 p-4">
						<div className="flex items-center justify-between gap-2">
							<h4 className="font-semibold text-zinc-50">Replica C</h4>
							<span className="rounded-full bg-zinc-700/60 px-2 py-0.5 text-xs text-zinc-400">
								Follower
							</span>
						</div>
						<p className="mt-3 text-xs text-zinc-400">
							{phase === "healthy"
								? "Replays writes from A."
								: "Connected to B on the majority side of the partition."}
						</p>
					</div>
				</div>

				<div
					className={`rounded-lg border p-4 text-sm ${
						phase === "dual-leader"
							? "border-amber-500/30 bg-amber-500/10 text-amber-200"
							: phase === "fenced"
								? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
								: "border-zinc-800 bg-zinc-950/40 text-zinc-300"
					}`}
				>
					{match(phase)
						.with(
							"healthy",
							() =>
								"Leader A accepts writes. B and C are followers, so there is one history.",
						)
						.with(
							"partitioned",
							() =>
								"The network split. B and C can reach each other but not A. A still believes it is the leader.",
						)
						.with(
							"dual-leader",
							() =>
								"Two leaders: A with token 7 and B with token 8. Both sides accept writes, so the histories diverge.",
						)
						.with(
							"fenced",
							() =>
								"Storage remembers token 8. A's write with token 7 is rejected. B's write with token 8 is accepted.",
						)
						.exhaustive()}
				</div>

				<div className="grid gap-3 lg:grid-cols-2">
					<div
						className={`rounded-xl border p-4 ${
							oldWrite.accepted
								? "border-zinc-700 bg-zinc-900"
								: "border-rose-500/40 bg-rose-500/5"
						}`}
					>
						<div className="flex flex-wrap items-center justify-between gap-2">
							<h4 className="font-semibold text-zinc-50">
								Client 1 → Leader A
							</h4>
							<span className="rounded-full bg-zinc-800 px-2 py-0.5 font-mono text-xs text-zinc-400">
								token {OLD_TOKEN}
							</span>
						</div>
						<p className="mt-3 font-mono text-sm text-zinc-300">balance = 90</p>
						<p
							className={`mt-3 text-sm font-semibold ${
								oldWrite.accepted ? "text-emerald-300" : "text-rose-300"
							}`}
						>
							{oldWrite.accepted
								? "Accepted by leader A."
								: "Rejected: stale token 7 is below 8."}
						</p>
					</div>

					<div
						className={`rounded-xl border p-4 ${
							newLeaderActive
								? "border-emerald-500/40 bg-emerald-500/5"
								: "border-zinc-800 bg-zinc-950/40"
						}`}
					>
						<div className="flex flex-wrap items-center justify-between gap-2">
							<h4 className="font-semibold text-zinc-50">
								Client 2 → Leader B
							</h4>
							<span className="rounded-full bg-zinc-800 px-2 py-0.5 font-mono text-xs text-zinc-400">
								token {NEW_TOKEN}
							</span>
						</div>
						<p className="mt-3 font-mono text-sm text-zinc-300">
							balance = 110
						</p>
						<p
							className={`mt-3 text-sm font-semibold ${
								newLeaderActive ? "text-emerald-300" : "text-zinc-500"
							}`}
						>
							{newLeaderActive
								? newWrite.accepted
									? "Accepted by the new leader."
									: "Rejected."
								: "B is still a follower. No write yet."}
						</p>
					</div>
				</div>

				<div className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-4">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h4 className="text-sm font-semibold text-zinc-300">
							Storage fencing check
						</h4>
						<span className="font-mono text-xs text-zinc-400">
							latest token seen: {latestToken}
						</span>
					</div>
					<p className="mt-2 text-sm text-zinc-400">
						{fencingEnabled
							? "Fencing is on. Storage rejects any write whose token is lower than 8, so A's writes can no longer reach the resource, though A still accepts them locally. A must not acknowledge a write until storage accepts it; fencing does not merge the two histories."
							: "Fencing is off. Storage accepts writes from either leader, even when both claim the same data."}
					</p>
					{fencingEnabled && (
						<p className="mt-2 text-xs text-zinc-500">
							The writes A accepted before fencing are still on A.
						</p>
					)}
				</div>

				<div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-4 text-sm text-zinc-300">
					<span className="font-semibold text-blue-300">What to notice: </span>
					Split-brain means two nodes both believe they are the leader. A
					fencing token is a monotonically increasing number. Storage remembers
					the highest token it has seen and rejects lower ones, so the old
					leader's writes no longer reach storage.
				</div>
			</div>
		</DemoSection>
	);
}
