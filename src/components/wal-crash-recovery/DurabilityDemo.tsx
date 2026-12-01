import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import { DemoButton, Stat, Takeaway, WalRecordChip } from "./WalUi";
import {
	appendRecord,
	crashCache,
	EMPTY_CACHE,
	fsyncCache,
	type PageCache,
	replayCommitted,
	type WalRecord,
} from "./wal";

interface Row {
	key: string;
	value: number;
}

interface DemoState {
	pending: Row[];
	memoryRows: Row[];
	memoryAcked: number;
	cache: PageCache;
	nextRow: number;
	nextTx: number;
	nextLsn: number;
	lastCommitLsn: number | null;
	crashed: boolean;
}

interface CrashResult {
	recovered: number;
	recoveredRows: Row[];
	memoryLost: number;
	discarded: number;
	commitPoint: number | null;
}

const INITIAL_STATE: DemoState = {
	pending: [],
	memoryRows: [],
	memoryAcked: 0,
	cache: EMPTY_CACHE,
	nextRow: 1,
	nextTx: 7,
	nextLsn: 1,
	lastCommitLsn: null,
	crashed: false,
};

const COMMIT_SQL = `UPDATE accounts SET balance = 900 WHERE id = 1;
COMMIT; -- acknowledged only after the commit record is durable`;

function RowChip({ row, lost = false }: { row: Row; lost?: boolean }) {
	return (
		<span
			className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-1 font-mono text-[10px] ${
				lost
					? "border-rose-500/30 bg-rose-500/5 text-rose-300/70 line-through"
					: "border-zinc-700 bg-zinc-800/70 text-zinc-300"
			}`}
		>
			{row.key} = {row.value}
			{lost && <span className="text-[9px] uppercase">lost</span>}
		</span>
	);
}

export function DurabilityDemo() {
	const [state, setState] = useState<DemoState>(INITIAL_STATE);
	const [result, setResult] = useState<CrashResult | null>(null);

	const writeRow = () => {
		const row = {
			key: `row_${state.nextRow}`,
			value: state.nextRow * 100,
		};
		let cache = state.cache;
		let nextLsn = state.nextLsn;

		if (state.pending.length === 0) {
			cache = appendRecord(cache, {
				kind: "begin",
				lsn: nextLsn,
				txId: state.nextTx,
			});
			nextLsn += 1;
		}

		cache = appendRecord(cache, {
			kind: "update",
			lsn: nextLsn,
			txId: state.nextTx,
			key: row.key,
			value: row.value,
		});

		setState({
			...state,
			pending: [...state.pending, row],
			memoryRows: [...state.memoryRows, row],
			cache,
			nextRow: state.nextRow + 1,
			nextLsn: nextLsn + 1,
		});
	};

	const commit = () => {
		if (state.pending.length === 0) return;
		const commitRecord: WalRecord = {
			kind: "commit",
			lsn: state.nextLsn,
			txId: state.nextTx,
		};
		setState({
			...state,
			pending: [],
			memoryAcked: state.memoryAcked + state.pending.length,
			cache: fsyncCache(appendRecord(state.cache, commitRecord)),
			nextTx: state.nextTx + 1,
			nextLsn: state.nextLsn + 1,
			lastCommitLsn: commitRecord.lsn,
		});
	};

	const crash = () => {
		const survivors = crashCache(state.cache, "process");
		const replay = replayCommitted(survivors.survived);
		setResult({
			recovered: Object.keys(replay.state).length,
			recoveredRows: Object.entries(replay.state).map(([key, value]) => ({
				key,
				value,
			})),
			memoryLost: state.memoryAcked,
			discarded: replay.discardedUpdates.length,
			commitPoint: state.lastCommitLsn,
		});
		setState({ ...state, crashed: true });
	};

	const reset = () => {
		setState(INITIAL_STATE);
		setResult(null);
	};

	const records: WalRecord[] = [
		...state.cache.durable,
		...state.cache.buffered,
	];

	return (
		<DemoSection
			title="Demo 1: The commit point"
			description="Write rows, commit, then crash. The left panel is the worst case: no WAL and no page flush. With a WAL, this no-steal model applies committed records and drops the rest; a full engine redoes every update and then undoes losers."
		>
			<div className="flex flex-wrap gap-2">
				<DemoButton onClick={writeRow} disabled={state.crashed}>
					Write a row
				</DemoButton>
				<DemoButton
					onClick={commit}
					disabled={state.crashed || state.pending.length === 0}
					tone="primary"
				>
					Commit transaction
				</DemoButton>
				<DemoButton onClick={crash} disabled={state.crashed} tone="danger">
					Crash the process
				</DemoButton>
				<DemoButton onClick={reset}>Reset</DemoButton>
			</div>

			<div className="mt-4 grid gap-3 md:grid-cols-2">
				<div className="min-w-0 rounded-xl border border-zinc-800 bg-zinc-950/40 p-3">
					<div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
						<h4 className="text-sm font-semibold text-zinc-100">
							No WAL, no page flush (worst case)
						</h4>
						<span className="text-[10px] uppercase tracking-wide text-rose-300/80">
							{result ? "lost" : "not durable"}
						</span>
					</div>
					<p className="mb-2 text-xs text-zinc-500">
						Rows sit in the buffer pool and are not written back before commit.
						With no WAL and no page flush, a crash loses them. A no-WAL database
						can flush the data page at commit instead; that survives, but pays a
						random page write per commit.
					</p>
					<div className="flex min-h-16 flex-wrap content-start gap-1.5">
						{state.memoryRows.length === 0 ? (
							<p className="text-xs text-zinc-600">No rows yet.</p>
						) : (
							state.memoryRows.map((row) => (
								<RowChip key={row.key} row={row} lost={Boolean(result)} />
							))
						)}
					</div>
					<p className="mt-2 text-[10px] text-zinc-500">
						Committed only in memory: {state.memoryAcked}
					</p>
				</div>

				<div className="min-w-0 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3">
					<div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
						<h4 className="text-sm font-semibold text-emerald-200">
							With WAL: append, then fsync
						</h4>
						<span className="text-[10px] uppercase tracking-wide text-emerald-300/80">
							{state.lastCommitLsn
								? `commit point LSN ${state.lastCommitLsn}`
								: "no commit point yet"}
						</span>
					</div>
					<p className="mb-2 text-xs text-zinc-500">
						The commit action appends a commit record and fsyncs it. Recovery
						replays committed updates only.
					</p>
					<div className="flex min-h-16 flex-wrap content-start gap-1.5">
						{records.length === 0 ? (
							<p className="text-xs text-zinc-600">No WAL records yet.</p>
						) : (
							records.map((record) => (
								<WalRecordChip
									key={record.lsn}
									record={record}
									note={
										record.kind === "commit" &&
										record.lsn === state.lastCommitLsn
											? "commit point"
											: undefined
									}
								/>
							))
						)}
					</div>
					<p className="mt-2 text-[10px] text-zinc-500">
						Uncommitted rows: {state.pending.length}
					</p>
				</div>
			</div>

			<p className="mt-3 text-xs text-zinc-500">
				This is a process crash, so the OS page cache survives. A machine crash
				would also lose buffered WAL records; Demo 2 covers that difference.
			</p>

			{result && (
				<div
					aria-live="polite"
					className="mt-4 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3"
				>
					<p className="text-xs font-semibold text-amber-200">Crash result</p>
					<div className="mt-2 grid gap-2 sm:grid-cols-3">
						<Stat
							label="Recovered from WAL"
							value={
								<span data-testid="recovered-count">
									{result.recovered} {result.recovered === 1 ? "row" : "rows"}
								</span>
							}
						/>
						<Stat
							label="Would be lost without WAL"
							value={
								<span data-testid="memory-lost-count">
									{result.memoryLost} {result.memoryLost === 1 ? "row" : "rows"}
								</span>
							}
						/>
						<Stat
							label="Commit point"
							value={
								<span data-testid="commit-point">
									{result.commitPoint ? `LSN ${result.commitPoint}` : "none"}
								</span>
							}
						/>
					</div>
					<p className="mt-2 text-[10px] uppercase tracking-wide text-zinc-500">
						Recovered rows
					</p>
					<div className="mt-1 flex flex-wrap gap-1.5">
						{result.recoveredRows.length === 0 ? (
							<p className="text-xs text-zinc-500">
								None. No transaction reached a durable commit.
							</p>
						) : (
							result.recoveredRows.map((row) => (
								<RowChip key={row.key} row={row} />
							))
						)}
					</div>
					<p className="mt-2 text-xs text-zinc-400">
						Uncommitted updates discarded in this model: {result.discarded}. The
						WAL does not make early writes durable. Only a durable commit record
						lets recovery keep them.
					</p>
				</div>
			)}

			<div className="mt-4">
				<ShikiCode language="sql" code={COMMIT_SQL} showLineNumbers={false} />
			</div>

			<Takeaway>
				The commit point is the moment the commit record is durable. Before it,
				a crash loses the transaction. After it, recovery reconstructs it from
				the WAL even if the data pages never reached disk.
			</Takeaway>
		</DemoSection>
	);
}
