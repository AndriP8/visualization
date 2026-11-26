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
	createMergeJoinState,
	EMPLOYEES,
	type JoinRow,
	PROJECTS,
	SORTED_EMPLOYEES,
	SORTED_PROJECTS,
	stepMergeJoin,
} from "./join";
import { sortCost } from "./joinCost";

export function MergeJoinDemo() {
	const [sorted, setSorted] = useState(true);
	const [sortDone, setSortDone] = useState(true);
	const [state, setState] = useState(createMergeJoinState);

	const sortWork = sorted
		? 0
		: sortCost(EMPLOYEES.length) + sortCost(PROJECTS.length);
	const totalWork = sortWork + state.rowsExamined;
	const done = state.status === "done";
	const needsSort = !sorted && !sortDone;
	const last = done ? null : state.last;
	const leftRows = needsSort ? EMPLOYEES : SORTED_EMPLOYEES;
	const rightRows = needsSort ? PROJECTS : SORTED_PROJECTS;

	const reset = () => {
		setState(createMergeJoinState());
		setSortDone(sorted);
	};

	const step = () => {
		if (needsSort) {
			setSortDone(true);
			return;
		}
		setState((current) =>
			stepMergeJoin({
				state: current,
				left: SORTED_EMPLOYEES,
				right: SORTED_PROJECTS,
			}),
		);
	};

	const tableStates = ({
		rows,
		start,
		end,
		result,
		cursor,
	}: {
		rows: readonly JoinRow[];
		start: number;
		end: number;
		result: "match" | "left-first" | "right-first" | undefined;
		cursor: number;
	}): RowVisual[] =>
		rows.map((_, index) => {
			if (done) return index < cursor ? "done" : "idle";
			if (last && index >= start && index < end) {
				return result === "match" ? "matched" : "active";
			}
			if (index < cursor) return "done";
			return "idle";
		});

	const leftStates = tableStates({
		rows: SORTED_EMPLOYEES,
		start: last?.leftIndex ?? 0,
		end: last?.leftEnd ?? 0,
		result: last?.result,
		cursor: state.leftIndex,
	});
	const rightStates = tableStates({
		rows: SORTED_PROJECTS,
		start: last?.rightIndex ?? 0,
		end: last?.rightEnd ?? 0,
		result: last?.result,
		cursor: state.rightIndex,
	});
	const visibleLeftStates: RowVisual[] = needsSort
		? leftRows.map(() => "idle")
		: leftStates;
	const visibleRightStates: RowVisual[] = needsSort
		? rightRows.map(() => "idle")
		: rightStates;

	const leftMarkers = SORTED_EMPLOYEES.map((_, index) =>
		done || index !== state.leftIndex ? undefined : "i",
	);
	const rightMarkers = SORTED_PROJECTS.map((_, index) =>
		done || index !== state.rightIndex ? undefined : "j",
	);

	const nextAction = needsSort
		? `Sort inputs (${sortWork} rows)`
		: done
			? "Done"
			: "Step merge";

	return (
		<DemoSection
			title="Demo 3: Merge Join"
			description="Walk two sorted inputs with two pointers. Turn sorting off to see the sort work added before the merge."
		>
			<div className="flex flex-wrap items-center gap-3 mb-4">
				<label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer">
					<input
						type="checkbox"
						checked={sorted}
						onChange={(event) => {
							const nextSorted = event.target.checked;
							setSorted(nextSorted);
							setSortDone(nextSorted);
							setState(createMergeJoinState());
						}}
						className="accent-emerald-500"
					/>
					Inputs are sorted by{" "}
					<span className="font-mono text-zinc-300">dept_id</span>
				</label>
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
			</div>

			<div
				className={`mb-4 rounded-lg border px-3 py-2 text-xs ${
					needsSort
						? "border-amber-500/30 bg-amber-500/10 text-amber-200"
						: sorted
							? "border-teal-500/20 bg-teal-500/5 text-teal-200"
							: "border-teal-500/30 bg-teal-500/10 text-teal-200"
				}`}
			>
				{needsSort
					? `Inputs are unsorted. Sort both sides first: ${sortCost(EMPLOYEES.length)} + ${sortCost(PROJECTS.length)} = ${sortWork} rows of sort work (about n log₂ n per input).`
					: done
						? "Merge complete. Both pointers walked each input once."
						: sorted
							? "Both inputs arrive sorted, so no sort work is needed."
							: "Inputs sorted. The sort work is paid; the merge can start."}
			</div>

			<div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4">
				<JoinStat
					label="Merge work"
					value={state.rowsExamined}
					hint="rows walked"
				/>
				<JoinStat
					label="Sort work"
					value={sortWork}
					hint={sorted ? "inputs already sorted" : "added before merge"}
				/>
				<JoinStat label="Total rows examined" value={totalWork} />
			</div>

			<div className="grid gap-3 md:grid-cols-2">
				<JoinTable
					title={needsSort ? "employees (unsorted)" : "employees (sorted)"}
					rows={leftRows}
					states={visibleLeftStates}
					markers={needsSort ? undefined : leftMarkers}
					caption={
						needsSort
							? "The merge cannot start until this input is sorted by dept_id."
							: "Pointer i moves forward only."
					}
				/>
				<JoinTable
					title={needsSort ? "projects (unsorted)" : "projects (sorted)"}
					rows={rightRows}
					states={visibleRightStates}
					markers={needsSort ? undefined : rightMarkers}
					caption={
						needsSort
							? "The merge cannot start until this input is sorted by dept_id."
							: "Pointer j moves forward only."
					}
				/>
			</div>

			<div className="mt-3">
				<JoinResultList
					matches={state.matches}
					left={EMPLOYEES}
					right={PROJECTS}
				/>
			</div>

			<JoinTakeaway>
				Merge join reads each input once, so the walk costs 11 rows for these 6
				and 5 row tables. It only works because both sides are sorted by
				dept_id. Unsorted inputs add 33 rows of sort work before the first
				comparison.
			</JoinTakeaway>
		</DemoSection>
	);
}
