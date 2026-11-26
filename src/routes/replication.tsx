import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { ConsistencyTradeoffDemo } from "../components/replication/ConsistencyTradeoffDemo";
import { FailoverDemo } from "../components/replication/FailoverDemo";
import { QuorumReplicationDemo } from "../components/replication/QuorumReplicationDemo";
import { ReplicationLagDemo } from "../components/replication/ReplicationLagDemo";
import { SplitBrainDemo } from "../components/replication/SplitBrainDemo";
import { TopologyComparisonDemo } from "../components/replication/TopologyComparisonDemo";
import { PageHeader } from "../components/shared/PageHeader";

export const Route = createFileRoute("/replication")({
	component: ReplicationPage,
});

function ReplicationPage() {
	return (
		<div className="max-w-6xl mx-auto space-y-8">
			<PageHeader
				topic={{ label: "System Design", color: "blue" }}
				title="Replication & Failover"
				subtitle="Replication keeps copies of the same data on multiple machines. The hard part is deciding how much staleness and data loss you can tolerate."
				gradient={{ from: "blue-400", to: "cyan-400" }}
				explanation={{
					content: (
						<div className="space-y-2 text-sm text-zinc-300">
							<p>
								One database is both a single point of failure and a read
								bottleneck. If it goes down, writes stop. If every read hits it,
								it saturates.
							</p>
							<p>
								Replication copies the write log to other machines. The leader
								accepts writes, and followers (also called replicas) replay
								them.{" "}
								<span className="text-blue-300 font-medium">
									Replication lag
								</span>{" "}
								is how far a follower is behind. With asynchronous replication,
								the leader replies before followers apply the write: it is fast,
								but reads can be stale and{" "}
								<span className="text-blue-300 font-medium">failover</span> —
								promoting a follower when the leader dies — can lose recent
								writes. Synchronous replication waits for a follower, trading
								write latency for less data loss. Followers catch up eventually,
								so the system is eventually consistent: a read now may be stale.
								A <span className="text-blue-300 font-medium">quorum</span> is
								the minimum number of replicas that must acknowledge an
								operation. When the read quorum and write quorum overlap, every
								read set includes at least one replica that accepted the write,
								so the client can compare versions and return the newest. That
								is not linearizability.{" "}
								<span className="text-blue-300 font-medium">Split-brain</span>{" "}
								is two nodes both believing they are the leader; a fencing token
								is a monotonically increasing number that lets storage reject
								the old one. Multi-leader replication lets several nodes accept
								writes, while leaderless replication lets any replica accept a
								write and uses quorums to decide success.
							</p>
							<p className="text-zinc-400">
								The demos cover replication lag and read routing, quorum
								overlap, failover, split-brain and fencing, and single-leader,
								multi-leader, and leaderless topologies.
							</p>
						</div>
					),
				}}
			/>

			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				transition={{ delay: 0.2, duration: 0.4 }}
				className="space-y-8"
			>
				<ReplicationLagDemo />
				<ConsistencyTradeoffDemo />
				<QuorumReplicationDemo />
				<FailoverDemo />
				<SplitBrainDemo />
				<TopologyComparisonDemo />
			</motion.div>
		</div>
	);
}
