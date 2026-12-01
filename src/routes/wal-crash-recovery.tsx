import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { PageHeader } from "../components/shared/PageHeader";
import { CheckpointDemo } from "../components/wal-crash-recovery/CheckpointDemo";
import { DurabilityDemo } from "../components/wal-crash-recovery/DurabilityDemo";
import { GroupCommitDemo } from "../components/wal-crash-recovery/GroupCommitDemo";
import { OsCacheDemo } from "../components/wal-crash-recovery/OsCacheDemo";
import { WalReplayDemo } from "../components/wal-crash-recovery/WalReplayDemo";

export const Route = createFileRoute("/wal-crash-recovery")({
	component: WalCrashRecoveryPage,
});

function WalCrashRecoveryPage() {
	return (
		<div className="max-w-6xl mx-auto space-y-8">
			<PageHeader
				topic={{ label: "Database Internals", color: "emerald" }}
				title="WAL & Crash Recovery"
				subtitle="A database promises durability before it writes the data file. The write-ahead log is how it keeps that promise across a crash."
				gradient={{ from: "emerald-400", to: "cyan-400" }}
				explanation={{
					content: (
						<div className="space-y-2 text-sm text-zinc-300">
							<p>
								Durability means an acknowledged commit survives a crash.
								Writing data pages directly is slow, and a crash can leave a
								page half-written. A database instead appends each change to an
								append-only history called the{" "}
								<span className="text-emerald-300 font-medium">
									write-ahead log
								</span>{" "}
								(WAL), then applies the change to the data file later. Page
								checksums and full-page writes repair torn pages; this demo
								assumes whole records.
							</p>
							<p>
								A normal write copies bytes into the OS page cache, the
								operating system's in-memory copy of file data. It does not
								necessarily reach disk.{" "}
								<span className="text-emerald-300 font-medium">fsync</span>{" "}
								forces that buffered data to durable storage. A commit record is
								the WAL entry that marks a transaction complete, and the commit
								point is the moment that record is durable. On restart, recovery
								applies committed updates and discards transactions with no
								commit record. This is the simplified no-steal model:
								uncommitted pages are never written to the data file, so
								recovery only needs redo. A full ARIES engine redoes every
								logged change and then undoes the losers. A{" "}
								<span className="text-emerald-300 font-medium">checkpoint</span>{" "}
								flushes dirty pages and advances the recovery start, so earlier
								segments can be recycled or archived.
							</p>
							<p className="text-zinc-400">
								The demos below cover the commit point, the OS page cache, WAL
								replay, checkpoints, and group commit.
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
				<DurabilityDemo />
				<OsCacheDemo />
				<WalReplayDemo />
				<CheckpointDemo />
				<GroupCommitDemo />
			</motion.div>
		</div>
	);
}
