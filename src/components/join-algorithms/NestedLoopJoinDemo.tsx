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
	createNestedLoopState,
	EMPLOYEES,
	PROJECTS,
	stepNestedLoop,
} from "./join";

export function NestedLoopJoinDemo() {
	const [useIndex, setUseIndex] = useState(false);
	const [state, setState] = useState(createNestedLoopState);

	const step = () => {
		setState((current) =>
			stepNestedLoop({
				state: current,
				outer: EMPLOYEES,
				inner: PROJECTS,
				useIndex,
			}),
		);
	};

	const finish = () => {
		setState((current) => {
			let next = current;
			for (let i = 0; i < 100 && next.status !== "done"; i++) {
				next = stepNestedLoop({
					state: next,
					outer: EMPLOYEES,
					inner: PROJECTS,
					useIndex,
				});
			}
			return next;
		});
	};

	const reset = () => setState(createNestedLoopState());
	const done = state.status === "done";
	const last = done ? null : state.last;
	const activeOuter = EMPLOYEES[last?.outerIndex ?? -1];

	const outerStates: RowVisual[] = EMPLOYEES.map((_, index) => {
		if (done) return "done";
		if (last && index === last.outerIndex) return "active";
		if (last && index < last.outerIndex) return "done";
		return "idle";
	});

	const innerStates: RowVisual[] = PROJECTS.map((row, index) => {
		if (done) {
			return state.matches.some((match) => match.rightId === row.id)
				? "matched"
				: "idle";
		}
		if (!last || !activeOuter) return "idle";
		if (useIndex) return row.key === activeOuter.key ? "matched" : "idle";
		if (index === last.innerIndex) return last.matched ? "matched" : "active";
		if (index < last.innerIndex) {
			return row.key === activeOuter.key ? "matched" : "dimmed";
		}
		return "idle";
	});

	return (
		<DemoSection
			title="Demo 1: Nested Loop Join"
			description="Step through each employee and the full projects scan. Turn on an index for dept_id and watch the inner scan shrink to one lookup."
		>
			<div className="flex flex-wrap items-center gap-3 mb-4">
				<label className="flex items-center gap-2 text-xs text-zinc-400 cursor-pointer">
					<input
						type="checkbox"
						checked={useIndex}
						onChange={(event) => {
							setUseIndex(event.target.checked);
							reset();
						}}
						className="accent-emerald-500"
					/>
					Index on{" "}
					<span className="font-mono text-zinc-300">projects.dept_id</span>
				</label>
				<button
					type="button"
					onClick={step}
					disabled={done}
					className="rounded-lg border border-emerald-500/30 bg-emerald-600/20 px-3 py-1.5 text-xs font-medium text-emerald-300 transition-colors hover:bg-emerald-600/30 disabled:cursor-not-allowed disabled:opacity-40"
				>
					Step
				</button>
				<button
					type="button"
					onClick={finish}
					disabled={done}
					className="rounded-lg border border-zinc-700 bg-zinc-800/60 px-3 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-40"
				>
					Run to end
				</button>
				<button
					type="button"
					onClick={reset}
					className="rounded-lg border border-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-400 transition-colors hover:text-zinc-200"
				>
					Reset
				</button>
				<span className="text-[10px] uppercase tracking-wide text-zinc-500">
					{done
						? "Done — the result is 8 rows"
						: useIndex
							? "One index lookup per outer row"
							: "Which inner row is being compared"}
				</span>
			</div>

			<div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-4">
				<JoinStat label="Rows examined" value={state.rowsExamined} />
				<JoinStat label="Result rows" value={state.matches.length} />
				<JoinStat
					label="Outer rows read"
					value={`${state.last ? state.last.outerIndex + 1 : 0} / ${EMPLOYEES.length}`}
				/>
			</div>

			<div className="grid gap-3 md:grid-cols-2">
				<JoinTable
					title="employees (outer)"
					rows={EMPLOYEES}
					states={outerStates}
					caption="Each row is read once."
				/>
				<JoinTable
					title="projects (inner)"
					rows={PROJECTS}
					states={innerStates}
					caption={
						useIndex
							? "The index returns matching rows without scanning the table."
							: "The scan restarts for every employee."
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
				{useIndex
					? "The index changes the work, not the answer. Each of the 6 employees does one lookup — counted as one row examined — so 6 instead of 30."
					: "Without an index, every employee compares against all 5 projects: 6 × 5 = 30 rows examined. The result stays 8 rows either way."}
			</JoinTakeaway>
		</DemoSection>
	);
}
