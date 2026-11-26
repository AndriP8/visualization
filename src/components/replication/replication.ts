export type ReplicationMode = "async" | "sync";
export type ReadPolicy = "leader" | "follower" | "time-based";
export type ReadTarget = "leader" | "follower";

export interface WriteEntry {
	id: number;
	value: string;
}

export interface FailoverInput {
	mode: ReplicationMode;
	leaderWrites: number;
	/** Offset of the promoted replica. Sync mode assumes it holds every acknowledged write. */
	promotedFollowerOffset: number;
	writesDuringOutage: number;
}

export interface FailoverResult {
	acknowledgedWrites: number;
	survivingWrites: number;
	lostWrites: number;
	unacknowledgedWrites: number;
	clientErrors: number;
	writeLatencyMs: number;
}

export interface ReadPolicyResult {
	stalePercent: number;
	latencyMs: number;
}

// One write every 500 ms is the reference traffic pattern for stale-read math.
export const WRITE_INTERVAL_MS = 500;
export const LEADER_READ_LATENCY_MS = 12;
export const FOLLOWER_READ_LATENCY_MS = 4;
export const ASYNC_WRITE_LATENCY_MS = 2;
export const SYNC_WRITE_LATENCY_MS = 12;

export function replicationLag(
	leaderOffset: number,
	followerOffset: number,
): number {
	return Math.max(0, leaderOffset - followerOffset);
}

export function advanceReplica(options: {
	followerOffset: number;
	leaderOffset: number;
	rate: number;
}): number {
	const { followerOffset, leaderOffset, rate } = options;
	return Math.max(
		followerOffset,
		Math.min(leaderOffset, followerOffset + Math.max(0, rate)),
	);
}

export function readReplicaValue(
	log: WriteEntry[],
	followerOffset: number,
): WriteEntry | null {
	if (followerOffset <= 0) return null;
	return log[followerOffset - 1] ?? null;
}

export function resolveReadTarget(options: {
	readYourWrites: boolean;
	policy: ReadPolicy;
	lagMs: number;
}): ReadTarget {
	const { readYourWrites, policy, lagMs } = options;
	if (readYourWrites || policy === "leader") return "leader";
	if (policy === "follower") return "follower";
	return lagMs >= WRITE_INTERVAL_MS ? "leader" : "follower";
}

export function evaluateReadPolicy(options: {
	policy: ReadPolicy;
	lagMs: number;
}): ReadPolicyResult {
	const lag = Math.max(0, options.lagMs);

	if (options.policy === "leader") {
		return { stalePercent: 0, latencyMs: LEADER_READ_LATENCY_MS };
	}

	if (options.policy === "follower") {
		return {
			stalePercent: Math.min(100, Math.round((lag / WRITE_INTERVAL_MS) * 100)),
			latencyMs: FOLLOWER_READ_LATENCY_MS,
		};
	}

	const followerShare = Math.min(1, Math.max(0, 1 - lag / WRITE_INTERVAL_MS));
	const latencyMs =
		followerShare * FOLLOWER_READ_LATENCY_MS +
		(1 - followerShare) * LEADER_READ_LATENCY_MS;

	return { stalePercent: 0, latencyMs: Math.round(latencyMs * 10) / 10 };
}

export function simulateFailover(options: FailoverInput): FailoverResult {
	const { mode, leaderWrites, promotedFollowerOffset, writesDuringOutage } =
		options;
	const survivingWrites = Math.min(
		leaderWrites,
		Math.max(0, promotedFollowerOffset),
	);

	if (mode === "async") {
		return {
			acknowledgedWrites: leaderWrites,
			survivingWrites,
			lostWrites: leaderWrites - survivingWrites,
			unacknowledgedWrites: 0,
			clientErrors: writesDuringOutage,
			writeLatencyMs: ASYNC_WRITE_LATENCY_MS,
		};
	}

	// Assumes the promoted replica holds every acknowledged write. Promoting a
	// lagging follower loses acknowledged writes even in sync mode.
	const unacknowledgedWrites = leaderWrites - survivingWrites;
	return {
		acknowledgedWrites: survivingWrites,
		survivingWrites,
		lostWrites: 0,
		unacknowledgedWrites,
		clientErrors: writesDuringOutage + unacknowledgedWrites,
		writeLatencyMs: SYNC_WRITE_LATENCY_MS,
	};
}

export const QUORUM_REPLICAS = ["A", "B", "C"] as const;
export const QUORUM_ACK_LATENCY_MS = 4;

export interface QuorumResult {
	writeSet: string[];
	readSet: string[];
	overlap: string[];
	guaranteed: boolean;
	writeLatencyMs: number;
	readLatencyMs: number;
}

function clampQuorum(value: number): number {
	return Math.min(QUORUM_REPLICAS.length, Math.max(1, Math.round(value)));
}

export function evaluateQuorum(options: {
	writeQuorum: number;
	readQuorum: number;
}): QuorumResult {
	const writeCount = clampQuorum(options.writeQuorum);
	const readCount = clampQuorum(options.readQuorum);
	const writeSet = QUORUM_REPLICAS.slice(0, writeCount);
	const readSet = QUORUM_REPLICAS.slice(QUORUM_REPLICAS.length - readCount);
	const overlap = writeSet.filter((replica) => readSet.includes(replica));

	return {
		writeSet: [...writeSet],
		readSet: [...readSet],
		overlap: [...overlap],
		guaranteed: writeCount + readCount > QUORUM_REPLICAS.length,
		writeLatencyMs: writeCount * QUORUM_ACK_LATENCY_MS,
		readLatencyMs: readCount * QUORUM_ACK_LATENCY_MS,
	};
}

export type FencedWriteReason = "accepted" | "stale-token";

export interface FencedWriteResult {
	accepted: boolean;
	reason: FencedWriteReason;
}

export function evaluateFencedWrite(options: {
	writeToken: number;
	latestToken: number;
	fencingEnabled: boolean;
}): FencedWriteResult {
	if (options.fencingEnabled && options.writeToken < options.latestToken) {
		return { accepted: false, reason: "stale-token" };
	}
	return { accepted: true, reason: "accepted" };
}

export type ReplicationTopology =
	| "single-leader"
	| "multi-leader"
	| "leaderless";
export type ClusterScenario = "healthy" | "node-down";
export type ConflictRisk = "none" | "medium" | "high";

export interface TopologyResult {
	topology: ReplicationTopology;
	writeAvailabilityPercent: number;
	readFreshnessPercent: number;
	conflictRisk: ConflictRisk;
	writeLatencyMs: number | null;
	readLatencyMs: number;
}

type TopologyMetrics = Omit<TopologyResult, "topology">;

const TOPOLOGY_RESULTS: Record<
	ClusterScenario,
	Record<ReplicationTopology, TopologyMetrics>
> = {
	healthy: {
		"single-leader": {
			writeAvailabilityPercent: 100,
			readFreshnessPercent: 100,
			conflictRisk: "none",
			writeLatencyMs: 2,
			readLatencyMs: 4,
		},
		"multi-leader": {
			writeAvailabilityPercent: 100,
			readFreshnessPercent: 90,
			conflictRisk: "high",
			writeLatencyMs: 4,
			readLatencyMs: 4,
		},
		leaderless: {
			writeAvailabilityPercent: 100,
			readFreshnessPercent: 100,
			conflictRisk: "medium",
			writeLatencyMs: 8,
			readLatencyMs: 8,
		},
	},
	"node-down": {
		"single-leader": {
			writeAvailabilityPercent: 0,
			readFreshnessPercent: 50,
			conflictRisk: "none",
			writeLatencyMs: null,
			readLatencyMs: 4,
		},
		"multi-leader": {
			writeAvailabilityPercent: 100,
			readFreshnessPercent: 70,
			conflictRisk: "high",
			writeLatencyMs: 4,
			readLatencyMs: 4,
		},
		leaderless: {
			writeAvailabilityPercent: 100,
			readFreshnessPercent: 100,
			conflictRisk: "medium",
			writeLatencyMs: 8,
			readLatencyMs: 8,
		},
	},
};

export function evaluateTopology(options: {
	topology: ReplicationTopology;
	scenario: ClusterScenario;
}): TopologyResult {
	return {
		topology: options.topology,
		...TOPOLOGY_RESULTS[options.scenario][options.topology],
	};
}
