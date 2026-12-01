export interface GraphImport {
	to: string;
	/** undefined is a bare import. An empty array is a namespace import. */
	exports?: readonly string[];
}

export interface GraphExport {
	name: string;
	imports?: readonly GraphImport[];
}

export interface GraphModule {
	id: string;
	label: string;
	sizeKb: number;
	imports?: readonly GraphImport[];
	exports?: readonly GraphExport[];
	sideEffects?: boolean;
}

export interface GraphCutEdge {
	from: string;
	exportName: string;
	to: string;
	sizeKb: number;
}

export interface DuplicateModule {
	id: string;
	importers: number;
	sizeKb: number;
}

export interface GraphResult {
	included: string[];
	removed: string[];
	includedKb: number;
	removedKb: number;
	duplicates: DuplicateModule[];
	cutEdges: GraphCutEdge[];
}

export const GRAPH_MODULES: readonly GraphModule[] = [
	{
		id: "entry",
		label: "main.tsx",
		sizeKb: 1,
		imports: [
			{ to: "routes", exports: ["renderDashboard"] },
			{ to: "utils", exports: ["formatDate"] },
			{ to: "theme" },
		],
	},
	{
		id: "routes",
		label: "routes.tsx",
		sizeKb: 2,
		imports: [
			{ to: "ui", exports: ["Button"] },
			{ to: "format", exports: ["formatDate"] },
		],
		exports: [
			{
				name: "renderDashboard",
				imports: [{ to: "chart", exports: ["Chart"] }],
			},
			{
				name: "renderAdmin",
				imports: [{ to: "editor", exports: ["Editor"] }],
			},
		],
	},
	{
		id: "utils",
		label: "utils.ts",
		sizeKb: 3,
		exports: [
			{ name: "formatDate" },
			{ name: "parseCsv", imports: [{ to: "csv", exports: ["parse"] }] },
		],
	},
	{
		id: "theme",
		label: "theme.ts",
		sizeKb: 2,
		sideEffects: true,
	},
	{
		id: "chart",
		label: "chart.tsx",
		sizeKb: 24,
		imports: [{ to: "format", exports: ["formatDate"] }],
		exports: [{ name: "Chart" }],
	},
	{
		id: "ui",
		label: "ui.tsx",
		sizeKb: 8,
		exports: [{ name: "Button" }],
	},
	{
		id: "format",
		label: "format.ts",
		sizeKb: 2,
		exports: [{ name: "formatDate" }],
	},
	{
		id: "editor",
		label: "editor.tsx",
		sizeKb: 80,
		exports: [{ name: "Editor" }],
	},
	{
		id: "csv",
		label: "csv.ts",
		sizeKb: 12,
		exports: [{ name: "parse" }],
	},
];

/**
 * Follows imports from the entry point. With tree shaking on, only the exports
 * that importing code names are kept, so dependencies used only by an unused
 * export never enter the graph. Bundlers do this only after proving a module
 * has no side effects.
 */
export function traceModuleGraph(input: {
	modules?: readonly GraphModule[];
	entry?: string;
	treeShaking: boolean;
}): GraphResult {
	const modules = input.modules ?? GRAPH_MODULES;
	const entryId = input.entry ?? "entry";
	const byId = new Map(modules.map((module) => [module.id, module]));
	const included = new Set<string>();
	const fullyUsed = new Set<string>();
	const usedExports = new Map<string, Set<string>>();
	const processedModuleImports = new Set<string>();
	const importers = new Map<string, Set<string>>();

	for (const module of modules) {
		for (const imp of allImports(module)) {
			const set = importers.get(imp.to) ?? new Set<string>();
			set.add(module.id);
			importers.set(imp.to, set);
		}
	}

	function follow(imp: GraphImport) {
		const target = byId.get(imp.to);
		if (!target) return;

		if (imp.exports === undefined) {
			include(imp.to, "none");
			return;
		}

		if (imp.exports.length === 0) {
			include(imp.to, "all");
			return;
		}

		include(imp.to, imp.exports);
	}

	function markExportUsed(moduleId: string, exportName: string) {
		const module = byId.get(moduleId);
		if (!module) return;

		const used = usedExports.get(moduleId) ?? new Set<string>();
		if (used.has(exportName)) return;
		used.add(exportName);
		usedExports.set(moduleId, used);

		const graphExport = module.exports?.find(
			(item) => item.name === exportName,
		);
		for (const imp of graphExport?.imports ?? []) follow(imp);
	}

	function include(moduleId: string, mode: "all" | "none" | readonly string[]) {
		const module = byId.get(moduleId);
		if (!module) return;

		included.add(moduleId);
		const all =
			!input.treeShaking || mode === "all" || module.sideEffects === true;

		if (!processedModuleImports.has(moduleId)) {
			processedModuleImports.add(moduleId);
			for (const imp of module.imports ?? []) follow(imp);
		}

		if (all) {
			if (fullyUsed.has(moduleId)) return;
			fullyUsed.add(moduleId);
			for (const exp of module.exports ?? [])
				markExportUsed(moduleId, exp.name);
			return;
		}

		if (mode === "none") return;
		for (const name of mode) markExportUsed(moduleId, name);
	}

	include(entryId, "all");

	const cutEdges: GraphCutEdge[] = [];
	if (input.treeShaking) {
		for (const module of modules) {
			if (!included.has(module.id)) continue;
			for (const exp of module.exports ?? []) {
				if (usedExports.get(module.id)?.has(exp.name)) continue;
				for (const imp of exp.imports ?? []) {
					if (included.has(imp.to)) continue;
					const target = byId.get(imp.to);
					cutEdges.push({
						from: module.id,
						exportName: exp.name,
						to: imp.to,
						sizeKb: target?.sizeKb ?? 0,
					});
				}
			}
		}
	}

	const includedModules = modules.filter((module) => included.has(module.id));
	const removedModules = modules.filter((module) => !included.has(module.id));

	return {
		included: includedModules.map((module) => module.id),
		removed: removedModules.map((module) => module.id),
		includedKb: sumKb(includedModules),
		removedKb: sumKb(removedModules),
		duplicates: modules
			.filter((module) => (importers.get(module.id)?.size ?? 0) > 1)
			.map((module) => ({
				id: module.id,
				importers: importers.get(module.id)?.size ?? 0,
				sizeKb: module.sizeKb,
			})),
		cutEdges,
	};
}

function allImports(module: GraphModule): GraphImport[] {
	const imports = [...(module.imports ?? [])];
	for (const exp of module.exports ?? []) {
		imports.push(...(exp.imports ?? []));
	}
	return imports;
}

function sumKb(modules: readonly GraphModule[]): number {
	return modules.reduce((total, module) => total + module.sizeKb, 0);
}

export type ImportStyle = "dynamic" | "named";

export type ExportReason = "used" | "dynamic-access" | "side-effect" | "unused";

export interface LibraryExport {
	name: string;
	sizeKb: number;
}

export interface ShakenExport extends LibraryExport {
	kept: boolean;
	reason: ExportReason;
}

export interface TreeShakeResult {
	importStyle: ImportStyle;
	sideEffects: boolean;
	exports: ShakenExport[];
	keptKb: number;
	removedKb: number;
	totalKb: number;
}

export const UI_KIT_EXPORTS: readonly LibraryExport[] = [
	{ name: "Button", sizeKb: 12 },
	{ name: "Card", sizeKb: 14 },
	{ name: "Modal", sizeKb: 18 },
	{ name: "Table", sizeKb: 20 },
	{ name: "Chart", sizeKb: 30 },
	{ name: "DatePicker", sizeKb: 16 },
	{ name: "Toast", sizeKb: 6 },
	{ name: "Tooltip", sizeKb: 4 },
];

export const NAMED_IMPORTS: readonly string[] = ["Button", "Card", "Toast"];

const SIDE_EFFECT_KB = 4;

export function shakeLibrary(input: {
	importStyle: ImportStyle;
	sideEffects: boolean;
}): TreeShakeResult {
	const used = new Set(NAMED_IMPORTS);

	const exports = UI_KIT_EXPORTS.map((item): ShakenExport => {
		if (input.importStyle === "dynamic") {
			return { ...item, kept: true, reason: "dynamic-access" };
		}

		if (used.has(item.name)) {
			return { ...item, kept: true, reason: "used" };
		}

		return { ...item, kept: false, reason: "unused" };
	});

	if (input.sideEffects) {
		exports.push({
			name: "icon registration",
			sizeKb: SIDE_EFFECT_KB,
			kept: true,
			reason: "side-effect",
		});
	}

	const keptKb = exports
		.filter((item) => item.kept)
		.reduce((total, item) => total + item.sizeKb, 0);
	const totalKb = exports.reduce((total, item) => total + item.sizeKb, 0);

	return {
		importStyle: input.importStyle,
		sideEffects: input.sideEffects,
		exports,
		keptKb,
		removedKb: totalKb - keptKb,
		totalKb,
	};
}

export type LoadMode = "single" | "split";
export type RouteId = "home" | "dashboard" | "settings";

export interface SiteChunk {
	id: string;
	label: string;
	description: string;
	sizeKb: number;
	route?: RouteId;
	dynamic?: boolean;
}

export interface LoadPlan {
	mode: LoadMode;
	route: RouteId;
	initialChunkIds: string[];
	initialKb: number;
	initialRequests: number;
	initialMs: number;
	chartKb: number;
	chartLoadMs: number;
	deferredKb: number;
}

export const SITE_CHUNKS: readonly SiteChunk[] = [
	{
		id: "vendor",
		label: "vendor",
		description: "React and the shared runtime",
		sizeKb: 60,
	},
	{
		id: "home",
		label: "home",
		description: "Landing route",
		sizeKb: 40,
		route: "home",
	},
	{
		id: "dashboard",
		label: "dashboard",
		description: "Dashboard route",
		sizeKb: 70,
		route: "dashboard",
	},
	{
		id: "settings",
		label: "settings",
		description: "Settings route",
		sizeKb: 30,
		route: "settings",
	},
	{
		id: "chart",
		label: "chart",
		description: "Chart panel, loaded with a dynamic import",
		sizeKb: 50,
		dynamic: true,
	},
];

const KB_PER_SECOND = 500;
const ROUND_TRIP_MS = 60;

export function estimateTransferMs(kb: number, requests: number): number {
	if (kb === 0) return 0;
	return (
		Math.ceil((kb / KB_PER_SECOND) * 1000) + (requests > 0 ? ROUND_TRIP_MS : 0)
	);
}

export function buildLoadPlan(input: {
	mode: LoadMode;
	route: RouteId;
}): LoadPlan {
	const totalKb = SITE_CHUNKS.reduce((total, chunk) => total + chunk.sizeKb, 0);
	const chart = SITE_CHUNKS.find((chunk) => chunk.dynamic);

	if (input.mode === "single") {
		return {
			mode: input.mode,
			route: input.route,
			initialChunkIds: SITE_CHUNKS.map((chunk) => chunk.id),
			initialKb: totalKb,
			initialRequests: 1,
			initialMs: estimateTransferMs(totalKb, 1),
			chartKb: 0,
			chartLoadMs: 0,
			deferredKb: 0,
		};
	}

	const initial = SITE_CHUNKS.filter(
		(chunk) => chunk.id === "vendor" || chunk.route === input.route,
	);
	const initialKb = initial.reduce((total, chunk) => total + chunk.sizeKb, 0);
	const chartKb = chart?.sizeKb ?? 0;

	return {
		mode: input.mode,
		route: input.route,
		initialChunkIds: initial.map((chunk) => chunk.id),
		initialKb,
		initialRequests: initial.length,
		initialMs: estimateTransferMs(initialKb, initial.length),
		chartKb,
		chartLoadMs: estimateTransferMs(chartKb, 1),
		deferredKb: totalKb - initialKb,
	};
}

export interface ChunkSource {
	id: string;
	sizeKb: number;
	content: string;
}

export interface HashedChunk extends ChunkSource {
	hash: string;
	fileName: string;
	changed: boolean;
	cached: boolean;
}

export interface Manifest {
	chunks: HashedChunk[];
	totalKb: number;
	changedKb: number;
	cachedKb: number;
	changedIds: string[];
}

export const HASHED_CHUNKS: readonly ChunkSource[] = [
	{ id: "runtime", sizeKb: 2, content: "runtime@1" },
	{ id: "vendor", sizeKb: 60, content: "vendor@1" },
	{ id: "home", sizeKb: 40, content: "home@1" },
	{ id: "dashboard", sizeKb: 70, content: "dashboard@1" },
	{ id: "settings", sizeKb: 30, content: "settings-theme@1" },
];

export function hashContent(content: string): string {
	let hash = 0x811c9dc5;
	for (let index = 0; index < content.length; index += 1) {
		hash ^= content.charCodeAt(index);
		hash = Math.imul(hash, 0x01000193);
	}
	return (hash >>> 0).toString(16).padStart(8, "0");
}

export function buildManifest(input: { settingsEdited: boolean }): Manifest {
	const current = HASHED_CHUNKS.map((chunk) => {
		const content =
			input.settingsEdited && chunk.id === "settings"
				? "settings-theme@2"
				: chunk.content;
		return { chunk, hash: hashContent(content) };
	});

	const originalHashes = new Map(
		HASHED_CHUNKS.map((chunk) => [chunk.id, hashContent(chunk.content)]),
	);

	const chunks = current.map(({ chunk, hash }): HashedChunk => {
		const changed = originalHashes.get(chunk.id) !== hash;
		return {
			...chunk,
			hash,
			fileName: `${chunk.id}.${hash}.js`,
			changed,
			cached: !changed,
		};
	});

	const changedKb = chunks
		.filter((chunk) => chunk.changed)
		.reduce((total, chunk) => total + chunk.sizeKb, 0);
	const totalKb = chunks.reduce((total, chunk) => total + chunk.sizeKb, 0);

	return {
		chunks,
		totalKb,
		changedKb,
		cachedKb: totalKb - changedKb,
		changedIds: chunks
			.filter((chunk) => chunk.changed)
			.map((chunk) => chunk.id),
	};
}

export type BuildMode = "dev" | "prod";
export type BuildPhase = "load" | "edit";

export interface BuildProfile {
	mode: BuildMode;
	requests: number;
	transferredKb: number;
	buildMs: number;
	updateMs: number;
	sourceMaps: "inline" | "external";
	minified: boolean;
	hotReload: boolean;
}

export const BUILD_PROFILES: Record<BuildMode, BuildProfile> = {
	dev: {
		mode: "dev",
		requests: 135,
		transferredKb: 1400,
		buildMs: 0,
		updateMs: 48,
		sourceMaps: "inline",
		minified: false,
		hotReload: true,
	},
	prod: {
		mode: "prod",
		requests: 4,
		transferredKb: 180,
		buildMs: 8200,
		updateMs: 8200,
		sourceMaps: "external",
		minified: true,
		hotReload: false,
	},
};

export interface BuildMetric {
	id: string;
	label: string;
	dev: string;
	prod: string;
	better?: BuildMode;
	detail: string;
}

export function compareBuildModes(phase: BuildPhase): BuildMetric[] {
	const dev = BUILD_PROFILES.dev;
	const prod = BUILD_PROFILES.prod;

	if (phase === "load") {
		return [
			{
				id: "requests",
				label: "Requests on first load",
				dev: `${dev.requests} modules`,
				prod: `${prod.requests} chunks`,
				better: "prod",
				detail:
					"The dev server serves every module separately. The production build combines them into a few chunks.",
			},
			{
				id: "bytes",
				label: "JavaScript transferred",
				dev: "1.4 MB",
				prod: "180 KB",
				better: "prod",
				detail:
					"Development code is unminified and includes extra runtime checks. Production code is minified and tree-shaken.",
			},
			{
				id: "build",
				label: "Build wait before serving",
				dev: "0 ms, on demand",
				prod: "8.2 s",
				better: "dev",
				detail:
					"The dev server transforms a module when it is requested. The production build happens before any user can load the site.",
			},
			{
				id: "source-maps",
				label: "Source maps",
				dev: "Inline",
				prod: "External files",
				detail:
					"A source map maps bundled code back to the original modules. Dev ships mappings with each response; production writes separate files.",
			},
		];
	}

	return [
		{
			id: "update",
			label: "Update latency",
			dev: "48 ms",
			prod: "8.2 s",
			better: "dev",
			detail:
				"Hot module replacement patches the changed module in place. A production rebuild repeats the bundling step.",
		},
		{
			id: "reload",
			label: "Page reload",
			dev: "No",
			prod: "Yes, after the deploy",
			better: "dev",
			detail:
				"HMR keeps the current page state. A new production build reaches users only after they reload or navigate.",
		},
		{
			id: "users",
			label: "What users download",
			dev: "Nothing, it is local",
			prod: "Only the changed chunk",
			better: "prod",
			detail:
				"Users keep cached chunks whose content hash did not change. Only the new filename is fetched on the next visit.",
		},
	];
}
