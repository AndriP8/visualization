export type TimelineStageId =
	| "html"
	| "paint"
	| "js-download"
	| "js-parse"
	| "hydrated";

export interface TimelineStage {
	id: TimelineStageId;
	label: string;
	detail: string;
	atMs: number;
}

export const TIMELINE_STAGES: readonly TimelineStage[] = [
	{
		id: "html",
		label: "HTML arrives",
		detail: "The server HTML reached the browser. Nothing is painted yet.",
		atMs: 0,
	},
	{
		id: "paint",
		label: "First paint",
		detail: "The page is visible. No event handler is attached yet.",
		atMs: 400,
	},
	{
		id: "js-download",
		label: "JS downloaded",
		detail: "The bundle reached the browser. It still has to be parsed.",
		atMs: 900,
	},
	{
		id: "js-parse",
		label: "JS parsed",
		detail: "The browser compiled the bundle. Hydration has not run yet.",
		atMs: 1400,
	},
	{
		id: "hydrated",
		label: "Hydrated (hydration complete)",
		detail: "Handlers and state are attached to the server HTML.",
		atMs: 1800,
	},
];

export function getHydrationMs(): number {
	const hydrated = TIMELINE_STAGES.find((stage) => stage.id === "hydrated");
	return hydrated?.atMs ?? Number.POSITIVE_INFINITY;
}

export function canRespond(stage: TimelineStage): boolean {
	return stage.id === "hydrated";
}

export function nextStageIndex(index: number): number {
	return Math.min(index + 1, TIMELINE_STAGES.length - 1);
}

export type ReplayEvent = "click" | "pointermove";

export interface ReplayState {
	hydrated: boolean;
	count: number;
	queued: ReplayEvent[];
	lost: number;
	replayed: number;
}

export function createReplayState(): ReplayState {
	return { hydrated: false, count: 0, queued: [], lost: 0, replayed: 0 };
}

function isReplayable(event: ReplayEvent): boolean {
	return event === "click";
}

export function recordEvent(
	state: ReplayState,
	input: { event: ReplayEvent; replayEnabled: boolean },
): ReplayState {
	if (state.hydrated) {
		return input.event === "click"
			? { ...state, count: state.count + 1 }
			: state;
	}

	if (input.replayEnabled && isReplayable(input.event)) {
		return { ...state, queued: [...state.queued, input.event] };
	}

	return { ...state, lost: state.lost + 1 };
}

export function completeHydration(state: ReplayState): ReplayState {
	if (state.hydrated) return state;

	const replayed = state.queued.filter(isReplayable).length;
	return {
		...state,
		hydrated: true,
		count: state.count + replayed,
		queued: [],
		replayed: state.replayed + replayed,
	};
}

export type MismatchScenario = "deterministic" | "clock" | "random";

export interface MismatchResult {
	fixed: boolean;
	serverValue: string;
	clientFirstRender: string;
	clientAfterMount: string;
	divergent: boolean;
	warning: boolean;
	clientRendered: boolean;
	flash: boolean;
}

const MISMATCH_VALUES: Record<
	MismatchScenario,
	{ server: string; client: string }
> = {
	deterministic: { server: "12:00:00", client: "12:00:00" },
	clock: { server: "12:00:00", client: "12:00:03" },
	random: { server: "0.482", client: "0.917" },
};

export function buildMismatch(input: {
	scenario: MismatchScenario;
	fixed: boolean;
}): MismatchResult {
	const values = MISMATCH_VALUES[input.scenario];
	const divergent = values.server !== values.client;
	const patch = divergent && !input.fixed;

	return {
		fixed: input.fixed,
		serverValue: values.server,
		clientFirstRender: input.fixed ? values.server : values.client,
		clientAfterMount: values.client,
		divergent,
		warning: patch,
		clientRendered: patch,
		flash: patch,
	};
}

export type IslandMode = "full" | "islands";
export type IslandRegionId = "article" | "search" | "comments";

interface IslandRegionCost {
	id: IslandRegionId;
	label: string;
	description: string;
	jsKb: number;
	workMs: number;
	interactive: boolean;
}

export interface IslandRegion extends IslandRegionCost {
	hydrated: boolean;
	interactiveAtMs: number | null;
}

export interface IslandPlan {
	mode: IslandMode;
	regions: IslandRegion[];
	totalJsKb: number;
	totalWorkMs: number;
}

const ISLAND_REGIONS: readonly IslandRegionCost[] = [
	{
		id: "article",
		label: "Static article",
		description: "Text and images. No clicks, no state.",
		jsKb: 8,
		workMs: 6,
		interactive: false,
	},
	{
		id: "search",
		label: "Search box",
		description: "Filters the article as the user types.",
		jsKb: 12,
		workMs: 8,
		interactive: true,
	},
	{
		id: "comments",
		label: "Comments widget",
		description: "Loads, posts, and likes comments.",
		jsKb: 28,
		workMs: 16,
		interactive: true,
	},
];

export function buildIslandPlan(mode: IslandMode): IslandPlan {
	let cursor = 0;
	const regions = ISLAND_REGIONS.map((region) => {
		const hydrated = mode === "full" || region.interactive;
		if (!hydrated) {
			return {
				...region,
				jsKb: 0,
				workMs: 0,
				hydrated,
				interactiveAtMs: null,
			};
		}

		cursor += region.workMs;
		return { ...region, hydrated, interactiveAtMs: cursor };
	});

	return {
		mode,
		regions,
		totalJsKb: regions.reduce((sum, region) => sum + region.jsKb, 0),
		totalWorkMs: cursor,
	};
}

export type BoundaryMode = "full" | "selective";
export type BoundaryId = "search" | "comments";

interface BoundaryCost {
	id: BoundaryId;
	label: string;
	costMs: number;
	priority: number;
	treeOrder: number;
}

export interface BoundaryStep extends BoundaryCost {
	interactiveAtMs: number;
}

export interface BoundaryPlan {
	mode: BoundaryMode;
	boundaries: BoundaryStep[];
	searchInteractiveAtMs: number;
	commentsInteractiveAtMs: number;
	totalMs: number;
}

const BOUNDARIES: readonly BoundaryCost[] = [
	{
		id: "comments",
		label: "Comments widget",
		costMs: 40,
		priority: 2,
		treeOrder: 1,
	},
	{
		id: "search",
		label: "Search box",
		costMs: 8,
		priority: 1,
		treeOrder: 2,
	},
];

export function buildBoundaryPlan(mode: BoundaryMode): BoundaryPlan {
	const ordered = [...BOUNDARIES].sort((a, b) =>
		mode === "full" ? a.treeOrder - b.treeOrder : a.priority - b.priority,
	);

	let cursor = 0;
	const boundaries = ordered.map((boundary) => {
		cursor += boundary.costMs;
		return { ...boundary, interactiveAtMs: cursor };
	});

	return {
		mode,
		boundaries,
		searchInteractiveAtMs:
			boundaries.find((boundary) => boundary.id === "search")
				?.interactiveAtMs ?? 0,
		commentsInteractiveAtMs:
			boundaries.find((boundary) => boundary.id === "comments")
				?.interactiveAtMs ?? 0,
		totalMs: cursor,
	};
}
