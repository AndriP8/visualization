import { describe, expect, it } from "vitest";
import {
	appendRecords,
	commitBatches,
	crashCache,
	EMPTY_CACHE,
	fsyncCache,
	redo,
	replayCommitted,
	runCheckpoint,
	simulateGroupCommit,
	transactionRecords,
} from "./wal";

const committed = transactionRecords({
	txId: 7,
	startLsn: 1,
	updates: [
		{ key: "accounts:1", value: 900 },
		{ key: "accounts:2", value: 400 },
	],
	commit: true,
});

const open = transactionRecords({
	txId: 8,
	startLsn: 5,
	updates: [{ key: "accounts:1", value: 100 }],
	commit: false,
});

describe("page cache and crashes", () => {
	it("keeps buffered writes through a process crash", () => {
		const cache = appendRecords(EMPTY_CACHE, committed);
		const survivors = crashCache(cache, "process");

		expect(survivors.survived).toHaveLength(4);
		expect(survivors.lost).toHaveLength(0);
	});

	it("loses buffered writes in a machine crash", () => {
		const cache = appendRecords(EMPTY_CACHE, committed);
		const survivors = crashCache(cache, "machine");

		expect(survivors.survived).toHaveLength(0);
		expect(survivors.lost).toHaveLength(4);
	});

	it("fsync moves buffered writes to durable storage", () => {
		const synced = fsyncCache(appendRecords(EMPTY_CACHE, committed));

		expect(synced.buffered).toHaveLength(0);
		expect(synced.durable).toHaveLength(4);

		const survivors = crashCache(synced, "machine");
		expect(survivors.survived).toHaveLength(4);
		expect(survivors.lost).toHaveLength(0);
	});
});

describe("replayCommitted", () => {
	it("applies committed updates only", () => {
		const replay = replayCommitted([...committed, ...open]);

		expect(replay.state).toEqual({
			"accounts:1": 900,
			"accounts:2": 400,
		});
		expect(replay.applied).toHaveLength(2);
		expect(replay.discardedUpdates).toEqual([
			{ lsn: 6, key: "accounts:1", value: 100 },
		]);
	});

	it("discards a transaction with no commit record", () => {
		const replay = replayCommitted(open);

		expect(replay.state).toEqual({});
		expect(replay.applied).toHaveLength(0);
		expect(replay.discardedUpdates).toHaveLength(1);
	});

	it("is idempotent when redo runs twice", () => {
		const first = redo({}, [...committed, ...open]);
		const second = redo(first, [...committed, ...open]);

		expect(second).toEqual(first);
	});
});

describe("runCheckpoint", () => {
	it("flushes committed pages and discards the covered records", () => {
		const result = runCheckpoint({
			data: { "accounts:1": 1000, "accounts:2": 500 },
			records: [...committed, ...open],
			uptoLsn: 4,
		});

		expect(result.data).toEqual({
			"accounts:1": 900,
			"accounts:2": 400,
		});
		expect(result.log.map((record) => record.lsn)).toEqual([5, 6]);
		expect(result.truncatedRecords).toBe(4);
		expect(result.recoveryStartLsn).toBe(5);
	});

	it("keeps an open transaction's records after the checkpoint", () => {
		const openTx = transactionRecords({
			txId: 8,
			startLsn: 5,
			updates: [{ key: "accounts:1", value: 100 }],
			commit: false,
		});
		const laterCommit = transactionRecords({
			txId: 9,
			startLsn: 7,
			updates: [{ key: "accounts:2", value: 400 }],
			commit: true,
		});

		const result = runCheckpoint({
			data: { "accounts:1": 900, "accounts:2": 500 },
			records: [...openTx, ...laterCommit],
			uptoLsn: 9,
		});

		expect(result.data).toEqual({ "accounts:1": 900, "accounts:2": 400 });
		expect(result.log.map((record) => record.lsn)).toEqual([5, 6]);
		expect(result.recoveryStartLsn).toBe(5);
		expect(result.truncatedRecords).toBe(3);
	});
});

describe("group commit", () => {
	it("splits commits into full batches and a remainder", () => {
		expect(commitBatches(10, 4)).toEqual([4, 4, 2]);
		expect(commitBatches(0, 4)).toEqual([]);
	});

	it("uses one fsync per batch", () => {
		const result = simulateGroupCommit({
			commits: 64,
			batchSize: 8,
			fsyncLatencyMs: 8,
			arrivalIntervalMs: 0.5,
		});

		expect(result.fsyncs).toBe(8);
		expect(result.batches).toHaveLength(8);
	});

	it("trades latency for throughput as batches grow", () => {
		const single = simulateGroupCommit({
			commits: 64,
			batchSize: 1,
			fsyncLatencyMs: 8,
			arrivalIntervalMs: 0.5,
		});
		const batched = simulateGroupCommit({
			commits: 64,
			batchSize: 8,
			fsyncLatencyMs: 8,
			arrivalIntervalMs: 0.5,
		});

		expect(batched.throughputPerSecond).toBeGreaterThan(
			single.throughputPerSecond,
		);
		expect(batched.averageLatencyMs).toBeGreaterThan(single.averageLatencyMs);
		expect(batched.slowestLatencyMs).toBeGreaterThan(single.slowestLatencyMs);
	});
});
