import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { DataLoaderDemo } from "../components/n-plus-one/DataLoaderDemo";
import { JoinVsBatchDemo } from "../components/n-plus-one/JoinVsBatchDemo";
import { NestedNPlusOneDemo } from "../components/n-plus-one/NestedNPlusOneDemo";
import { NPlusOneDemo } from "../components/n-plus-one/NPlusOneDemo";
import { QueryLogDetectorDemo } from "../components/n-plus-one/QueryLogDetectorDemo";
import { PageHeader } from "../components/shared/PageHeader";

export const Route = createFileRoute("/n-plus-one")({
	component: NPlusOnePage,
});

function NPlusOnePage() {
	return (
		<div className="max-w-6xl mx-auto space-y-8">
			<PageHeader
				topic={{ label: "Database Internals", color: "emerald" }}
				title="N+1 Queries"
				subtitle="One query loads a list, then one query runs for every row. The fix is to fetch the related rows with a join or a batched query."
				gradient={{ from: "emerald-400", to: "teal-400" }}
				explanation={{
					content: (
						<div className="space-y-2 text-sm text-zinc-300">
							<p>
								Loading 100 posts and then 100 authors is{" "}
								<span className="text-emerald-300 font-medium">N+1</span>: one
								query for the list plus one query per item. That is 101 round
								trips, and every one pays network and scheduling cost even when
								the query itself is fast. It usually comes from an ORM lazy
								relation, a GraphQL field resolver, or a serializer loop. Repeat
								the pattern for a relationship of a relationship and the same
								bug becomes nested N+1, where the query count multiplies at each
								level.
							</p>
							<p>
								<span className="text-teal-300 font-medium">Eager loading</span>{" "}
								fetches related rows in the same query or a fixed number of
								queries.{" "}
								<span className="text-teal-300 font-medium">Batching</span>{" "}
								collects keys and sends one query for the set.{" "}
								<span className="text-emerald-300 font-medium">DataLoader</span>{" "}
								is a request-scoped batching and caching helper: it groups loads
								issued in the same tick and caches results for the rest of the
								request. A join avoids extra round trips but repeats parent
								columns; batching keeps result sets separate and cacheable.
							</p>
							<p className="text-zinc-400">
								The demos below cover flat N+1, nested N+1, eager loading,
								DataLoader batching and a custom delay, the join-versus-batch
								trade-off, and a query-log detector that finds repeated shapes.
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
				<NPlusOneDemo />
				<NestedNPlusOneDemo />
				<DataLoaderDemo />
				<JoinVsBatchDemo />
				<QueryLogDetectorDemo />
			</motion.div>
		</div>
	);
}
