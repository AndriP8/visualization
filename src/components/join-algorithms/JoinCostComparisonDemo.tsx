import { motion } from "motion/react";
import { useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import { formatRows, JoinTakeaway } from "./JoinTable";
import { estimateJoinCost, type JoinAlgorithm } from "./joinCost";

const QUERY = `SELECT e.name, p.name
FROM employees e
JOIN projects p ON e.dept_id = p.dept_id;`;

export function JoinCostComparisonDemo() {
	const [leftRows, setLeftRows] = useState(6);
	const [rightRows, setRightRows] = useState(5);
	const [hasInnerIndex, setHasInnerIndex] = useState(false);
	const [sortedInputs, setSortedInputs] = useState(false);

	const estimate = estimateJoinCost({
		leftRows,
		rightRows,
		hasInnerIndex,
		sortedInputs,
	});
	const maxCost = Math.max(estimate.nestedLoop, estimate.hash, estimate.merge);
	const tied = estimate.winners.length > 1;
	const smallerTable =
		estimate.hashBuildRows === rightRows ? "projects" : "employees";
	const singleRowSide =
		leftRows === 1 && rightRows === 1
			? "one side is a single row"
			: leftRows === 1
				? "the employees table is a single row"
				: "the projects table is a single row";

	const algorithms: Array<{
		id: JoinAlgorithm;
		name: string;
		detail: string;
		cost: number;
	}> = [
		{
			id: "nested-loop",
			name: "Nested loop",
			detail: hasInnerIndex
				? `${formatRows(leftRows)} outer rows × 1 index lookup`
				: `${formatRows(leftRows)} outer rows × ${formatRows(rightRows)} inner rows`,
			cost: estimate.nestedLoop,
		},
		{
			id: "hash",
			name: "Hash join",
			detail: `build ${formatRows(estimate.hashBuildRows)} + probe ${formatRows(leftRows + rightRows - estimate.hashBuildRows)}`,
			cost: estimate.hash,
		},
		{
			id: "merge",
			name: "Merge join",
			detail: sortedInputs
				? `${formatRows(leftRows)} + ${formatRows(rightRows)} rows walked`
				: `${formatRows(leftRows)} + ${formatRows(rightRows)} rows + ${formatRows(estimate.sortWork)} sort`,
			cost: estimate.merge,
		},
	];

	const verdict = match(estimate.winners)
		.when(
			(winners) => winners.length === 3,
			() =>
				`All three tie at ${formatRows(estimate.nestedLoop)} rows examined. The planner breaks the tie with memory, sortedness, and its row estimates.`,
		)
		.when(
			(winners) => winners.length === 2 && winners.includes("nested-loop"),
			() =>
				hasInnerIndex
					? `Nested loop and hash tie at ${formatRows(estimate.hash)} rows examined. Hash needs a ${formatRows(estimate.hashBuildRows)}-row hash table; nested loop uses the inner index.`
					: `Nested loop and hash tie at ${formatRows(estimate.hash)} rows examined. Hash needs a ${formatRows(estimate.hashBuildRows)}-row hash table; nested loop scans the inner table.`,
		)
		.when(
			(winners) => winners.includes("nested-loop"),
			() =>
				hasInnerIndex
					? `Nested loop is cheapest: ${formatRows(leftRows)} outer rows × one index lookup = ${formatRows(estimate.nestedLoop)} rows examined.`
					: `Nested loop wins because ${singleRowSide}: ${formatRows(estimate.nestedLoop)} rows examined, less than hash's ${formatRows(estimate.hash)}.`,
		)
		.when(
			(winners) => winners.includes("merge"),
			() =>
				`Hash and merge tie at ${formatRows(estimate.hash)} rows examined. Hash holds ${formatRows(estimate.hashBuildRows)} rows in memory; merge pays no sort cost because the inputs are already sorted.`,
		)
		.otherwise(
			() =>
				`Hash join wins at ${formatRows(estimate.hash)} rows examined: one pass to build a ${formatRows(estimate.hashBuildRows)}-row hash table, one pass to probe it.`,
		);

	const plan = match(estimate.winners)
		.when(
			(winners) => winners.length === 3,
			() => ({
				node: "Nested Loop, Hash Join, or Merge Join",
				detail: "All examine the same rows; the planner breaks the tie.",
			}),
		)
		.when(
			(winners) => winners.length === 2 && winners.includes("nested-loop"),
			() => ({
				node: "Nested Loop or Hash Join",
				detail: "Same rows examined; memory and the index decide.",
			}),
		)
		.when(
			(winners) => winners.includes("nested-loop"),
			() => ({
				node: "Nested Loop",
				detail: hasInnerIndex
					? "Inner side: Index Scan on projects.dept_id"
					: "Inner side: Seq Scan on projects",
			}),
		)
		.when(
			(winners) => winners.includes("merge"),
			() => ({
				node: "Hash Join or Merge Join",
				detail:
					"Same rows examined; the planner weighs memory against sorted input.",
			}),
		)
		.otherwise(() => ({
			node: "Hash Join",
			detail: `Hash node builds on ${smallerTable} (${formatRows(estimate.hashBuildRows)} rows)`,
		}));

	return (
		<DemoSection
			title="Demo 6: Cost Comparison"
			description="Move the row counts and toggle an index or sorted inputs. The algorithm with the fewest rows examined is the one a planner is most likely to choose."
		>
			<div className="grid gap-4 sm:grid-cols-2 mb-4">
				<div>
					<div className="mb-1 flex items-center justify-between gap-2">
						<label htmlFor="join-left-rows" className="text-xs text-zinc-400">
							Employees rows
						</label>
						<span className="font-mono text-xs text-emerald-300">
							{formatRows(leftRows)}
						</span>
					</div>
					<input
						id="join-left-rows"
						type="range"
						min={1}
						max={1000}
						value={leftRows}
						onChange={(event) => setLeftRows(Number(event.target.value))}
						className="w-full accent-emerald-500"
					/>
				</div>
				<div>
					<div className="mb-1 flex items-center justify-between gap-2">
						<label htmlFor="join-right-rows" className="text-xs text-zinc-400">
							Projects rows
						</label>
						<span className="font-mono text-xs text-emerald-300">
							{formatRows(rightRows)}
						</span>
					</div>
					<input
						id="join-right-rows"
						type="range"
						min={1}
						max={1000}
						value={rightRows}
						onChange={(event) => setRightRows(Number(event.target.value))}
						className="w-full accent-emerald-500"
					/>
				</div>
				<label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer">
					<input
						type="checkbox"
						checked={hasInnerIndex}
						onChange={(event) => setHasInnerIndex(event.target.checked)}
						className="accent-emerald-500"
					/>
					Index on{" "}
					<span className="font-mono text-zinc-300">projects.dept_id</span>
				</label>
				<label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer">
					<input
						type="checkbox"
						checked={sortedInputs}
						onChange={(event) => setSortedInputs(event.target.checked)}
						className="accent-emerald-500"
					/>
					Inputs are already sorted
				</label>
			</div>

			<div className="space-y-3">
				{algorithms.map((algorithm) => {
					const winner = estimate.winners.includes(algorithm.id);
					return (
						<div
							key={algorithm.id}
							className={`rounded-xl border p-3 transition-colors ${
								winner
									? "border-emerald-500/40 bg-emerald-500/5"
									: "border-zinc-800 bg-zinc-950/40"
							}`}
						>
							<div className="flex flex-wrap items-baseline justify-between gap-2">
								<div>
									<span className="text-sm font-semibold text-zinc-200">
										{algorithm.name}
									</span>
									<p className="text-[10px] text-zinc-500">
										{algorithm.detail}
									</p>
								</div>
								<div className="flex items-center gap-2">
									{winner && (
										<span
											data-testid={`winner-${algorithm.id}`}
											className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-300"
										>
											{tied ? "Tied" : "Fewest rows"}
										</span>
									)}
									<span
										data-testid={`cost-${algorithm.id}`}
										className="font-mono text-lg font-semibold text-zinc-100"
									>
										{formatRows(algorithm.cost)}
									</span>
								</div>
							</div>
							<div className="mt-2 h-2 overflow-hidden rounded-full bg-zinc-800">
								<motion.div
									animate={{
										width: `${Math.max(2, (algorithm.cost / maxCost) * 100)}%`,
									}}
									transition={{ duration: 0.2 }}
									className={`h-full rounded-full ${
										winner
											? "bg-emerald-400 text-on-accent"
											: "bg-zinc-600 text-on-accent"
									}`}
								/>
							</div>
							<p className="mt-1 text-[10px] text-zinc-500">rows examined</p>
						</div>
					);
				})}
			</div>

			<div className="mt-4 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs leading-relaxed text-zinc-300">
				{verdict}
			</div>

			<div className="mt-3 grid gap-3 md:grid-cols-2">
				<div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-3">
					<p className="text-[10px] uppercase tracking-wide text-zinc-500">
						Likely EXPLAIN node
					</p>
					<p className="mt-1 font-mono text-sm text-emerald-300">{plan.node}</p>
					<p className="mt-1 text-xs text-zinc-400">{plan.detail}</p>
					<p className="mt-2 text-[10px] text-zinc-500">
						A real planner also weighs row estimates, memory, and disk reads.
					</p>
				</div>
				<div>
					<ShikiCode
						language="sql"
						code={QUERY}
						showLineNumbers={false}
						className="text-[10px]"
					/>
				</div>
			</div>

			<div className="mt-3 grid gap-1 rounded-lg border border-zinc-800 bg-zinc-950/50 p-3 text-[10px] text-zinc-500">
				<p>
					<strong className="text-zinc-400">Nested loop:</strong> outer rows ×
					inner rows, or one index lookup per outer row.
				</p>
				<p>
					<strong className="text-zinc-400">Hash:</strong> build rows + probe
					rows; memory holds the build side.
				</p>
				<p>
					<strong className="text-zinc-400">Merge:</strong> left rows + right
					rows, plus sort work (about n log₂ n per unsorted input).
				</p>
			</div>

			<JoinTakeaway>
				All three algorithms return the same rows. The winner is whichever
				examines the fewest rows under the current inputs. In EXPLAIN, that
				choice appears as a Nested Loop, Hash Join, or Merge Join node.
			</JoinTakeaway>
		</DemoSection>
	);
}
