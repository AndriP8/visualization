import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { DemoButton, Stat, Takeaway, WalRecordChip } from "./WalUi";
import {
	type ReplayResult,
	redo,
	replayCommitted,
	transactionRecords,
	type WalRecord,
} from "./wal";

const INITIAL_DATA: Record<string, number> = {
	"accounts:1": 1000,
	"accounts:2": 500,
};

const COMMITTED_TX = transactionRecords({
	txId: 7,
	startLsn: 1,
	updates: [
		{ key: "accounts:1", value: 900 },
		{ key: "accounts:2", value: 400 },
	],
	commit: true,
});

const OPEN_TX = transactionRecords({
	txId: 8,
	startLsn: 5,
	updates: [{ key: "accounts:1", value: 100 }],
	commit: false,
});

type Scenario = "before" | "after";

function recordsFor(scenario: Scenario): WalRecord[] {
	return scenario === "before"
		? COMMITTED_TX.filter((record) => record.lsn <= 3)
		: [...COMMITTED_TX, ...OPEN_TX];
}

export function WalReplayDemo() {
	const [scenario, setScenario] = useState<Scenario>("after");
	const [result, setResult] = useState<ReplayResult | null>(null);
	const [data, setData] = useState<Record<string, number> | null>(null);
	const [redoRuns, setRedoRuns] = useState(0);

	const records = recordsFor(scenario);
	const replayPreview = replayCommitted(records);
	const committedTxIds = new Set<number>(replayPreview.committedTxIds);

	const chooseScenario = (next: Scenario) => {
		setScenario(next);
		setResult(null);
		setData(null);
		setRedoRuns(0);
	};

	const recover = () => {
		const replay = replayCommitted(records);
		setResult(replay);
		setData({ ...INITIAL_DATA, ...replay.state });
		setRedoRuns(1);
	};

	const applyAgain = () => {
		if (!data) return;
		setData(redo(data, records));
		setRedoRuns((runs) => runs + 1);
	};

	const reset = () => {
		setScenario("after");
		setResult(null);
		setData(null);
		setRedoRuns(0);
	};

	const currentData = data ?? INITIAL_DATA;

	return (
		<DemoSection
			title="Demo 3: Replay committed records only"
			description="A transaction writes begin, update, and commit records. Crash before the commit record and this transaction's updates are discarded; earlier commits still replay. Crash after it and committed updates are restored. Running replay twice must give the same rows; a full ARIES engine redoes every update and then undoes losers."
		>
			<div className="flex flex-wrap gap-2">
				<DemoButton
					onClick={() => chooseScenario("before")}
					tone={scenario === "before" ? "selected" : "neutral"}
					pressed={scenario === "before"}
				>
					Crash before commit
				</DemoButton>
				<DemoButton
					onClick={() => chooseScenario("after")}
					tone={scenario === "after" ? "selected" : "neutral"}
					pressed={scenario === "after"}
				>
					Crash after commit
				</DemoButton>
				<DemoButton onClick={recover} tone="primary">
					Restart and recover
				</DemoButton>
				<DemoButton onClick={applyAgain} disabled={!data}>
					Apply redo again
				</DemoButton>
				<DemoButton onClick={reset}>Reset</DemoButton>
			</div>

			<div className="mt-4 grid gap-3 lg:grid-cols-2">
				<div className="min-w-0 rounded-xl border border-zinc-800 bg-zinc-950/40 p-3">
					<div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
						<h4 className="text-sm font-semibold text-zinc-100">WAL records</h4>
						<span className="text-[10px] text-zinc-500">
							{scenario === "before"
								? "crash point: no commit record"
								: "crash point: after LSN 6"}
						</span>
					</div>
					<div className="flex flex-wrap gap-1.5">
						{records.map((record) => {
							const update = record.kind === "update" ? record : null;
							const discarded = update
								? !committedTxIds.has(update.txId)
								: false;
							let note: string | undefined;
							if (record.kind === "commit") {
								note = "commit point";
							} else if (discarded) {
								note = "discarded";
							}
							return (
								<WalRecordChip
									key={record.lsn}
									record={record}
									tone={discarded ? "discarded" : "normal"}
									note={note}
								/>
							);
						})}
					</div>
					<p className="mt-2 text-[10px] leading-relaxed text-zinc-500">
						{scenario === "before"
							? "Transaction 7 never wrote a commit record. Its two updates are discarded."
							: "Transaction 7 committed and is replayed. Transaction 8 has no commit record, so its later value of 100 is discarded."}
					</p>
				</div>

				<div className="min-w-0 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3">
					<div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
						<h4 className="text-sm font-semibold text-emerald-200">
							Data file after recovery
						</h4>
						<span className="text-[10px] text-emerald-300/80">
							{data ? `redo runs: ${redoRuns}` : "not recovered yet"}
						</span>
					</div>
					<div className="space-y-1">
						{Object.entries(currentData).map(([key, value]) => (
							<div
								key={key}
								className="flex items-center justify-between gap-2 rounded-md border border-zinc-800 bg-zinc-950/50 px-2 py-1.5 text-xs"
							>
								<span className="font-mono text-zinc-400">{key}</span>
								<span
									className={`font-mono ${
										INITIAL_DATA[key] === value
											? "text-zinc-300"
											: "text-emerald-300"
									}`}
								>
									{value}
								</span>
							</div>
						))}
					</div>
					{redoRuns > 1 && (
						<p className="mt-2 rounded border border-emerald-500/20 bg-emerald-500/10 p-2 text-[10px] text-emerald-200">
							Redo ran {redoRuns} times. The values did not change because each
							redo assigns the logged value instead of adding to the current
							one.
						</p>
					)}
				</div>
			</div>

			<div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
				<Stat
					label="Committed txns"
					value={replayPreview.committedTxIds.length}
				/>
				<Stat
					label="Redo entries applied"
					value={result?.applied.length ?? 0}
				/>
				<Stat
					label="Uncommitted updates"
					value={replayPreview.discardedUpdates.length}
					hint="Discarded, never replayed"
				/>
				<Stat
					label="Redo runs"
					value={redoRuns}
					hint="Repeating redo is safe"
				/>
			</div>

			<Takeaway>
				Recovery asks one question per transaction: is there a durable commit
				record? In this no-steal model, if yes, apply its updates; if no, drop
				them. A full ARIES engine redoes every update and then undoes losers.
				This toy logs absolute values, so replaying a committed record again
				produces the same rows; a real engine uses page LSNs to stay idempotent.
			</Takeaway>
		</DemoSection>
	);
}
