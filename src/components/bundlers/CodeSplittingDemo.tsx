import { useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import type { LoadMode, RouteId, SiteChunk } from "./bundleModel";
import { buildLoadPlan, SITE_CHUNKS } from "./bundleModel";

const CHART_SAMPLE = `const load = () =>
  import("./chart");

btn.onclick = async () => {
  const chart = await load();
  chart.draw();
};`;

const ROUTES: readonly { id: RouteId; label: string }[] = [
	{ id: "home", label: "Visit home" },
	{ id: "dashboard", label: "Visit dashboard" },
	{ id: "settings", label: "Visit settings" },
];

export function CodeSplittingDemo() {
	const [mode, setMode] = useState<LoadMode>("split");
	const [route, setRoute] = useState<RouteId>("home");
	const [chartLoaded, setChartLoaded] = useState(false);
	const plan = buildLoadPlan({ mode, route });
	const totalKb = SITE_CHUNKS.reduce((total, chunk) => total + chunk.sizeKb, 0);
	const initialPercent = (plan.initialKb / totalKb) * 100;
	const loadedKb = mode === "split" && chartLoaded ? plan.chartKb : 0;
	const deferredKb = plan.deferredKb - loadedKb;
	const loadedPercent = (loadedKb / totalKb) * 100;
	const routeLabel =
		ROUTES.find((item) => item.id === route)?.label.replace("Visit ", "") ??
		route;

	const chooseMode = (next: LoadMode) => {
		setMode(next);
		setChartLoaded(false);
	};

	return (
		<DemoSection
			title="Demo 3: Code splitting"
			description="One bundle downloads everything before the first route renders. Route chunks download only the current route, and a dynamic import fetches the chart when it is needed."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap items-center gap-3">
					<fieldset className="flex min-w-0 gap-2 border-0 p-0">
						<legend className="sr-only">Bundle mode</legend>
						<button
							type="button"
							onClick={() => chooseMode("single")}
							aria-pressed={mode === "single"}
							className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-200 transition-colors hover:border-zinc-600 aria-pressed:border-indigo-500/50 aria-pressed:bg-indigo-500/15 aria-pressed:text-indigo-200"
						>
							One bundle
						</button>
						<button
							type="button"
							onClick={() => chooseMode("split")}
							aria-pressed={mode === "split"}
							className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-200 transition-colors hover:border-zinc-600 aria-pressed:border-indigo-500/50 aria-pressed:bg-indigo-500/15 aria-pressed:text-indigo-200"
						>
							Route chunks
						</button>
					</fieldset>

					<fieldset className="flex min-w-0 flex-wrap gap-2 border-0 p-0">
						<legend className="sr-only">Route</legend>
						{ROUTES.map((item) => (
							<button
								key={item.id}
								type="button"
								onClick={() => setRoute(item.id)}
								aria-pressed={route === item.id}
								className="rounded-lg border border-zinc-700 bg-zinc-800 px-3 py-2 text-sm text-zinc-300 transition-colors hover:border-zinc-600 aria-pressed:border-violet-500/50 aria-pressed:bg-violet-500/15 aria-pressed:text-violet-200"
							>
								{item.label}
							</button>
						))}
					</fieldset>
				</div>

				<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
					<Stat label="First load" value={`${plan.initialKb} KB`} />
					<Stat label="First-load requests" value={`${plan.initialRequests}`} />
					<Stat label="Estimated time" value={`${plan.initialMs} ms`} />
					<Stat
						label="Not in first load"
						value={`${deferredKb} KB`}
						tone="amber"
					/>
				</div>

				<div>
					<div className="flex flex-wrap justify-between gap-2 text-xs text-zinc-400">
						<span>{plan.initialKb} KB in the first load</span>
						<span>{deferredKb} KB fetched only on demand</span>
					</div>
					<div className="mt-2 flex h-4 overflow-hidden rounded-full border border-zinc-700 bg-amber-500/15">
						<div
							className="flex items-center justify-center bg-indigo-500 text-[10px] font-semibold text-on-accent transition-all duration-300"
							style={{ width: `${initialPercent}%` }}
						>
							{initialPercent > 25 ? `${plan.initialKb} KB` : ""}
						</div>
						<div
							className="flex items-center justify-center bg-emerald-500 text-[10px] font-semibold text-on-accent transition-all duration-300"
							style={{ width: `${loadedPercent}%` }}
						>
							{loadedPercent > 25 ? `${loadedKb} KB` : ""}
						</div>
						<div className="flex flex-1 items-center justify-center text-[10px] font-semibold text-amber-200">
							{deferredKb > 0 ? `${deferredKb} KB` : ""}
						</div>
					</div>
					<p className="mt-2 text-xs text-zinc-500">
						{loadedKb > 0
							? `${loadedKb} KB loaded on demand; ${deferredKb} KB still not in the first load. `
							: ""}
						Estimate assumes 500 KB/s (about 4 Mbps) and 60 ms per request round
						trip. Requests in one batch run in parallel.
					</p>
				</div>

				<ul className="space-y-2">
					{SITE_CHUNKS.map((chunk) => (
						<li
							key={chunk.id}
							className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2"
						>
							<div className="min-w-0">
								<p className="font-mono text-sm text-zinc-100">
									{chunk.label}.js
								</p>
								<p className="text-xs text-zinc-400">
									{chunk.dynamic && mode === "single"
										? "Chart panel, in the main bundle"
										: chunk.description}
								</p>
							</div>
							<div className="flex flex-wrap items-center gap-2">
								<span className="text-xs text-zinc-500">{chunk.sizeKb} KB</span>
								<span className={statusBadgeClass(plan, chunk, chartLoaded)}>
									{chunkStatus(plan, chunk, chartLoaded)}
								</span>
							</div>
						</li>
					))}
				</ul>

				<div className="rounded-lg border border-zinc-700 bg-zinc-900 p-4">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div>
							<p className="text-sm font-semibold text-zinc-50">
								{mode === "single"
									? "Chart panel: in the main bundle"
									: "Chart panel: dynamic import"}
							</p>
							<p className="text-xs text-zinc-400">
								{mode === "single"
									? "The chart is already in the one bundle, so opening it adds 0 KB and 0 ms."
									: "Opening the chart later fetches 50 KB in about 160 ms."}
							</p>
						</div>
						<button
							type="button"
							onClick={() => setChartLoaded(true)}
							disabled={mode === "single" || chartLoaded}
							className="rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-4 py-2 text-sm font-semibold text-indigo-200 transition-colors hover:border-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
						>
							{chartButtonLabel(mode, chartLoaded)}
						</button>
					</div>
					{chartLoaded && plan.chartKb > 0 && (
						<p aria-live="polite" className="mt-2 text-xs text-emerald-300">
							Fetched {plan.chartKb} KB in about {plan.chartLoadMs} ms. Fewer
							initial bytes, one extra request later.
						</p>
					)}
					{mode === "split" && (
						<div className="mt-3">
							<ShikiCode
								language="javascript"
								code={CHART_SAMPLE}
								showLineNumbers={false}
								className="text-xs"
							/>
						</div>
					)}
				</div>

				<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3">
					<p className="text-xs font-semibold text-zinc-200">What to notice</p>
					<ul className="mt-1 space-y-1 text-xs text-zinc-400">
						{match(mode)
							.with("split", () => (
								<>
									<li>
										For the {routeLabel} route, splitting cuts the first load
										from {totalKb} KB to {plan.initialKb} KB, at the cost of{" "}
										{plan.initialRequests} request
										{plan.initialRequests === 1 ? "" : "s"} instead of one.
									</li>
									<li>
										The chart adds {plan.chartKb} KB and about{" "}
										{plan.chartLoadMs} ms only when it is opened; the deferred
										count drops after it loads.
									</li>
									<li>
										A route chunk such as settings is fetched only when the user
										visits that route.
									</li>
								</>
							))
							.with("single", () => (
								<>
									<li>
										One bundle downloads all 250 KB before the first route
										renders.
									</li>
									<li>
										The chart is already in the bundle, so opening it adds no
										request and no bytes.
									</li>
									<li>
										Route changes are instant after the first load because every
										route is already downloaded.
									</li>
								</>
							))
							.exhaustive()}
					</ul>
				</div>
			</div>
		</DemoSection>
	);
}

function Stat({
	label,
	value,
	tone = "indigo",
}: {
	label: string;
	value: string;
	tone?: "indigo" | "amber";
}) {
	return (
		<div className="rounded-lg border border-zinc-700 bg-zinc-900 p-3">
			<p
				className={`text-xl font-bold ${
					tone === "amber" ? "text-amber-300" : "text-indigo-300"
				}`}
			>
				{value}
			</p>
			<p className="text-xs text-zinc-400">{label}</p>
		</div>
	);
}

function chunkStatus(
	plan: ReturnType<typeof buildLoadPlan>,
	chunk: SiteChunk,
	chartLoaded: boolean,
): string {
	if (plan.initialChunkIds.includes(chunk.id)) return "In first load";
	if (chunk.dynamic)
		return chartLoaded ? "Fetched on demand" : "Fetches on demand";
	return "Fetches on visit";
}

function chartButtonLabel(mode: LoadMode, chartLoaded: boolean): string {
	if (mode === "single") return "Chart is in the bundle";
	if (chartLoaded) return "Chart chunk loaded";
	return "Load chart chunk";
}

function statusBadgeClass(
	plan: ReturnType<typeof buildLoadPlan>,
	chunk: SiteChunk,
	chartLoaded: boolean,
): string {
	const base =
		"rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap";
	if (plan.initialChunkIds.includes(chunk.id)) {
		return `${base} border-emerald-500/40 bg-emerald-500/10 text-emerald-300`;
	}
	if (chunk.dynamic && chartLoaded) {
		return `${base} border-emerald-500/40 bg-emerald-500/10 text-emerald-300`;
	}
	return `${base} border-amber-500/40 bg-amber-500/10 text-amber-300`;
}
