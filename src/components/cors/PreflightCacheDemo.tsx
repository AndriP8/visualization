import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import {
	createPreflightCacheRun,
	evaluatePreflightCache,
	type PreflightCacheRun,
	sendCachedRequest,
} from "./preflight";

const MAX_AGE_OPTIONS = [0, 60, 300] as const;

const labelClass =
	"mb-1 block text-xs font-semibold uppercase tracking-wider text-zinc-500";

export function PreflightCacheDemo() {
	const [maxAgeSeconds, setMaxAgeSeconds] = useState(60);
	const [run, setRun] = useState<PreflightCacheRun>(createPreflightCacheRun);

	const status = evaluatePreflightCache(run.cache, run.nowSeconds);
	const preflights = run.requests.filter((request) => request.preflight).length;
	const cacheHits = run.requests.length - preflights;
	const roundTrips = run.requests.length + preflights;
	const stats = [
		{ label: "Requests", value: run.requests.length },
		{ label: "Preflights", value: preflights },
		{ label: "Round trips", value: roundTrips },
		{ label: "Round trips saved", value: cacheHits },
	];

	function pickMaxAge(next: number) {
		setMaxAgeSeconds(next);
		setRun(createPreflightCacheRun());
	}

	return (
		<DemoSection
			title="Demo 3: How long does a preflight approval last?"
			description="Send the same non-simple request repeatedly and watch the browser reuse the OPTIONS approval until the Access-Control-Max-Age window expires."
		>
			<div className="space-y-5">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<fieldset>
						<legend className={labelClass}>Access-Control-Max-Age</legend>
						<div className="flex flex-wrap gap-2">
							{MAX_AGE_OPTIONS.map((value) => (
								<button
									key={value}
									type="button"
									onClick={() => pickMaxAge(value)}
									aria-pressed={maxAgeSeconds === value}
									className={`rounded border px-3 py-1.5 text-sm font-medium transition-colors ${
										maxAgeSeconds === value
											? "border-rose-500/60 bg-rose-500/20 text-rose-300"
											: "border-zinc-700 bg-zinc-800 text-zinc-300 hover:border-zinc-600"
									}`}
								>
									{value === 0 ? "0s (no cache)" : `${value}s`}
								</button>
							))}
						</div>
					</fieldset>

					<div className="flex flex-wrap gap-2">
						<button
							type="button"
							onClick={() =>
								setRun((previous) => sendCachedRequest(previous, maxAgeSeconds))
							}
							className="rounded border border-rose-500/60 bg-rose-500/20 px-3 py-1.5 text-sm font-medium text-rose-300 transition-colors hover:bg-rose-500/30"
						>
							Send request
						</button>
						<button
							type="button"
							onClick={() => setRun(createPreflightCacheRun())}
							className="rounded bg-zinc-800 px-3 py-1.5 text-sm font-medium text-zinc-400 transition-colors hover:bg-zinc-700"
						>
							Reset
						</button>
					</div>
				</div>

				<p className="text-xs text-zinc-400">
					Every click sends{" "}
					<span className="font-mono text-zinc-300">
						POST https://api.example.com/orders
					</span>{" "}
					with{" "}
					<span className="font-mono text-zinc-300">
						Content-Type: application/json
					</span>
					, so every send would need a preflight without a cached approval.
				</p>

				<div
					className={`rounded-lg border p-4 ${
						status.valid
							? "border-emerald-500/40 bg-emerald-500/10"
							: "border-amber-500/40 bg-amber-500/10"
					}`}
				>
					<p
						className={`text-sm font-semibold ${
							status.valid ? "text-emerald-300" : "text-amber-300"
						}`}
					>
						{status.valid
							? `Next request: cached approval, ${status.secondsRemaining}s left`
							: "Next request: no cached approval"}
					</p>
					<p className="mt-1 text-sm text-zinc-300">{status.reason}</p>
					{run.cache && (
						<p className="mt-1 text-xs text-zinc-400">
							Approval stored at {run.cache.approvedAtSeconds}s, expires at{" "}
							{status.expiresAtSeconds}s. Simulated clock: {run.nowSeconds}s.
						</p>
					)}
				</div>

				<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
					{stats.map((stat) => (
						<div
							key={stat.label}
							className="rounded-lg border border-zinc-800 bg-zinc-950 p-3"
						>
							<p className="text-xs text-zinc-500">{stat.label}</p>
							<p className="mt-1 text-lg font-semibold text-zinc-100">
								{stat.value}
							</p>
						</div>
					))}
				</div>

				{run.requests.length === 0 ? (
					<p className="rounded-lg border border-dashed border-zinc-800 p-4 text-sm text-zinc-500">
						No requests yet. Send one to see the first preflight.
					</p>
				) : (
					<ol className="space-y-2">
						{run.requests.map((request) => (
							<li
								key={request.id}
								className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-sm"
							>
								<span className="text-zinc-300">
									Request #{request.id} at {request.atSeconds}s
								</span>
								<span
									className={
										request.preflight ? "text-amber-300" : "text-emerald-300"
									}
								>
									{request.preflight
										? "OPTIONS + POST · 2 round trips"
										: "POST only · 1 round trip"}
								</span>
							</li>
						))}
					</ol>
				)}

				<div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm">
					<p className="font-semibold text-rose-300">What to notice</p>
					<p className="mt-1 text-zinc-300">
						The browser keeps the OPTIONS approval in a preflight cache until
						Access-Control-Max-Age expires. Each reuse saves one round trip, and
						Max-Age: 0 turns the cache off.
					</p>
				</div>
			</div>
		</DemoSection>
	);
}
