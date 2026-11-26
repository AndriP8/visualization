import { motion } from "motion/react";
import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import {
	JoinResultList,
	JoinStat,
	JoinTable,
	JoinTakeaway,
	type RowVisual,
} from "./JoinTable";
import {
	type BuildSide,
	createHashJoinState,
	EMPLOYEES,
	PROJECTS,
	stepHashJoin,
} from "./join";

export function HashJoinDemo() {
	const [buildSide, setBuildSide] = useState<BuildSide>("right");
	const [state, setState] = useState(createHashJoinState);

	const buildRows = buildSide === "left" ? EMPLOYEES : PROJECTS;
	const probeRows = buildSide === "left" ? PROJECTS : EMPLOYEES;
	const buildById = new Map(buildRows.map((row) => [row.id, row]));
	const buildDone = state.status === "probing" || state.status === "done";
	const done = state.status === "done";

	const reset = () => setState(createHashJoinState());

	const step = () => {
		setState((current) =>
			stepHashJoin({
				state: current,
				left: EMPLOYEES,
				right: PROJECTS,
				buildSide,
			}),
		);
	};

	const chooseBuildSide = (side: BuildSide) => {
		setBuildSide(side);
		reset();
	};

	const buildStates: RowVisual[] = buildRows.map((row, index) => {
		if (
			state.status === "building" &&
			state.last?.phase === "build" &&
			state.last.rowId === row.id
		) {
			return "active";
		}
		return index < state.buildIndex ? "done" : "idle";
	});

	const probeStates: RowVisual[] = probeRows.map((row, index) => {
		if (
			state.status === "probing" &&
			state.last?.phase === "probe" &&
			state.last.rowId === row.id
		) {
			return state.last.matchedRows > 0 ? "matched" : "active";
		}
		return index < state.probeIndex ? "done" : "idle";
	});

	const nextAction =
		state.status === "probing"
			? "Probe next row"
			: state.status === "done"
				? "Done"
				: "Build next row";

	return (
		<DemoSection
			title="Demo 2: Hash Join"
			description="Build a hash table on one input, then probe it with the other. Swap the build side and compare rows examined with the memory held."
		>
			<div className="flex flex-wrap items-center gap-3 mb-4">
				<span className="text-[10px] uppercase tracking-wide text-zinc-500">
					Build side
				</span>
				<button
					type="button"
					aria-pressed={buildSide === "right"}
					onClick={() => chooseBuildSide("right")}
					className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
						buildSide === "right"
							? "border-emerald-500/40 bg-emerald-600/20 text-emerald-300"
							: "border-zinc-800 text-zinc-400 hover:text-zinc-200"
					}`}
				>
					projects (5 rows)
				</button>
				<button
					type="button"
					aria-pressed={buildSide === "left"}
					onClick={() => chooseBuildSide("left")}
					className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
						buildSide === "left"
							? "border-emerald-500/40 bg-emerald-600/20 text-emerald-300"
							: "border-zinc-800 text-zinc-400 hover:text-zinc-200"
					}`}
				>
					employees (6 rows)
				</button>
			</div>

			<div className="flex flex-wrap items-center gap-3 mb-3">
				<button
					type="button"
					onClick={step}
					disabled={done}
					className="rounded-lg border border-emerald-500/30 bg-emerald-600/20 px-3 py-1.5 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-600/30 disabled:cursor-not-allowed disabled:opacity-40"
				>
					{nextAction}
				</button>
				<button
					type="button"
					onClick={reset}
					className="rounded-lg border border-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-200"
				>
					Reset
				</button>
				<p className="text-[10px] text-zinc-500">
					Build side = the table loaded into the hash table. Probe side = the
					table checked against it.
				</p>
			</div>

			<div className="flex flex-wrap gap-2 mb-4 text-[10px]">
				<span
					className={`rounded-full border px-2 py-1 ${
						state.status === "building"
							? "border-amber-500/40 bg-amber-500/10 text-amber-300"
							: buildDone
								? "border-teal-500/30 bg-teal-500/10 text-teal-300"
								: "border-zinc-800 text-zinc-500"
					}`}
				>
					1. Build {state.buildIndex}/{buildRows.length}
					{buildDone ? " ✓" : ""}
				</span>
				<span
					className={`rounded-full border px-2 py-1 ${
						state.status === "probing"
							? "border-amber-500/40 bg-amber-500/10 text-amber-300"
							: done
								? "border-teal-500/30 bg-teal-500/10 text-teal-300"
								: "border-zinc-800 text-zinc-500"
					}`}
				>
					2. Probe {state.probeIndex}/{probeRows.length}
					{done ? " ✓" : ""}
				</span>
			</div>

			<div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4">
				<JoinStat label="Rows examined" value={state.rowsExamined} />
				<JoinStat label="Result rows" value={state.matches.length} />
				<JoinStat
					label="Memory held"
					value={`${buildRows.length} rows`}
					hint={buildSide === "right" ? "smaller side" : "larger side"}
				/>
			</div>

			<div className="grid gap-3 md:grid-cols-2">
				<JoinTable
					title={
						buildSide === "right"
							? "projects (build side)"
							: "employees (build side)"
					}
					rows={buildRows}
					states={buildStates}
					caption="Each row is inserted into a hash bucket once."
				/>
				<JoinTable
					title={
						buildSide === "right"
							? "employees (probe side)"
							: "projects (probe side)"
					}
					rows={probeRows}
					states={probeStates}
					caption="Each row is hashed once and checked against its bucket."
				/>
			</div>

			<div className="mt-3 grid gap-3 md:grid-cols-2">
				<div className="rounded-xl border border-zinc-800 bg-zinc-950/50 p-3">
					<div className="flex items-center justify-between gap-2 mb-2">
						<h4 className="text-sm font-semibold text-zinc-200">Hash table</h4>
						<span className="text-[10px] font-mono text-zinc-500">
							{state.buckets.length} buckets
						</span>
					</div>
					{state.buckets.length === 0 ? (
						<p className="text-xs text-zinc-500">No buckets yet.</p>
					) : (
						<div className="space-y-1.5">
							{state.buckets.map((bucket) => (
								<motion.div
									layout
									key={bucket.key}
									className="flex flex-wrap items-center gap-1.5 rounded-md border border-zinc-800 bg-zinc-900/60 px-2 py-1.5"
								>
									<span className="font-mono text-[10px] text-emerald-400">
										key {bucket.key}
									</span>
									{bucket.rowIds.map((rowId) => (
										<span
											key={rowId}
											className="rounded border border-zinc-700/60 bg-zinc-800/60 px-1.5 py-0.5 text-[10px] text-zinc-300"
										>
											{buildById.get(rowId)?.label ?? "?"}
										</span>
									))}
								</motion.div>
							))}
						</div>
					)}
					<p className="mt-2 text-[10px] text-zinc-500">
						{buildSide === "right"
							? "Building the smaller side holds 5 rows in memory."
							: "Building the larger side holds 6 rows in memory; the smaller side would hold 5."}
					</p>
				</div>

				<JoinResultList
					matches={state.matches}
					left={EMPLOYEES}
					right={PROJECTS}
				/>
			</div>

			<JoinTakeaway>
				Both build choices read 11 rows: one pass to build, one to probe. Memory
				changes instead: 5 rows for projects, 6 for employees. Building the
				smaller side keeps the hash table small without changing the 8 result
				rows.
			</JoinTakeaway>
		</DemoSection>
	);
}
