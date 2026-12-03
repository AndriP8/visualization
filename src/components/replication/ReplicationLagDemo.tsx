import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import {
	advanceReplica,
	readReplicaValue,
	replicationLag,
	resolveReadTarget,
	type WriteEntry,
} from "./replication";

type FollowerId = "a" | "b";

interface LastRead {
	source: "leader" | FollowerId;
	value: string;
	stale: boolean;
	lag: number;
}

const TICK_MS = 900;

export function ReplicationLagDemo() {
	const [log, setLog] = useState<WriteEntry[]>([]);
	const [followers, setFollowers] = useState<Record<FollowerId, number>>({
		a: 0,
		b: 0,
	});
	const [rate, setRate] = useState(1);
	const [paused, setPaused] = useState(false);
	const [readYourWrites, setReadYourWrites] = useState(false);
	const [lastRead, setLastRead] = useState<LastRead | null>(null);

	const leaderOffset = log.length;
	const leaderOffsetRef = useRef(leaderOffset);

	useEffect(() => {
		leaderOffsetRef.current = leaderOffset;
	}, [leaderOffset]);

	useEffect(() => {
		if (paused) return;

		const timer = setInterval(() => {
			setFollowers((previous) => ({
				a: advanceReplica({
					followerOffset: previous.a,
					leaderOffset: leaderOffsetRef.current,
					rate,
				}),
				b: advanceReplica({
					followerOffset: previous.b,
					leaderOffset: leaderOffsetRef.current,
					rate,
				}),
			}));
		}, TICK_MS);

		return () => clearInterval(timer);
	}, [paused, rate]);

	const appendWrite = () => {
		setLog((previous) => [
			...previous,
			{ id: previous.length + 1, value: `v${previous.length + 1}` },
		]);
	};

	const readFollower = (follower: FollowerId) => {
		const followerOffset = followers[follower];
		const lag = replicationLag(leaderOffset, followerOffset);
		const target = resolveReadTarget({
			readYourWrites,
			policy: "follower",
			lagMs: lag * TICK_MS,
		});

		if (target === "leader") {
			const entry = readReplicaValue(log, leaderOffset);
			setLastRead({
				source: "leader",
				value: entry?.value ?? "no data yet",
				stale: false,
				lag: 0,
			});
			return;
		}

		const entry = readReplicaValue(log, followerOffset);
		setLastRead({
			source: follower,
			value: entry?.value ?? "no data yet",
			stale: lag > 0,
			lag,
		});
	};

	return (
		<DemoSection
			title="Demo 1: Replication Lag"
			description="The leader appends writes to a shared log and two followers replay it at their own pace, so pausing replication lets you read stale data."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap gap-3">
					<button
						type="button"
						onClick={appendWrite}
						className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-on-accent transition-colors hover:bg-blue-500"
					>
						Append write
					</button>
					<button
						type="button"
						onClick={() => setPaused((value) => !value)}
						className="rounded-lg bg-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-50 transition-colors hover:bg-zinc-600"
					>
						{paused ? "Resume replication" : "Pause replication"}
					</button>
					<button
						type="button"
						onClick={() => readFollower("a")}
						className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-4 py-2 text-sm font-semibold text-cyan-200 transition-colors hover:bg-cyan-500/20"
					>
						Read from follower A
					</button>
					<button
						type="button"
						onClick={() => readFollower("b")}
						className="rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-4 py-2 text-sm font-semibold text-cyan-200 transition-colors hover:bg-cyan-500/20"
					>
						Read from follower B
					</button>
				</div>

				<div className="grid gap-4 sm:grid-cols-2">
					<label className="block rounded-lg border border-zinc-800 bg-zinc-950/40 p-4 text-sm text-zinc-300">
						<span className="font-medium">
							Replication rate: {rate} {rate === 1 ? "write" : "writes"} per
							tick
						</span>
						<input
							type="range"
							min="1"
							max="3"
							value={rate}
							aria-label="Replication rate"
							onChange={(event) => setRate(Number(event.target.value))}
							className="mt-3 w-full accent-blue-400"
						/>
						<span className="mt-1 block text-xs text-zinc-500">
							How many writes each follower applies every{" "}
							{(TICK_MS / 1000).toFixed(1)} s.
						</span>
					</label>

					<label className="flex cursor-pointer items-start gap-3 rounded-lg border border-zinc-800 bg-zinc-950/40 p-4 text-sm text-zinc-300">
						<input
							type="checkbox"
							checked={readYourWrites}
							onChange={(event) => setReadYourWrites(event.target.checked)}
							className="mt-0.5 h-4 w-4 accent-blue-400"
						/>
						<span>
							<span className="font-medium">
								Read your writes (route reads to the leader)
							</span>
							<span className="mt-1 block text-xs text-zinc-500">
								Your own reads skip the followers, so you never read an older
								value than the one you just wrote.
							</span>
						</span>
					</label>
				</div>

				<div className="grid gap-4 lg:grid-cols-3">
					<div className="rounded-xl border border-blue-500/40 bg-blue-500/5 p-4">
						<div className="flex items-center justify-between gap-2">
							<h4 className="font-semibold text-blue-200">👑 Leader</h4>
							<span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-xs text-blue-300">
								accepts writes
							</span>
						</div>
						<p className="mt-3 font-mono text-2xl text-zinc-50">
							{leaderOffset}
						</p>
						<p className="text-xs text-zinc-400">writes in the log</p>
						<p className="mt-3 truncate font-mono text-sm text-blue-300">
							latest:{" "}
							{readReplicaValue(log, leaderOffset)?.value ?? "no writes yet"}
						</p>
					</div>

					{(["a", "b"] as const).map((follower) => {
						const offset = followers[follower];
						const lag = replicationLag(leaderOffset, offset);
						const appliedPercent =
							leaderOffset === 0 ? 100 : (offset / leaderOffset) * 100;

						return (
							<div
								key={follower}
								className="rounded-xl border border-zinc-700 bg-zinc-900 p-4"
							>
								<div className="flex items-center justify-between gap-2">
									<h4 className="font-semibold text-cyan-200">
										🪞 Follower {follower.toUpperCase()}
									</h4>
									<span
										className={`rounded-full px-2 py-0.5 text-xs ${
											lag === 0
												? "bg-emerald-500/15 text-emerald-300"
												: "bg-amber-500/15 text-amber-300"
										}`}
									>
										{lag === 0 ? "up to date" : `${lag} behind`}
									</span>
								</div>
								<p className="mt-3 font-mono text-2xl text-zinc-50">{offset}</p>
								<p className="text-xs text-zinc-400">writes applied</p>
								<div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-800">
									<div
										className="h-full rounded-full bg-cyan-400 transition-all text-on-accent"
										style={{ width: `${appliedPercent}%` }}
									/>
								</div>
								<p className="mt-2 truncate font-mono text-sm text-cyan-300">
									latest:{" "}
									{readReplicaValue(log, offset)?.value ?? "no data yet"}
								</p>
							</div>
						);
					})}
				</div>

				<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h4 className="text-sm font-semibold text-zinc-300">
							Shared write log
						</h4>
						<span className="text-xs text-zinc-500">
							{leaderOffset} {leaderOffset === 1 ? "write" : "writes"}
						</span>
					</div>
					<div className="mt-3 flex flex-wrap gap-1.5">
						{log.length === 0 ? (
							<p className="text-sm text-zinc-500">
								No writes yet. Append a write and watch the followers catch up.
							</p>
						) : (
							log.map((entry) => (
								<span
									key={entry.id}
									className="rounded-md border border-zinc-700 bg-zinc-800 px-2 py-1 font-mono text-xs text-zinc-300"
								>
									{entry.value}
								</span>
							))
						)}
					</div>
				</div>

				<motion.div
					key={
						lastRead
							? `${lastRead.source}-${lastRead.value}-${lastRead.stale}`
							: "empty"
					}
					initial={{ opacity: 0, y: 4 }}
					animate={{ opacity: 1, y: 0 }}
					role="status"
					className={`rounded-lg border px-4 py-3 text-sm ${
						lastRead?.stale
							? "border-amber-500/30 bg-amber-500/10 text-amber-200"
							: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
					}`}
				>
					{lastRead ? (
						<>
							<span className="font-semibold">
								{match(lastRead.source)
									.with("leader", () => "Read routed to the leader")
									.with("a", () => "Follower A returned")
									.with("b", () => "Follower B returned")
									.exhaustive()}
							</span>{" "}
							<span className="font-mono">{lastRead.value}</span>
							{lastRead.stale
								? ` — stale, ${lastRead.lag} ${lastRead.lag === 1 ? "write" : "writes"} behind the leader.`
								: " — fresh."}
						</>
					) : (
						<span className="text-zinc-400">
							Read a follower to see the value it returns.
						</span>
					)}
				</motion.div>

				<div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-4 text-sm text-zinc-300">
					<span className="font-semibold text-blue-300">What to notice: </span>
					Followers replay the leader's log, so the value they return depends on
					their offset. Pausing replication widens the gap. Resuming shows
					eventual consistency: followers catch up eventually, but a read now
					may be stale.
				</div>
			</div>
		</DemoSection>
	);
}
