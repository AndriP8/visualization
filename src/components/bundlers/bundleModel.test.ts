import { describe, expect, it } from "vitest";
import {
	BUILD_PROFILES,
	buildLoadPlan,
	buildManifest,
	compareBuildModes,
	GRAPH_MODULES,
	hashContent,
	shakeLibrary,
	traceModuleGraph,
} from "./bundleModel";

describe("traceModuleGraph", () => {
	it("includes every reachable module when tree shaking is off", () => {
		const result = traceModuleGraph({ treeShaking: false });

		expect(result.included).toHaveLength(GRAPH_MODULES.length);
		expect(result.included).toContain("editor");
		expect(result.included).toContain("csv");
		expect(result.includedKb).toBe(134);
		expect(result.removedKb).toBe(0);
		expect(result.cutEdges).toEqual([]);
	});

	it("drops modules only used by unused exports when tree shaking is on", () => {
		const result = traceModuleGraph({ treeShaking: true });

		expect(result.included).toEqual(
			expect.arrayContaining([
				"entry",
				"routes",
				"utils",
				"theme",
				"chart",
				"ui",
				"format",
			]),
		);
		expect(result.included).toHaveLength(7);
		expect(result.removed).toEqual(expect.arrayContaining(["editor", "csv"]));
		expect(result.removed).toHaveLength(2);
		expect(result.includedKb).toBe(42);
		expect(result.removedKb).toBe(92);
	});

	it("reports which unused export cut which module", () => {
		const result = traceModuleGraph({ treeShaking: true });

		expect(result.cutEdges).toEqual(
			expect.arrayContaining([
				{ from: "routes", exportName: "renderAdmin", to: "editor", sizeKb: 80 },
				{ from: "utils", exportName: "parseCsv", to: "csv", sizeKb: 12 },
			]),
		);
	});

	it("keeps a side-effect module even when it has no used exports", () => {
		const result = traceModuleGraph({ treeShaking: true });

		expect(result.included).toContain("theme");
		expect(result.removed).not.toContain("theme");
	});

	it("includes a shared module once and reports both importers", () => {
		const result = traceModuleGraph({ treeShaking: true });

		expect(result.included.filter((id) => id === "format")).toHaveLength(1);
		expect(result.duplicates).toEqual(
			expect.arrayContaining([{ id: "format", importers: 2, sizeKb: 2 }]),
		);
	});
});

describe("shakeLibrary", () => {
	it("keeps only the named imports when the library has no side effects", () => {
		const result = shakeLibrary({ importStyle: "named", sideEffects: false });

		expect(result.keptKb).toBe(32);
		expect(result.removedKb).toBe(88);
		expect(result.totalKb).toBe(120);
		expect(
			result.exports.filter((item) => item.kept).map((item) => item.name),
		).toEqual(["Button", "Card", "Toast"]);
	});

	it("keeps every export for a dynamic namespace access", () => {
		const result = shakeLibrary({ importStyle: "dynamic", sideEffects: false });

		expect(result.keptKb).toBe(120);
		expect(result.removedKb).toBe(0);
		expect(
			result.exports.every((item) => item.reason === "dynamic-access"),
		).toBe(true);
	});

	it("adds side-effect code without keeping unused exports", () => {
		const result = shakeLibrary({ importStyle: "named", sideEffects: true });

		expect(result.keptKb).toBe(36);
		expect(result.removedKb).toBe(88);
		expect(result.totalKb).toBe(124);
		expect(result.exports.find((item) => item.name === "Chart")).toEqual(
			expect.objectContaining({ kept: false }),
		);
		expect(
			result.exports.find((item) => item.name === "icon registration")?.reason,
		).toBe("side-effect");
	});
});

describe("buildLoadPlan", () => {
	it("loads one large bundle in a single request", () => {
		const plan = buildLoadPlan({ mode: "single", route: "home" });

		expect(plan.initialKb).toBe(250);
		expect(plan.initialRequests).toBe(1);
		expect(plan.initialMs).toBe(560);
		expect(plan.deferredKb).toBe(0);
		expect(plan.chartLoadMs).toBe(0);
	});

	it("loads only the vendor and current route chunk in split mode", () => {
		const plan = buildLoadPlan({ mode: "split", route: "home" });

		expect(plan.initialChunkIds).toEqual(["vendor", "home"]);
		expect(plan.initialKb).toBe(100);
		expect(plan.initialRequests).toBe(2);
		expect(plan.initialMs).toBe(260);
		expect(plan.deferredKb).toBe(150);
		expect(plan.chartKb).toBe(50);
		expect(plan.chartLoadMs).toBe(160);
	});

	it("makes a heavier route chunk part of the split first load", () => {
		const plan = buildLoadPlan({ mode: "split", route: "dashboard" });

		expect(plan.initialChunkIds).toEqual(["vendor", "dashboard"]);
		expect(plan.initialKb).toBe(130);
		expect(plan.initialMs).toBe(320);
		expect(plan.deferredKb).toBe(120);
	});
});

describe("buildManifest", () => {
	it("reports every chunk as cached before an edit", () => {
		const manifest = buildManifest({ settingsEdited: false });

		expect(manifest.totalKb).toBe(202);
		expect(manifest.changedIds).toEqual([]);
		expect(manifest.changedKb).toBe(0);
		expect(manifest.cachedKb).toBe(202);
	});

	it("changes the edited chunk's hash", () => {
		const before = buildManifest({ settingsEdited: false });
		const after = buildManifest({ settingsEdited: true });

		expect(after.changedIds).toEqual(["settings"]);
		expect(after.changedKb).toBe(30);
		expect(after.cachedKb).toBe(172);

		const settingsBefore = before.chunks.find(
			(chunk) => chunk.id === "settings",
		);
		const settingsAfter = after.chunks.find((chunk) => chunk.id === "settings");
		expect(settingsAfter?.fileName).not.toBe(settingsBefore?.fileName);

		for (const id of ["runtime", "vendor", "home", "dashboard"]) {
			const oldChunk = before.chunks.find((chunk) => chunk.id === id);
			const newChunk = after.chunks.find((chunk) => chunk.id === id);
			expect(newChunk?.hash).toBe(oldChunk?.hash);
			expect(newChunk?.cached).toBe(true);
		}
	});

	it("derives a stable hash from the content", () => {
		expect(hashContent("settings-theme@1")).toBe(
			hashContent("settings-theme@1"),
		);
		expect(hashContent("settings-theme@1")).not.toBe(
			hashContent("settings-theme@2"),
		);
		expect(hashContent("settings-theme@1")).toMatch(/^[0-9a-f]{8}$/);
	});
});

describe("compareBuildModes", () => {
	it("favors development for startup cost and production for transfer size", () => {
		const dev = BUILD_PROFILES.dev;
		const prod = BUILD_PROFILES.prod;

		expect(dev.requests).toBeGreaterThan(prod.requests);
		expect(dev.transferredKb).toBeGreaterThan(prod.transferredKb);
		expect(dev.buildMs).toBeLessThan(prod.buildMs);
		expect(dev.sourceMaps).toBe("inline");
		expect(prod.sourceMaps).toBe("external");
		expect(prod.minified).toBe(true);
		expect(prod.hotReload).toBe(false);
	});

	it("shows request count, build time, and source maps on the load phase", () => {
		const metrics = compareBuildModes("load");

		expect(metrics.map((metric) => metric.id)).toEqual([
			"requests",
			"bytes",
			"build",
			"source-maps",
		]);
	});

	it("favors development for edit latency and production for what users download", () => {
		const metrics = compareBuildModes("edit");

		expect(metrics.find((metric) => metric.id === "update")?.better).toBe(
			"dev",
		);
		expect(metrics.find((metric) => metric.id === "users")?.better).toBe(
			"prod",
		);
	});
});
