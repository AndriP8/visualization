import { describe, expect, it } from "vitest";
import {
	type BuildSide,
	createHashJoinState,
	createMergeJoinState,
	createNestedLoopState,
	EMPLOYEES,
	type HashJoinState,
	type JoinRow,
	joinTypeRows,
	type MergeJoinState,
	type NestedLoopState,
	PROJECTS,
	SORTED_EMPLOYEES,
	SORTED_PROJECTS,
	stepHashJoin,
	stepMergeJoin,
	stepNestedLoop,
} from "./join";

function drainNestedLoop(useIndex: boolean): NestedLoopState {
	let state = createNestedLoopState();
	for (let i = 0; i < 100 && state.status !== "done"; i++) {
		state = stepNestedLoop({
			state,
			outer: EMPLOYEES,
			inner: PROJECTS,
			useIndex,
		});
	}
	return state;
}

function drainHashJoin(buildSide: BuildSide): HashJoinState {
	let state = createHashJoinState();
	for (let i = 0; i < 100 && state.status !== "done"; i++) {
		state = stepHashJoin({
			state,
			left: EMPLOYEES,
			right: PROJECTS,
			buildSide,
		});
	}
	return state;
}

function drainMergeJoin(
	left: readonly JoinRow[],
	right: readonly JoinRow[],
): MergeJoinState {
	let state = createMergeJoinState();
	for (let i = 0; i < 100 && state.status !== "done"; i++) {
		state = stepMergeJoin({ state, left, right });
	}
	return state;
}

const oneLeft: JoinRow[] = [{ id: 1, key: 1, label: "L", detail: "" }];
const oneRight: JoinRow[] = [{ id: 2, key: 2, label: "R", detail: "" }];
const duplicateLeft: JoinRow[] = [
	{ id: 1, key: 7, label: "L1", detail: "" },
	{ id: 2, key: 7, label: "L2", detail: "" },
];
const duplicateRight: JoinRow[] = [
	{ id: 11, key: 7, label: "R1", detail: "" },
	{ id: 12, key: 7, label: "R2", detail: "" },
];
const duplicateOuter: JoinRow[] = [
	...duplicateLeft,
	{ id: 3, key: 9, label: "L3", detail: "" },
];
const oneInner: JoinRow[] = [{ id: 21, key: 7, label: "R1", detail: "" }];

const algorithmRuns = [
	{
		name: "nested loop",
		run: (left: readonly JoinRow[], right: readonly JoinRow[]) => {
			let state = createNestedLoopState();
			for (let i = 0; i < 20 && state.status !== "done"; i++) {
				state = stepNestedLoop({
					state,
					outer: left,
					inner: right,
					useIndex: false,
				});
			}
			return state;
		},
	},
	{
		name: "hash join",
		run: (left: readonly JoinRow[], right: readonly JoinRow[]) => {
			let state = createHashJoinState();
			for (let i = 0; i < 20 && state.status !== "done"; i++) {
				state = stepHashJoin({ state, left, right, buildSide: "right" });
			}
			return state;
		},
	},
	{
		name: "merge join",
		run: drainMergeJoin,
	},
];

describe("nested loop join", () => {
	it("scans every inner row for every outer row", () => {
		const state = drainNestedLoop(false);

		expect(state.status).toBe("done");
		expect(state.rowsExamined).toBe(EMPLOYEES.length * PROJECTS.length);
		expect(state.matches).toHaveLength(8);
	});

	it("returns the same matches with an inner-key index", () => {
		const scanned = drainNestedLoop(false);
		const indexed = drainNestedLoop(true);

		expect(indexed.status).toBe("done");
		expect(indexed.rowsExamined).toBe(EMPLOYEES.length);
		expect(indexed.matches).toEqual(scanned.matches);
	});

	it("examines one row and returns no match when keys differ", () => {
		let state = createNestedLoopState();
		state = stepNestedLoop({
			state,
			outer: oneLeft,
			inner: oneRight,
			useIndex: false,
		});

		expect(state.rowsExamined).toBe(1);
		expect(state.matches).toHaveLength(0);
		expect(state.status).toBe("done");

		let indexed = createNestedLoopState();
		indexed = stepNestedLoop({
			state: indexed,
			outer: oneLeft,
			inner: oneRight,
			useIndex: true,
		});
		expect(indexed.rowsExamined).toBe(1);
		expect(indexed.matches).toHaveLength(0);
	});

	it("emits the cross product for duplicate keys", () => {
		let scanned = createNestedLoopState();
		for (let i = 0; i < 10 && scanned.status !== "done"; i++) {
			scanned = stepNestedLoop({
				state: scanned,
				outer: duplicateLeft,
				inner: duplicateRight,
				useIndex: false,
			});
		}
		expect(scanned.rowsExamined).toBe(4);
		expect(scanned.matches).toHaveLength(4);

		let indexed = createNestedLoopState();
		for (let i = 0; i < 5 && indexed.status !== "done"; i++) {
			indexed = stepNestedLoop({
				state: indexed,
				outer: duplicateLeft,
				inner: duplicateRight,
				useIndex: true,
			});
		}

		expect(indexed.matches).toHaveLength(4);
		expect(indexed.rowsExamined).toBe(2);
	});
});

describe("hash join", () => {
	it("builds the right side and probes with the left side", () => {
		const state = drainHashJoin("right");

		expect(state.status).toBe("done");
		expect(state.rowsExamined).toBe(EMPLOYEES.length + PROJECTS.length);
		expect(state.matches).toHaveLength(8);
		expect(state.buckets).toHaveLength(4);
		expect(
			state.buckets.find((bucket) => bucket.key === 10)?.rowIds,
		).toHaveLength(2);
	});

	it("builds the left side without changing the result", () => {
		const rightBuild = drainHashJoin("right");
		const leftBuild = drainHashJoin("left");
		const ordered = (matches: typeof rightBuild.matches) =>
			[...matches].sort((a, b) => a.leftId - b.leftId || a.rightId - b.rightId);

		expect(ordered(leftBuild.matches)).toEqual(ordered(rightBuild.matches));
		expect(leftBuild.rowsExamined).toBe(11);
		expect(
			leftBuild.buckets.find((bucket) => bucket.key === 10)?.rowIds,
		).toHaveLength(3);
	});

	it("keeps left and right orientation when the build side flips", () => {
		const leftBuild = drainHashJoin("left");
		const rightBuild = drainHashJoin("right");

		expect(leftBuild.matches[0]).toEqual({
			leftId: 1,
			rightId: 101,
			key: 10,
		});
		expect(rightBuild.matches[0]).toEqual({
			leftId: 1,
			rightId: 101,
			key: 10,
		});
	});

	it("returns no match when no bucket key matches", () => {
		let state = createHashJoinState();
		for (let i = 0; i < 5 && state.status !== "done"; i++) {
			state = stepHashJoin({
				state,
				left: oneLeft,
				right: oneRight,
				buildSide: "right",
			});
		}

		expect(state.rowsExamined).toBe(2);
		expect(state.matches).toHaveLength(0);
	});

	it("emits every pair when the build bucket has duplicates", () => {
		let state = createHashJoinState();
		for (let i = 0; i < 10 && state.status !== "done"; i++) {
			state = stepHashJoin({
				state,
				left: duplicateLeft,
				right: duplicateRight,
				buildSide: "right",
			});
		}

		expect(state.rowsExamined).toBe(4);
		expect(state.matches).toHaveLength(4);
	});
});

describe("merge join", () => {
	it("walks both sorted inputs once", () => {
		const state = drainMergeJoin(SORTED_EMPLOYEES, SORTED_PROJECTS);

		expect(state.status).toBe("done");
		expect(state.rowsExamined).toBe(
			SORTED_EMPLOYEES.length + SORTED_PROJECTS.length,
		);
		expect(state.matches).toHaveLength(8);
	});

	it("produces the same pairs as a nested loop", () => {
		const merge = drainMergeJoin(SORTED_EMPLOYEES, SORTED_PROJECTS);
		const nestedLoop = drainNestedLoop(false);

		const pairKey = (match: { leftId: number; rightId: number }) =>
			`${match.leftId}-${match.rightId}`;
		expect(merge.matches.map(pairKey).sort()).toEqual(
			nestedLoop.matches.map(pairKey).sort(),
		);
	});

	it("returns no match and stops when one key is behind", () => {
		const state = drainMergeJoin(oneLeft, oneRight);

		expect(state.status).toBe("done");
		expect(state.rowsExamined).toBe(1);
		expect(state.matches).toHaveLength(0);
	});

	it("emits every pair for duplicate keys", () => {
		const state = drainMergeJoin(duplicateLeft, duplicateRight);

		expect(state.matches).toHaveLength(4);
		expect(state.rowsExamined).toBe(4);
	});
});

describe("join types", () => {
	it("inner keeps only matched pairs", () => {
		const rows = joinTypeRows({
			left: EMPLOYEES,
			right: PROJECTS,
			type: "inner",
		});

		expect(rows).toHaveLength(8);
		expect(rows.every((row) => row.leftId !== null)).toBe(true);
		expect(rows.every((row) => row.rightId !== null)).toBe(true);
	});

	it("left pads an unmatched employee with NULL project", () => {
		const rows = joinTypeRows({
			left: EMPLOYEES,
			right: PROJECTS,
			type: "left",
		});

		expect(rows).toHaveLength(9);
		expect(rows.find((row) => row.leftId === 4)).toEqual({
			key: 30,
			leftId: 4,
			rightId: null,
		});
	});

	it("right pads an unmatched project with NULL employee", () => {
		const rows = joinTypeRows({
			left: EMPLOYEES,
			right: PROJECTS,
			type: "right",
		});

		expect(rows).toHaveLength(9);
		expect(rows.find((row) => row.rightId === 105)).toEqual({
			key: 35,
			leftId: null,
			rightId: 105,
		});
	});

	it("full keeps unmatched rows from both sides", () => {
		const rows = joinTypeRows({
			left: EMPLOYEES,
			right: PROJECTS,
			type: "full",
		});

		expect(rows).toHaveLength(10);
		expect(rows.filter((row) => row.leftId === null)).toHaveLength(1);
		expect(rows.filter((row) => row.rightId === null)).toHaveLength(1);
	});

	it("returns NULL-padded rows when nothing matches", () => {
		expect(
			joinTypeRows({ left: oneLeft, right: oneRight, type: "inner" }),
		).toHaveLength(0);
		expect(
			joinTypeRows({ left: oneLeft, right: oneRight, type: "left" }),
		).toEqual([{ key: 1, leftId: 1, rightId: null }]);
		expect(
			joinTypeRows({ left: oneLeft, right: oneRight, type: "right" }),
		).toEqual([{ key: 2, leftId: null, rightId: 2 }]);
		expect(
			joinTypeRows({ left: oneLeft, right: oneRight, type: "full" }),
		).toHaveLength(2);
	});

	it("emits every duplicate pair for an inner join", () => {
		const rows = joinTypeRows({
			left: duplicateLeft,
			right: duplicateRight,
			type: "inner",
		});

		expect(rows).toHaveLength(4);
	});
});

describe("empty inputs", () => {
	it.each(algorithmRuns)("$name returns no matches for an empty left table", ({
		run,
	}) => {
		const state = run([], PROJECTS);

		expect(state.status).toBe("done");
		expect(state.matches).toHaveLength(0);
	});

	it.each(algorithmRuns)("$name returns no matches for an empty right table", ({
		run,
	}) => {
		const state = run(EMPLOYEES, []);

		expect(state.status).toBe("done");
		expect(state.matches).toHaveLength(0);
	});
});

describe("duplicate outer keys", () => {
	it.each([
		{ type: "inner", rows: 2, padded: 0 },
		{ type: "left", rows: 3, padded: 1 },
		{ type: "right", rows: 2, padded: 0 },
		{ type: "full", rows: 3, padded: 1 },
	] as const)("emits every outer duplicate pair for a $type join", ({
		type,
		rows,
		padded,
	}) => {
		const result = joinTypeRows({
			left: duplicateOuter,
			right: oneInner,
			type,
		});

		expect(result).toHaveLength(rows);
		expect(result.filter((row) => row.rightId === null)).toHaveLength(padded);
	});
});
