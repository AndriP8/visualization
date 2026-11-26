import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { HashJoinDemo } from "../components/join-algorithms/HashJoinDemo";
import { JoinCostComparisonDemo } from "../components/join-algorithms/JoinCostComparisonDemo";
import { JoinOrderDemo } from "../components/join-algorithms/JoinOrderDemo";
import { JoinTypesDemo } from "../components/join-algorithms/JoinTypesDemo";
import { MergeJoinDemo } from "../components/join-algorithms/MergeJoinDemo";
import { NestedLoopJoinDemo } from "../components/join-algorithms/NestedLoopJoinDemo";
import { PageHeader } from "../components/shared/PageHeader";

export const Route = createFileRoute("/join-algorithms")({
	component: JoinAlgorithmsPage,
});

function JoinAlgorithmsPage() {
	return (
		<div className="max-w-6xl mx-auto space-y-8">
			<PageHeader
				topic={{ label: "Database Internals", color: "emerald" }}
				title="Join Algorithms"
				subtitle="A join matches rows from two tables on a key. The database can do it row by row, with a hash table, or by walking two sorted lists."
				gradient={{ from: "emerald-400", to: "teal-400" }}
				explanation={{
					content: (
						<div className="space-y-2 text-sm text-zinc-300">
							<p>
								An inner join keeps only the pairs whose join key matches. The
								join key is the column both tables compare; in this page it is{" "}
								<span className="font-mono text-emerald-200">dept_id</span>.{" "}
								<span className="text-emerald-300 font-medium">
									Nested loop
								</span>
								,{" "}
								<span className="text-emerald-300 font-medium">hash join</span>,
								and{" "}
								<span className="text-emerald-300 font-medium">merge join</span>{" "}
								all return the same 8 matched rows. The work to find them is
								what changes.
							</p>
							<p>
								A nested loop rescans the inner table for every outer row. A
								hash join loads the smaller input into a hash table — the build
								side — then checks every row of the other input, the probe side,
								against it. A merge join walks two inputs sorted by the join key
								with two pointers; if the inputs are not sorted, the sort cost
								is part of the total. An index on the inner key makes nested
								loop cheap, unsorted inputs favor hash, and already-sorted
								inputs let merge skip the sort. Cost is counted in rows
								examined: one row read, one row compared, or one index lookup
								counts once.
							</p>
							<p className="text-zinc-400">
								A join type is a separate rule: an outer join keeps unmatched
								rows and pads the missing side with NULL, meaning no matching
								value.{" "}
								<span className="text-emerald-300 font-medium">Join order</span>{" "}
								is the order the planner combines tables; it changes the size of
								each intermediate result, the temporary rows produced between
								joins. The demos cover nested loop, hash join, merge join, join
								types, join order, and a cost comparison that mirrors EXPLAIN.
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
				<NestedLoopJoinDemo />
				<HashJoinDemo />
				<MergeJoinDemo />
				<JoinTypesDemo />
				<JoinOrderDemo />
				<JoinCostComparisonDemo />
			</motion.div>
		</div>
	);
}
