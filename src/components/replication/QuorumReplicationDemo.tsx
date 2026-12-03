import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import {
	evaluateQuorum,
	QUORUM_ACK_LATENCY_MS,
	QUORUM_REPLICAS,
} from "./replication";

const QUORUM_CHOICES = [1, 2, 3] as const;

interface QuorumControlProps {
	label: string;
	value: number;
	onChange: (value: number) => void;
}

function QuorumControl({ label, value, onChange }: QuorumControlProps) {
	return (
		<div className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-4">
			<p className="text-sm font-medium text-zinc-300">
				{label}: {value}
			</p>
			<div className="mt-2 flex gap-2">
				{QUORUM_CHOICES.map((choice) => (
					<button
						key={choice}
						type="button"
						aria-pressed={value === choice}
						onClick={() => onChange(choice)}
						className={`h-9 w-9 rounded-lg border text-sm font-semibold transition-colors ${
							value === choice
								? "border-blue-500/40 bg-blue-500/15 text-blue-200"
								: "border-zinc-700 bg-zinc-800 text-zinc-400 hover:text-zinc-200"
						}`}
					>
						{choice}
					</button>
				))}
			</div>
		</div>
	);
}

export function QuorumReplicationDemo() {
	const [writeQuorum, setWriteQuorum] = useState(2);
	const [readQuorum, setReadQuorum] = useState(2);

	const result = evaluateQuorum({ writeQuorum, readQuorum });

	return (
		<DemoSection
			title="Demo 3: Quorum Replication"
			description="Choose how many replicas must acknowledge a write and how many must answer a read, then see whether the two sets overlap."
		>
			<div className="space-y-6">
				<div className="grid gap-3 sm:grid-cols-2">
					<QuorumControl
						label="Write quorum (W)"
						value={writeQuorum}
						onChange={setWriteQuorum}
					/>
					<QuorumControl
						label="Read quorum (R)"
						value={readQuorum}
						onChange={setReadQuorum}
					/>
				</div>

				<p className="text-sm text-zinc-400">
					The write goes to the first W replicas. The read contacts the last R
					replicas, which shows the worst case.
				</p>

				<div className="grid gap-3 sm:grid-cols-3">
					{QUORUM_REPLICAS.map((replica) => {
						const holdsWrite = result.writeSet.includes(replica);
						const answersRead = result.readSet.includes(replica);
						const overlap = holdsWrite && answersRead;

						return (
							<div
								key={replica}
								className={`rounded-xl border p-4 ${
									overlap
										? "border-emerald-500/40 bg-emerald-500/5"
										: holdsWrite || answersRead
											? "border-zinc-700 bg-zinc-900"
											: "border-zinc-800 bg-zinc-950/40"
								}`}
							>
								<div className="flex items-center justify-between gap-2">
									<h4 className="font-semibold text-zinc-50">
										Replica {replica}
									</h4>
									{overlap && (
										<span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs text-emerald-300">
											overlap
										</span>
									)}
								</div>
								<ul className="mt-3 space-y-1 text-xs">
									<li
										className={
											holdsWrite ? "text-emerald-300" : "text-zinc-600"
										}
									>
										{holdsWrite
											? "✓ holds the latest write"
											: "— does not hold the write"}
									</li>
									<li
										className={answersRead ? "text-blue-300" : "text-zinc-600"}
									>
										{answersRead
											? "✓ answers the read"
											: "— not part of the read"}
									</li>
								</ul>
							</div>
						);
					})}
				</div>

				<div
					className={`rounded-lg border p-4 text-sm ${
						result.guaranteed
							? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
							: "border-amber-500/30 bg-amber-500/10 text-amber-200"
					}`}
				>
					<p className="font-semibold">
						{result.guaranteed
							? "The read set overlaps the write set."
							: "The read can miss the latest write."}
					</p>
					<p className="mt-1">
						{result.overlap.length > 0
							? `Overlap: replica ${result.overlap.join(", ")}.`
							: "No replica is in both sets."}{" "}
						W + R = {writeQuorum + readQuorum}, N = {QUORUM_REPLICAS.length}.
						{result.guaranteed
							? " Because W + R > N, every read set must share a replica with every write set."
							: " Because W + R ≤ N, the read set can avoid the write set."}
					</p>
				</div>

				<div className="grid gap-3 sm:grid-cols-2">
					<div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4">
						<p className="text-xs text-zinc-500">Write latency</p>
						<p className="mt-1 font-mono text-2xl text-zinc-50">
							{result.writeLatencyMs} ms
						</p>
						<p className="mt-1 text-xs text-zinc-400">
							{writeQuorum} replicas × {QUORUM_ACK_LATENCY_MS} ms — serialized
							ack model; real requests fan out
						</p>
					</div>
					<div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4">
						<p className="text-xs text-zinc-500">Read latency</p>
						<p className="mt-1 font-mono text-2xl text-zinc-50">
							{result.readLatencyMs} ms
						</p>
						<p className="mt-1 text-xs text-zinc-400">
							{readQuorum} replicas × {QUORUM_ACK_LATENCY_MS} ms — serialized
							ack model; real requests fan out
						</p>
					</div>
				</div>

				<div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-4 text-sm text-zinc-300">
					<span className="font-semibold text-blue-300">What to notice: </span>
					With three replicas, W = 2 and R = 2 always overlap. W = 1 and R = 1
					can miss the latest write. Raising W or R improves consistency but
					makes each operation wait for more replicas.
				</div>
			</div>
		</DemoSection>
	);
}
