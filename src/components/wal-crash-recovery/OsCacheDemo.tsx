import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { DemoButton, Takeaway, WalRecordChip } from "./WalUi";
import {
	appendRecords,
	crashCache,
	EMPTY_CACHE,
	fsyncCache,
	type PageCache,
	transactionRecords,
	type WalRecord,
} from "./wal";

interface OsCacheState {
	cache: PageCache;
	nextTx: number;
	nextLsn: number;
	fsyncs: number;
	machineCrashed: boolean;
}

const INITIAL_STATE: OsCacheState = {
	cache: EMPTY_CACHE,
	nextTx: 31,
	nextLsn: 1,
	fsyncs: 0,
	machineCrashed: false,
};

export function OsCacheDemo() {
	const [state, setState] = useState<OsCacheState>(INITIAL_STATE);
	const [message, setMessage] = useState(
		"Write a transaction, then decide whether to fsync before a crash.",
	);
	const [lostRecords, setLostRecords] = useState<WalRecord[]>([]);

	const writeTransaction = () => {
		const records = transactionRecords({
			txId: state.nextTx,
			startLsn: state.nextLsn,
			updates: [
				{
					key: `row_${state.nextTx - 30}`,
					value: (state.nextTx - 30) * 100,
				},
			],
			commit: true,
		});
		const lastRecord = records[records.length - 1];
		setState({
			...state,
			cache: appendRecords(state.cache, records),
			nextTx: state.nextTx + 1,
			nextLsn: lastRecord.lsn + 1,
		});
		setMessage(
			"write() copied the records into the OS page cache. They are not on disk until fsync.",
		);
	};

	const sync = () => {
		const flushed = state.cache.buffered.length;
		setState({
			...state,
			cache: fsyncCache(state.cache),
			fsyncs: state.fsyncs + 1,
		});
		setMessage(
			`fsync forced ${flushed} buffered records to durable storage. A machine crash now keeps them.`,
		);
	};

	const crashProcess = () => {
		const survivors = crashCache(state.cache, "process");
		setMessage(
			`Process crashed. The OS keeps ${state.cache.buffered.length} buffered records and ${state.cache.durable.length} on disk. The process heap is gone, but the page cache is not.`,
		);
		setLostRecords(survivors.lost);
	};

	const crashMachine = () => {
		const survivors = crashCache(state.cache, "machine");
		setState({
			...state,
			cache: { buffered: [], durable: survivors.survived },
			machineCrashed: true,
		});
		setLostRecords(survivors.lost);
		setMessage(
			survivors.lost.length === 0
				? `Machine crashed. No buffered records were waiting, so ${survivors.survived.length} durable records survived.`
				: `Machine crashed. ${survivors.lost.length} buffered records are gone; ${survivors.survived.length} durable records survived.`,
		);
	};

	const reset = () => {
		setState(INITIAL_STATE);
		setMessage(
			"Write a transaction, then decide whether to fsync before a crash.",
		);
		setLostRecords([]);
	};

	return (
		<DemoSection
			title="Demo 2: The OS page cache"
			description="A normal write copies data into the operating system's in-memory page cache, not the disk. Crash the process and the cache survives; crash the machine and un-fsynced data is gone."
		>
			<div className="mb-3 flex flex-wrap items-center gap-1.5 text-[10px] text-zinc-400">
				<span className="rounded border border-zinc-700 bg-zinc-800/70 px-2 py-1">
					database process
				</span>
				<span className="text-zinc-600">write() →</span>
				<span className="rounded border border-amber-500/40 bg-amber-500/10 px-2 py-1 text-amber-200">
					OS page cache
				</span>
				<span className="text-zinc-600">fsync →</span>
				<span className="rounded border border-emerald-500/40 bg-emerald-500/10 px-2 py-1 text-emerald-200">
					disk
				</span>
			</div>

			<div className="flex flex-wrap gap-2">
				<DemoButton onClick={writeTransaction} disabled={state.machineCrashed}>
					Write transaction
				</DemoButton>
				<DemoButton
					onClick={sync}
					disabled={state.cache.buffered.length === 0}
					tone="primary"
				>
					fsync page cache
				</DemoButton>
				<DemoButton
					onClick={crashProcess}
					disabled={state.machineCrashed}
					tone="danger"
				>
					Crash process
				</DemoButton>
				<DemoButton
					onClick={crashMachine}
					disabled={state.machineCrashed}
					tone="danger"
				>
					Crash machine
				</DemoButton>
				<DemoButton onClick={reset}>Reset</DemoButton>
			</div>

			<output className="mt-3 block rounded-lg border border-zinc-800 bg-zinc-950/40 p-3 text-xs leading-relaxed text-zinc-300">
				{message}
			</output>

			<div className="mt-3 grid gap-3 sm:grid-cols-2">
				<div className="min-w-0 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3">
					<div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
						<h4 className="text-sm font-semibold text-amber-200">
							OS page cache
						</h4>
						<span className="text-[10px] text-amber-300/80">
							{state.cache.buffered.length} buffered
						</span>
					</div>
					<div className="flex min-h-16 flex-wrap content-start gap-1.5">
						{state.cache.buffered.length === 0 ? (
							<p className="text-xs text-zinc-500">
								{state.machineCrashed
									? "Empty. The machine crash cleared it."
									: "Nothing waiting. Writes are either on disk or not written yet."}
							</p>
						) : (
							state.cache.buffered.map((record) => (
								<WalRecordChip
									key={record.lsn}
									record={record}
									tone="buffered"
									note={record.kind === "commit" ? "not durable" : undefined}
								/>
							))
						)}
					</div>
					<p className="mt-2 text-[10px] text-zinc-500">
						Survives a process crash. Lost on a machine crash.
					</p>
				</div>

				<div className="min-w-0 rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3">
					<div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
						<h4 className="text-sm font-semibold text-emerald-200">Disk</h4>
						<span className="text-[10px] text-emerald-300/80">
							{state.cache.durable.length} durable
						</span>
					</div>
					<div className="flex min-h-16 flex-wrap content-start gap-1.5">
						{state.cache.durable.length === 0 ? (
							<p className="text-xs text-zinc-500">Nothing durable yet.</p>
						) : (
							state.cache.durable.map((record) => (
								<WalRecordChip
									key={record.lsn}
									record={record}
									tone="durable"
									note={record.kind === "commit" ? "durable commit" : undefined}
								/>
							))
						)}
					</div>
					<p className="mt-2 text-[10px] text-zinc-500">
						fsyncs: {state.fsyncs}. Only fsynced data survives a machine crash.
					</p>
				</div>
			</div>

			{lostRecords.length > 0 && (
				<div className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/5 p-3">
					<h4 className="mb-2 text-sm font-semibold text-rose-200">
						Lost in the machine crash
					</h4>
					<div className="flex flex-wrap gap-1.5">
						{lostRecords.map((record) => (
							<WalRecordChip key={record.lsn} record={record} tone="lost" />
						))}
					</div>
				</div>
			)}

			<Takeaway>
				A process crash usually leaves the OS page cache intact, so buffered WAL
				records can still be recovered. A machine crash clears that cache. fsync
				is the step that moves data from "survives the process" to "survives the
				machine".
			</Takeaway>
		</DemoSection>
	);
}
