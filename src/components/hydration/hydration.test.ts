import { describe, expect, it } from "vitest";
import {
	buildBoundaryPlan,
	buildIslandPlan,
	buildMismatch,
	canRespond,
	completeHydration,
	createReplayState,
	getHydrationMs,
	nextStageIndex,
	recordEvent,
	TIMELINE_STAGES,
} from "./hydration";

describe("hydration timeline", () => {
	it("orders the stages from HTML to hydration", () => {
		expect(TIMELINE_STAGES.map((stage) => stage.id)).toEqual([
			"html",
			"paint",
			"js-download",
			"js-parse",
			"hydrated",
		]);
		expect(TIMELINE_STAGES.map((stage) => stage.atMs)).toEqual([
			0, 400, 900, 1400, 1800,
		]);
	});

	it("marks hydration complete, not before", () => {
		expect(getHydrationMs()).toBe(1800);

		for (const stage of TIMELINE_STAGES.slice(0, -1)) {
			expect(canRespond(stage)).toBe(false);
		}

		const hydrated = TIMELINE_STAGES[TIMELINE_STAGES.length - 1];
		expect(canRespond(hydrated)).toBe(true);
	});

	it("does not step past hydration", () => {
		expect(nextStageIndex(0)).toBe(1);
		expect(nextStageIndex(TIMELINE_STAGES.length - 1)).toBe(
			TIMELINE_STAGES.length - 1,
		);
	});
});

describe("event replay", () => {
	it("loses a pre-hydration click when replay is off", () => {
		const clicked = recordEvent(createReplayState(), {
			event: "click",
			replayEnabled: false,
		});
		const hydrated = completeHydration(clicked);

		expect(clicked.queued).toEqual([]);
		expect(clicked.lost).toBe(1);
		expect(hydrated.count).toBe(0);
		expect(hydrated.replayed).toBe(0);
	});

	it("queues and replays pre-hydration clicks when replay is on", () => {
		let state = createReplayState();
		state = recordEvent(state, { event: "click", replayEnabled: true });
		state = recordEvent(state, { event: "click", replayEnabled: true });

		expect(state.queued).toEqual(["click", "click"]);
		expect(state.count).toBe(0);

		state = completeHydration(state);

		expect(state.count).toBe(2);
		expect(state.replayed).toBe(2);
		expect(state.queued).toEqual([]);
	});

	it("does not queue continuous events such as pointer movement", () => {
		const state = recordEvent(createReplayState(), {
			event: "pointermove",
			replayEnabled: true,
		});

		expect(state.queued).toEqual([]);
		expect(state.lost).toBe(1);
	});

	it("increments immediately after hydration", () => {
		const hydrated = completeHydration(createReplayState());
		const state = recordEvent(hydrated, {
			event: "click",
			replayEnabled: false,
		});

		expect(state.count).toBe(1);
		expect(state.lost).toBe(0);
	});
});

describe("hydration mismatch", () => {
	it("warns and client-renders when the first client render differs", () => {
		const result = buildMismatch({ scenario: "clock", fixed: false });

		expect(result.divergent).toBe(true);
		expect(result.clientFirstRender).toBe("12:00:03");
		expect(result.warning).toBe(true);
		expect(result.clientRendered).toBe(true);
		expect(result.flash).toBe(true);
	});

	it("matches the server on the first render after the fix", () => {
		const result = buildMismatch({ scenario: "clock", fixed: true });

		expect(result.clientFirstRender).toBe(result.serverValue);
		expect(result.clientAfterMount).toBe("12:00:03");
		expect(result.warning).toBe(false);
		expect(result.clientRendered).toBe(false);
	});

	it("does not warn when the values already match", () => {
		const result = buildMismatch({ scenario: "deterministic", fixed: false });

		expect(result.divergent).toBe(false);
		expect(result.warning).toBe(false);
	});
});

describe("islands", () => {
	it("pays hydration work for every region in full hydration", () => {
		const plan = buildIslandPlan("full");

		expect(plan.totalJsKb).toBe(48);
		expect(plan.totalWorkMs).toBe(30);
		expect(plan.regions.every((region) => region.hydrated)).toBe(true);
	});

	it("skips the static article in islands mode", () => {
		const plan = buildIslandPlan("islands");
		const article = plan.regions.find((region) => region.id === "article");
		const search = plan.regions.find((region) => region.id === "search");

		expect(article?.hydrated).toBe(false);
		expect(article?.jsKb).toBe(0);
		expect(article?.workMs).toBe(0);
		expect(article?.interactiveAtMs).toBeNull();
		expect(search?.hydrated).toBe(true);
		expect(plan.totalJsKb).toBe(40);
		expect(plan.totalWorkMs).toBe(24);
	});
});

describe("selective hydration", () => {
	it("makes search wait behind comments in full hydration", () => {
		const plan = buildBoundaryPlan("full");

		expect(plan.boundaries.map((boundary) => boundary.id)).toEqual([
			"comments",
			"search",
		]);
		expect(plan.searchInteractiveAtMs).toBe(48);
		expect(plan.totalMs).toBe(48);
	});

	it("prioritizes the fast search boundary in selective hydration", () => {
		const plan = buildBoundaryPlan("selective");
		const full = buildBoundaryPlan("full");

		expect(plan.boundaries.map((boundary) => boundary.id)).toEqual([
			"search",
			"comments",
		]);
		expect(plan.searchInteractiveAtMs).toBe(8);
		expect(plan.commentsInteractiveAtMs).toBe(48);
		expect(plan.totalMs).toBe(full.totalMs);
		expect(full.searchInteractiveAtMs - plan.searchInteractiveAtMs).toBe(40);
	});
});
