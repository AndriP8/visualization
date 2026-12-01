export type RecordKind = "begin" | "update" | "commit";

export interface BeginRecord {
	kind: "begin";
	lsn: number;
	txId: number;
}

export interface UpdateRecord {
	kind: "update";
	lsn: number;
	txId: number;
	key: string;
	value: number;
}

export interface CommitRecord {
	kind: "commit";
	lsn: number;
	txId: number;
}

export type WalRecord = BeginRecord | UpdateRecord | CommitRecord;

export interface TransactionInput {
	txId: number;
	startLsn: number;
	updates: Array<{ key: string; value: number }>;
	commit: boolean;
}

export function transactionRecords({
	txId,
	startLsn,
	updates,
	commit,
}: TransactionInput): WalRecord[] {
	const records: WalRecord[] = [
		{ kind: "begin", lsn: startLsn, txId },
		...updates.map(
			(update, index): WalRecord => ({
				kind: "update",
				lsn: startLsn + 1 + index,
				txId,
				key: update.key,
				value: update.value,
			}),
		),
	];

	if (commit) {
		records.push({
			kind: "commit",
			lsn: startLsn + 1 + updates.length,
			txId,
		});
	}

	return records;
}

export interface PageCache {
	buffered: WalRecord[];
	durable: WalRecord[];
}

export const EMPTY_CACHE: PageCache = { buffered: [], durable: [] };

export function appendRecord(cache: PageCache, record: WalRecord): PageCache {
	return { ...cache, buffered: [...cache.buffered, record] };
}

export function appendRecords(
	cache: PageCache,
	records: WalRecord[],
): PageCache {
	return records.reduce(appendRecord, cache);
}

export function fsyncCache(cache: PageCache): PageCache {
	return {
		buffered: [],
		durable: [...cache.durable, ...cache.buffered],
	};
}

export type CrashKind = "process" | "machine";

export interface CrashSurvivors {
	survived: WalRecord[];
	lost: WalRecord[];
}

export function crashCache(cache: PageCache, crash: CrashKind): CrashSurvivors {
	if (crash === "process") {
		return {
			survived: [...cache.durable, ...cache.buffered],
			lost: [],
		};
	}

	return { survived: cache.durable, lost: cache.buffered };
}

export interface RedoEntry {
	lsn: number;
	key: string;
	value: number;
}

export interface ReplayResult {
	state: Record<string, number>;
	applied: RedoEntry[];
	discardedUpdates: RedoEntry[];
	committedTxIds: number[];
}

export function applyRedo(
	state: Record<string, number>,
	entries: RedoEntry[],
): Record<string, number> {
	const next = { ...state };
	for (const entry of entries) {
		next[entry.key] = entry.value;
	}
	return next;
}

export function replayCommitted(records: WalRecord[]): ReplayResult {
	const committedTxIds = new Set<number>();
	for (const record of records) {
		if (record.kind === "commit") committedTxIds.add(record.txId);
	}

	const applied: RedoEntry[] = [];
	const discardedUpdates: RedoEntry[] = [];

	for (const record of records) {
		if (record.kind !== "update") continue;
		const entry = {
			lsn: record.lsn,
			key: record.key,
			value: record.value,
		};
		if (committedTxIds.has(record.txId)) {
			applied.push(entry);
		} else {
			discardedUpdates.push(entry);
		}
	}

	return {
		state: applyRedo({}, applied),
		applied,
		discardedUpdates,
		committedTxIds: [...committedTxIds],
	};
}

// Redo assigns the logged value. Repeating it cannot double-apply a change.
export function redo(
	state: Record<string, number>,
	records: WalRecord[],
): Record<string, number> {
	return applyRedo(state, replayCommitted(records).applied);
}

export interface CheckpointInput {
	data: Record<string, number>;
	records: WalRecord[];
	uptoLsn: number;
}

export interface CheckpointResult {
	data: Record<string, number>;
	log: WalRecord[];
	recoveryStartLsn: number;
	truncatedRecords: number;
}

export function runCheckpoint({
	data,
	records,
	uptoLsn,
}: CheckpointInput): CheckpointResult {
	const through = records.filter((record) => record.lsn <= uptoLsn);
	const flushed = replayCommitted(through);

	const committedTxIds = new Set(
		through
			.filter((record) => record.kind === "commit")
			.map((record) => record.txId),
	);
	const activeTxIds = new Set(
		through
			.filter(
				(record) =>
					record.kind !== "commit" && !committedTxIds.has(record.txId),
			)
			.map((record) => record.txId),
	);

	const logByLsn = new Map<number, WalRecord>();
	for (const record of records) {
		if (record.lsn > uptoLsn || activeTxIds.has(record.txId)) {
			logByLsn.set(record.lsn, record);
		}
	}
	const log = [...logByLsn.values()].sort((a, b) => a.lsn - b.lsn);

	return {
		data: { ...data, ...flushed.state },
		log,
		recoveryStartLsn: log[0]?.lsn ?? uptoLsn + 1,
		truncatedRecords: records.length - log.length,
	};
}

export interface GroupCommitInput {
	commits: number;
	batchSize: number;
	fsyncLatencyMs: number;
	arrivalIntervalMs: number;
}

export interface GroupCommitResult {
	batches: number[];
	fsyncs: number;
	durationMs: number;
	throughputPerSecond: number;
	averageLatencyMs: number;
	slowestLatencyMs: number;
}

export function commitBatches(commits: number, batchSize: number): number[] {
	const safeCommits = Math.max(0, Math.floor(commits));
	const safeBatchSize = Math.max(1, Math.floor(batchSize));
	const batches: number[] = [];
	let remaining = safeCommits;

	while (remaining > 0) {
		const size = Math.min(safeBatchSize, remaining);
		batches.push(size);
		remaining -= size;
	}

	return batches;
}

export function simulateGroupCommit({
	commits,
	batchSize,
	fsyncLatencyMs,
	arrivalIntervalMs,
}: GroupCommitInput): GroupCommitResult {
	const batches = commitBatches(commits, batchSize);
	const fsync = Math.max(0, fsyncLatencyMs);
	const arrival = Math.max(0, arrivalIntervalMs);
	const commitCount = batches.reduce((sum, size) => sum + size, 0);

	const durationMs = batches.reduce(
		(sum, size) => sum + (size - 1) * arrival + fsync,
		0,
	);
	const latencyTotal = batches.reduce(
		(sum, size) => sum + size * (((size - 1) / 2) * arrival + fsync),
		0,
	);

	return {
		batches,
		fsyncs: batches.length,
		durationMs,
		throughputPerSecond:
			durationMs === 0 ? 0 : (commitCount * 1000) / durationMs,
		averageLatencyMs: commitCount === 0 ? 0 : latencyTotal / commitCount,
		slowestLatencyMs:
			batches.length === 0
				? 0
				: Math.max(...batches.map((size) => (size - 1) * arrival + fsync)),
	};
}
