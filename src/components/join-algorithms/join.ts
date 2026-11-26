export interface JoinRow {
	id: number;
	key: number;
	label: string;
	detail: string;
}

export interface JoinMatch {
	leftId: number;
	rightId: number;
	key: number;
}

// Two small tables joined on dept_id. Department 10 has duplicates on both
// sides, Di works in department 30 with no projects, and Echo is a project in
// department 35 with no employees.
export const EMPLOYEES: JoinRow[] = [
	{ id: 1, key: 10, label: "Ada", detail: "Engineering" },
	{ id: 2, key: 10, label: "Ben", detail: "Engineering" },
	{ id: 3, key: 20, label: "Cy", detail: "Sales" },
	{ id: 4, key: 30, label: "Di", detail: "Support" },
	{ id: 5, key: 10, label: "Eli", detail: "Engineering" },
	{ id: 6, key: 40, label: "Fa", detail: "Marketing" },
];

export const PROJECTS: JoinRow[] = [
	{ id: 101, key: 10, label: "Apollo", detail: "Engineering" },
	{ id: 102, key: 10, label: "Beacon", detail: "Engineering" },
	{ id: 103, key: 20, label: "Cobalt", detail: "Sales" },
	{ id: 104, key: 40, label: "Delta", detail: "Marketing" },
	{ id: 105, key: 35, label: "Echo", detail: "Operations" },
];

export const SORTED_EMPLOYEES = [...EMPLOYEES].sort(
	(a, b) => a.key - b.key || a.id - b.id,
);

export const SORTED_PROJECTS = [...PROJECTS].sort(
	(a, b) => a.key - b.key || a.id - b.id,
);

// ── Join types ──────────────────────────────────────────────────────────────

export type JoinType = "inner" | "left" | "right" | "full";

export interface JoinTypeRow {
	key: number;
	leftId: number | null;
	rightId: number | null;
}

interface JoinTypeRowsInput {
	left: readonly JoinRow[];
	right: readonly JoinRow[];
	type: JoinType;
}

export function joinTypeRows({
	left,
	right,
	type,
}: JoinTypeRowsInput): JoinTypeRow[] {
	const keys = [
		...new Set([...left.map((row) => row.key), ...right.map((row) => row.key)]),
	].sort((a, b) => a - b);
	const rows: JoinTypeRow[] = [];

	for (const key of keys) {
		const leftRows = left.filter((row) => row.key === key);
		const rightRows = right.filter((row) => row.key === key);

		if (leftRows.length > 0 && rightRows.length > 0) {
			for (const leftRow of leftRows) {
				for (const rightRow of rightRows) {
					rows.push({ key, leftId: leftRow.id, rightId: rightRow.id });
				}
			}
			continue;
		}

		if (leftRows.length > 0 && (type === "left" || type === "full")) {
			for (const leftRow of leftRows) {
				rows.push({ key, leftId: leftRow.id, rightId: null });
			}
		}

		if (rightRows.length > 0 && (type === "right" || type === "full")) {
			for (const rightRow of rightRows) {
				rows.push({ key, leftId: null, rightId: rightRow.id });
			}
		}
	}

	return rows;
}

// ── Nested loop join ────────────────────────────────────────────────────────

export interface NestedLoopLast {
	outerIndex: number;
	innerIndex: number;
	matched: boolean;
}

export interface NestedLoopState {
	status: "idle" | "running" | "done";
	outerIndex: number;
	innerIndex: number;
	rowsExamined: number;
	matches: JoinMatch[];
	last: NestedLoopLast | null;
}

export function createNestedLoopState(): NestedLoopState {
	return {
		status: "idle",
		outerIndex: 0,
		innerIndex: 0,
		rowsExamined: 0,
		matches: [],
		last: null,
	};
}

interface NestedLoopStepInput {
	state: NestedLoopState;
	outer: readonly JoinRow[];
	inner: readonly JoinRow[];
	useIndex: boolean;
}

export function stepNestedLoop({
	state,
	outer,
	inner,
	useIndex,
}: NestedLoopStepInput): NestedLoopState {
	if (state.status === "done") return state;
	if (outer.length === 0 || inner.length === 0) {
		return { ...state, status: "done" };
	}

	if (useIndex) {
		const outerRow = outer[state.outerIndex];
		if (!outerRow) return { ...state, status: "done" };

		const matchingRows = inner.filter((row) => row.key === outerRow.key);
		const nextOuter = state.outerIndex + 1;
		return {
			status: nextOuter >= outer.length ? "done" : "running",
			outerIndex: nextOuter,
			innerIndex: 0,
			rowsExamined: state.rowsExamined + 1,
			matches: [
				...state.matches,
				...matchingRows.map((innerRow) => ({
					leftId: outerRow.id,
					rightId: innerRow.id,
					key: outerRow.key,
				})),
			],
			last: {
				outerIndex: state.outerIndex,
				innerIndex: -1,
				matched: matchingRows.length > 0,
			},
		};
	}

	const outerRow = outer[state.outerIndex];
	const innerRow = inner[state.innerIndex];
	if (!outerRow || !innerRow) return { ...state, status: "done" };

	const matched = outerRow.key === innerRow.key;
	let nextOuter = state.outerIndex;
	let nextInner = state.innerIndex + 1;
	if (nextInner >= inner.length) {
		nextOuter += 1;
		nextInner = 0;
	}

	return {
		status: nextOuter >= outer.length ? "done" : "running",
		outerIndex: nextOuter,
		innerIndex: nextInner,
		rowsExamined: state.rowsExamined + 1,
		matches: matched
			? [
					...state.matches,
					{ leftId: outerRow.id, rightId: innerRow.id, key: outerRow.key },
				]
			: state.matches,
		last: {
			outerIndex: state.outerIndex,
			innerIndex: state.innerIndex,
			matched,
		},
	};
}

// ── Hash join ───────────────────────────────────────────────────────────────

export type BuildSide = "left" | "right";

export interface HashBucket {
	key: number;
	rowIds: number[];
}

export interface HashJoinLast {
	phase: "build" | "probe";
	rowId: number;
	key: number;
	matchedRows: number;
}

export interface HashJoinState {
	status: "idle" | "building" | "probing" | "done";
	buildIndex: number;
	probeIndex: number;
	rowsExamined: number;
	buckets: HashBucket[];
	matches: JoinMatch[];
	last: HashJoinLast | null;
}

export function createHashJoinState(): HashJoinState {
	return {
		status: "idle",
		buildIndex: 0,
		probeIndex: 0,
		rowsExamined: 0,
		buckets: [],
		matches: [],
		last: null,
	};
}

function addToBucket({
	buckets,
	key,
	rowId,
}: {
	buckets: HashBucket[];
	key: number;
	rowId: number;
}): HashBucket[] {
	const bucket = buckets.find((candidate) => candidate.key === key);
	if (!bucket) return [...buckets, { key, rowIds: [rowId] }];
	return buckets.map((candidate) =>
		candidate.key === key
			? { ...candidate, rowIds: [...candidate.rowIds, rowId] }
			: candidate,
	);
}

interface HashJoinStepInput {
	state: HashJoinState;
	left: readonly JoinRow[];
	right: readonly JoinRow[];
	buildSide: BuildSide;
}

export function stepHashJoin({
	state,
	left,
	right,
	buildSide,
}: HashJoinStepInput): HashJoinState {
	if (state.status === "done") return state;

	const buildRows = buildSide === "left" ? left : right;
	const probeRows = buildSide === "left" ? right : left;

	if (state.status === "idle" || state.status === "building") {
		const buildRow = buildRows[state.buildIndex];
		if (!buildRow) {
			return {
				...state,
				status: probeRows.length === 0 ? "done" : "probing",
			};
		}

		const nextBuild = state.buildIndex + 1;
		const buildFinished = nextBuild >= buildRows.length;
		return {
			status: buildFinished
				? probeRows.length === 0
					? "done"
					: "probing"
				: "building",
			buildIndex: nextBuild,
			probeIndex: state.probeIndex,
			rowsExamined: state.rowsExamined + 1,
			buckets: addToBucket({
				buckets: state.buckets,
				key: buildRow.key,
				rowId: buildRow.id,
			}),
			matches: state.matches,
			last: {
				phase: "build",
				rowId: buildRow.id,
				key: buildRow.key,
				matchedRows: 0,
			},
		};
	}

	const probeRow = probeRows[state.probeIndex];
	if (!probeRow) return { ...state, status: "done" };

	const bucket = state.buckets.find(
		(candidate) => candidate.key === probeRow.key,
	);
	const matchedBuildIds = bucket?.rowIds ?? [];
	const nextProbe = state.probeIndex + 1;

	return {
		status: nextProbe >= probeRows.length ? "done" : "probing",
		buildIndex: state.buildIndex,
		probeIndex: nextProbe,
		rowsExamined: state.rowsExamined + 1,
		buckets: state.buckets,
		matches: [
			...state.matches,
			...matchedBuildIds.map((buildId) =>
				buildSide === "left"
					? { leftId: buildId, rightId: probeRow.id, key: probeRow.key }
					: { leftId: probeRow.id, rightId: buildId, key: probeRow.key },
			),
		],
		last: {
			phase: "probe",
			rowId: probeRow.id,
			key: probeRow.key,
			matchedRows: matchedBuildIds.length,
		},
	};
}

// ── Merge join ──────────────────────────────────────────────────────────────

export interface MergeJoinLast {
	leftIndex: number;
	rightIndex: number;
	leftEnd: number;
	rightEnd: number;
	result: "match" | "left-first" | "right-first";
}

export interface MergeJoinState {
	status: "idle" | "walking" | "done";
	leftIndex: number;
	rightIndex: number;
	rowsExamined: number;
	matches: JoinMatch[];
	last: MergeJoinLast | null;
}

export function createMergeJoinState(): MergeJoinState {
	return {
		status: "idle",
		leftIndex: 0,
		rightIndex: 0,
		rowsExamined: 0,
		matches: [],
		last: null,
	};
}

interface MergeJoinStepInput {
	state: MergeJoinState;
	left: readonly JoinRow[];
	right: readonly JoinRow[];
}

// Both inputs must already be sorted by key.
export function stepMergeJoin({
	state,
	left,
	right,
}: MergeJoinStepInput): MergeJoinState {
	if (state.status === "done") return state;

	const leftRow = left[state.leftIndex];
	const rightRow = right[state.rightIndex];
	if (!leftRow || !rightRow) return { ...state, status: "done" };

	if (leftRow.key === rightRow.key) {
		let leftEnd = state.leftIndex;
		while (left[leftEnd]?.key === leftRow.key) leftEnd += 1;
		let rightEnd = state.rightIndex;
		while (right[rightEnd]?.key === rightRow.key) rightEnd += 1;

		const matches = [...state.matches];
		for (let leftIndex = state.leftIndex; leftIndex < leftEnd; leftIndex++) {
			for (
				let rightIndex = state.rightIndex;
				rightIndex < rightEnd;
				rightIndex++
			) {
				matches.push({
					leftId: left[leftIndex].id,
					rightId: right[rightIndex].id,
					key: leftRow.key,
				});
			}
		}

		return {
			status:
				leftEnd >= left.length || rightEnd >= right.length ? "done" : "walking",
			leftIndex: leftEnd,
			rightIndex: rightEnd,
			rowsExamined:
				state.rowsExamined +
				(leftEnd - state.leftIndex) +
				(rightEnd - state.rightIndex),
			matches,
			last: {
				leftIndex: state.leftIndex,
				rightIndex: state.rightIndex,
				leftEnd,
				rightEnd,
				result: "match",
			},
		};
	}

	if (leftRow.key < rightRow.key) {
		return {
			status: state.leftIndex + 1 >= left.length ? "done" : "walking",
			leftIndex: state.leftIndex + 1,
			rightIndex: state.rightIndex,
			rowsExamined: state.rowsExamined + 1,
			matches: state.matches,
			last: {
				leftIndex: state.leftIndex,
				rightIndex: state.rightIndex,
				leftEnd: state.leftIndex + 1,
				rightEnd: state.rightIndex + 1,
				result: "left-first",
			},
		};
	}

	return {
		status: state.rightIndex + 1 >= right.length ? "done" : "walking",
		leftIndex: state.leftIndex,
		rightIndex: state.rightIndex + 1,
		rowsExamined: state.rowsExamined + 1,
		matches: state.matches,
		last: {
			leftIndex: state.leftIndex,
			rightIndex: state.rightIndex,
			leftEnd: state.leftIndex + 1,
			rightEnd: state.rightIndex + 1,
			result: "right-first",
		},
	};
}
