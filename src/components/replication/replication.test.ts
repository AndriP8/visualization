import { describe, expect, it } from "vitest";
import {
	advanceReplica,
	evaluateFencedWrite,
	evaluateQuorum,
	evaluateReadPolicy,
	evaluateTopology,
	readReplicaValue,
	replicationLag,
	resolveReadTarget,
	simulateFailover,
} from "./replication";

describe("replicationLag", () => {
	it("reports how far a follower is behind the leader", () => {
		expect(replicationLag(10, 7)).toBe(3);
		expect(replicationLag(10, 10)).toBe(0);
	});

	it("never reports negative lag", () => {
		expect(replicationLag(4, 6)).toBe(0);
	});
});

describe("advanceReplica", () => {
	it("moves a follower forward by the replication rate", () => {
		expect(
			advanceReplica({ followerOffset: 2, leaderOffset: 10, rate: 2 }),
		).toBe(4);
	});

	it("stops at the leader offset", () => {
		expect(
			advanceReplica({ followerOffset: 9, leaderOffset: 10, rate: 3 }),
		).toBe(10);
	});

	it("does not move a follower backward when it is ahead of the leader", () => {
		expect(
			advanceReplica({ followerOffset: 9, leaderOffset: 6, rate: 2 }),
		).toBe(9);
	});
});

describe("readReplicaValue", () => {
	const log = [
		{ id: 1, value: "v1" },
		{ id: 2, value: "v2" },
	];

	it("returns the last write the follower applied", () => {
		expect(readReplicaValue(log, 1)).toEqual({ id: 1, value: "v1" });
		expect(readReplicaValue(log, 2)).toEqual({ id: 2, value: "v2" });
	});

	it("returns null before the follower applies anything", () => {
		expect(readReplicaValue(log, 0)).toBeNull();
	});

	it("returns an older value than the leader while the follower lags", () => {
		expect(readReplicaValue(log, 1)?.value).not.toBe(log[log.length - 1].value);
	});
});

describe("simulateFailover", () => {
	const scenario = {
		leaderWrites: 10,
		promotedFollowerOffset: 8,
		writesDuringOutage: 2,
	};

	it("loses acknowledged writes under async replication", () => {
		expect(simulateFailover({ ...scenario, mode: "async" })).toEqual({
			acknowledgedWrites: 10,
			survivingWrites: 8,
			lostWrites: 2,
			unacknowledgedWrites: 0,
			clientErrors: 2,
			writeLatencyMs: 2,
		});
	});

	it("turns in-flight writes into client errors under sync replication", () => {
		expect(simulateFailover({ ...scenario, mode: "sync" })).toEqual({
			acknowledgedWrites: 8,
			survivingWrites: 8,
			lostWrites: 0,
			unacknowledgedWrites: 2,
			clientErrors: 4,
			writeLatencyMs: 12,
		});
	});

	it("makes sync writes slower than async writes", () => {
		const asyncResult = simulateFailover({ ...scenario, mode: "async" });
		const syncResult = simulateFailover({ ...scenario, mode: "sync" });
		expect(syncResult.writeLatencyMs).toBeGreaterThan(
			asyncResult.writeLatencyMs,
		);
	});
});

describe("resolveReadTarget", () => {
	it("routes reads to the leader when read-your-writes is on", () => {
		expect(
			resolveReadTarget({
				readYourWrites: true,
				policy: "follower",
				lagMs: 0,
			}),
		).toBe("leader");
	});

	it("routes reads to a follower under the follower policy", () => {
		expect(
			resolveReadTarget({
				readYourWrites: false,
				policy: "follower",
				lagMs: 250,
			}),
		).toBe("follower");
	});

	it("sends time-based reads to the leader once lag fills a write interval", () => {
		expect(
			resolveReadTarget({
				readYourWrites: false,
				policy: "time-based",
				lagMs: 500,
			}),
		).toBe("leader");
		expect(
			resolveReadTarget({
				readYourWrites: false,
				policy: "time-based",
				lagMs: 250,
			}),
		).toBe("follower");
	});
});

describe("evaluateReadPolicy", () => {
	it("keeps leader reads fresh at full latency", () => {
		expect(evaluateReadPolicy({ policy: "leader", lagMs: 800 })).toEqual({
			stalePercent: 0,
			latencyMs: 12,
		});
	});

	it("grows follower staleness with lag", () => {
		expect(evaluateReadPolicy({ policy: "follower", lagMs: 0 })).toEqual({
			stalePercent: 0,
			latencyMs: 4,
		});
		expect(
			evaluateReadPolicy({ policy: "follower", lagMs: 250 }).stalePercent,
		).toBe(50);
		expect(
			evaluateReadPolicy({ policy: "follower", lagMs: 1000 }).stalePercent,
		).toBe(100);
	});

	it("keeps time-based reads fresh while latency rises with lag", () => {
		expect(evaluateReadPolicy({ policy: "time-based", lagMs: 250 })).toEqual({
			stalePercent: 0,
			latencyMs: 8,
		});
		expect(
			evaluateReadPolicy({ policy: "time-based", lagMs: 500 }).latencyMs,
		).toBe(12);
	});
});

describe("evaluateQuorum", () => {
	it("overlaps the read and write sets when W + R > N", () => {
		const result = evaluateQuorum({ writeQuorum: 2, readQuorum: 2 });
		expect(result.writeSet).toEqual(["A", "B"]);
		expect(result.readSet).toEqual(["B", "C"]);
		expect(result.overlap).toEqual(["B"]);
		expect(result.guaranteed).toBe(true);
	});

	it("can miss the latest write when W + R <= N", () => {
		const result = evaluateQuorum({ writeQuorum: 1, readQuorum: 1 });
		expect(result.writeSet).toEqual(["A"]);
		expect(result.readSet).toEqual(["C"]);
		expect(result.overlap).toEqual([]);
		expect(result.guaranteed).toBe(false);
	});

	it("guarantees overlap when the write reaches every replica", () => {
		const result = evaluateQuorum({ writeQuorum: 3, readQuorum: 1 });
		expect(result.overlap).toEqual(["C"]);
		expect(result.guaranteed).toBe(true);
	});

	it("adds latency as the quorums grow", () => {
		const small = evaluateQuorum({ writeQuorum: 1, readQuorum: 1 });
		const large = evaluateQuorum({ writeQuorum: 3, readQuorum: 3 });
		expect(small.writeLatencyMs).toBe(4);
		expect(large.writeLatencyMs).toBe(12);
		expect(large.readLatencyMs).toBeGreaterThan(small.readLatencyMs);
	});
});

describe("evaluateFencedWrite", () => {
	it("rejects a stale old-leader write when fencing is enabled", () => {
		expect(
			evaluateFencedWrite({
				writeToken: 7,
				latestToken: 8,
				fencingEnabled: true,
			}),
		).toEqual({ accepted: false, reason: "stale-token" });
	});

	it("accepts the new leader and equal tokens", () => {
		expect(
			evaluateFencedWrite({
				writeToken: 8,
				latestToken: 8,
				fencingEnabled: true,
			}).accepted,
		).toBe(true);
	});

	it("accepts the old leader when fencing is off", () => {
		expect(
			evaluateFencedWrite({
				writeToken: 7,
				latestToken: 8,
				fencingEnabled: false,
			}).accepted,
		).toBe(true);
	});
});

describe("evaluateTopology", () => {
	it("stops single-leader writes when the leader node is down", () => {
		const result = evaluateTopology({
			topology: "single-leader",
			scenario: "node-down",
		});
		expect(result.writeAvailabilityPercent).toBe(0);
		expect(result.writeLatencyMs).toBeNull();
	});

	it("keeps multi-leader writes available at high conflict risk", () => {
		const result = evaluateTopology({
			topology: "multi-leader",
			scenario: "node-down",
		});
		expect(result.writeAvailabilityPercent).toBe(100);
		expect(result.conflictRisk).toBe("high");
	});

	it("keeps leaderless reads fresh with one node down", () => {
		const result = evaluateTopology({
			topology: "leaderless",
			scenario: "node-down",
		});
		expect(result.writeAvailabilityPercent).toBe(100);
		expect(result.readFreshnessPercent).toBe(100);
	});
});
