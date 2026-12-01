import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { DemoButton, Stat, Takeaway, WalRecordChip } from "./WalUi";
import { runCheckpoint, transactionRecords, type WalRecord } from "./wal";

interface CheckpointState {
	data: Record<string, number>;
	records: WalRecord[];
	recoveryStartLsn: number;
	nextTx: number;
	nextLsn: number;
	checkpoints: number;
	checkpointAborted: boolean;
	crashed: boolean;
	message: string;
}

const INITIAL_DATA: Record<string, number> = {
	"orders:1": 80,
	"orders:2": 200,
};

const INITIAL_RECORDS: WalRecord[] = [
	...transactionRecords({
		txId: 21,
		startLsn: 7,
		updates: [{ key: "orders:1", value: 120 }],
		commit: true,
	}),
	...transactionRecords({
		txId: 22,
		startLsn: 11,
		updates: [{ key: "orders:2", value: 250 }],
		commit: true,
	}),
];

const INITIAL_STATE: CheckpointState = {
	data: INITIAL_DATA,
	records: INITIAL_RECORDS,
	recoveryStartLsn: 7,
	nextTx: 23,
	nextLsn: 14,
	checkpoints: 0,
	checkpointAborted: false,
	crashed: false,
	message:
		"The WAL starts at LSN 7 because a checkpoint already covers everything before it.",
};

export function CheckpointDemo() {
	const [state, setState] = useState<CheckpointState>(INITIAL_STATE);

	const addTransaction = () => {
		const records = transactionRecords({
			txId: state.nextTx,
			startLsn: state.nextLsn,
			updates: [{ key: "orders:1", value: 120 + (state.nextTx - 22) * 30 }],
			commit: true,
		});
		const lastRecord = records[records.length - 1];
		setState({
			...state,
			records: [...state.records, ...records],
			nextTx: state.nextTx + 1,
			nextLsn: lastRecord.lsn + 1,
			checkpointAborted: false,
			message: `Transaction ${state.nextTx} appended ${records.length} WAL records. The log now holds ${state.records.length + records.length}.`,
		});
	};

	const checkpoint = () => {
		const lastCommit = [...state.records]
			.reverse()
			.find((record) => record.kind === "commit");
		if (!lastCommit) {
			setState({
				...state,
				message: "No durable commit record to checkpoint yet.",
			});
			return;
		}

		const result = runCheckpoint({
			data: state.data,
			records: state.records,
			uptoLsn: lastCommit.lsn,
		});

		setState({
			...state,
			data: result.data,
			records: result.log,
			recoveryStartLsn: result.recoveryStartLsn,
			checkpoints: state.checkpoints + 1,
			checkpointAborted: false,
			message: `Checkpoint flushed dirty pages through LSN ${lastCommit.lsn} and discarded ${result.truncatedRecords} records in this toy. The WAL now holds ${result.log.length}; recovery starts at LSN ${result.recoveryStartLsn}.`,
		});
	};

	const crashDuringCheckpoint = () => {
		setState({
			...state,
			checkpointAborted: true,
			crashed: true,
			message: `Checkpoint aborted before its marker was durable. The WAL was not recycled: ${state.records.length} records remain, and recovery still starts at LSN ${state.recoveryStartLsn}. Reset to restart.`,
		});
	};

	const reset = () => {
		setState(INITIAL_STATE);
	};

	return (
		<DemoSection
			title="Demo 4: Checkpoints bound recovery"
			description="The WAL grows with every commit. A checkpoint flushes dirty pages and advances the recovery start, so recovery replays less. If the checkpoint crashes first, the old start point remains valid. This toy discards records; a real engine recycles or archives segments."
		>
			<div className="mb-3 grid gap-1.5 text-[10px] text-zinc-400 sm:grid-cols-3">
				<div className="rounded-md border border-zinc-800 bg-zinc-950/50 px-2 py-1.5">
					1. Flush dirty data pages
				</div>
				<div className="rounded-md border border-zinc-800 bg-zinc-950/50 px-2 py-1.5">
					2. Write checkpoint marker (control file)
				</div>
				<div className="rounded-md border border-zinc-800 bg-zinc-950/50 px-2 py-1.5">
					3. Recycle or truncate the WAL (toy)
				</div>
			</div>

			<div className="flex flex-wrap gap-2">
				<DemoButton onClick={addTransaction} disabled={state.crashed}>
					Add committed transaction
				</DemoButton>
				<DemoButton
					onClick={checkpoint}
					disabled={state.crashed || state.records.length === 0}
					tone="primary"
				>
					Run checkpoint
				</DemoButton>
				<DemoButton
					onClick={crashDuringCheckpoint}
					disabled={state.crashed || state.records.length === 0}
					tone="danger"
				>
					Crash during checkpoint
				</DemoButton>
				<DemoButton onClick={reset}>Reset</DemoButton>
			</div>

			<output className="mt-3 block rounded-lg border border-zinc-800 bg-zinc-950/40 p-3 text-xs leading-relaxed text-zinc-300">
				{state.message}
			</output>

			<div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
				<Stat
					label="WAL records"
					value={state.records.length}
					hint="Records recovery may replay"
				/>
				<Stat
					label="Recovery starts at"
					value={`LSN ${state.recoveryStartLsn}`}
					hint="Nothing before this is needed"
				/>
				<Stat
					label="Checkpoints"
					value={state.checkpoints}
					hint="Each one raises the start LSN"
				/>
				<Stat
					label="Data rows"
					value={Object.keys(state.data).length}
					hint="Flushed to the data file"
				/>
			</div>

			<div className="mt-3 grid gap-3 lg:grid-cols-2">
				<div className="min-w-0 rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-3">
					<div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
						<h4 className="text-sm font-semibold text-cyan-200">
							WAL retained for recovery
						</h4>
						<span className="text-[10px] text-cyan-300/80">
							from LSN {state.recoveryStartLsn}
						</span>
						{state.checkpointAborted && (
							<span className="rounded border border-rose-500/40 bg-rose-500/10 px-1.5 py-0.5 text-[10px] text-rose-200">
								aborted before marker
							</span>
						)}
					</div>
					<div className="flex min-h-16 flex-wrap content-start gap-1.5">
						{state.records.length === 0 ? (
							<p className="text-xs text-zinc-500">
								Empty. Everything durable is already in the data file, so
								recovery starts at LSN {state.recoveryStartLsn} and replays
								nothing.
							</p>
						) : (
							state.records.map((record) => (
								<WalRecordChip
									key={record.lsn}
									record={record}
									note={record.kind === "commit" ? "commit point" : undefined}
								/>
							))
						)}
					</div>
				</div>

				<div className="min-w-0 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3">
					<div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
						<h4 className="text-sm font-semibold text-emerald-200">
							Data file
						</h4>
						<span className="text-[10px] text-emerald-300/80">
							flushed through LSN {state.recoveryStartLsn - 1}
						</span>
					</div>
					<div className="space-y-1">
						{Object.entries(state.data).map(([key, value]) => (
							<div
								key={key}
								className="flex items-center justify-between gap-2 rounded-md border border-zinc-800 bg-zinc-950/50 px-2 py-1.5 text-xs"
							>
								<span className="font-mono text-zinc-400">{key}</span>
								<span className="font-mono text-emerald-300">{value}</span>
							</div>
						))}
					</div>
				</div>
			</div>

			<Takeaway>
				A checkpoint is a promise: everything before this LSN is already in the
				data file. Recovery can start there and replay only the tail. If the
				machine crashes during the checkpoint, the WAL is not recycled yet, so
				recovery keeps the older start point and replays more.
			</Takeaway>
		</DemoSection>
	);
}
