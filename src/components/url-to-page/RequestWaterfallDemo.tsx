import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import {
	buildWaterfall,
	COLD_LOAD_MS,
	type ConnectionState,
	type DnsCacheState,
	type WaterfallSegment,
} from "./requestModel";

const CACHE_OPTIONS: Array<{ value: DnsCacheState; label: string }> = [
	{ value: "cold", label: "Cold cache" },
	{ value: "warm", label: "Warm cache" },
];

const CONNECTION_OPTIONS: Array<{
	value: ConnectionState;
	label: string;
}> = [
	{ value: "new", label: "New connection" },
	{ value: "reused", label: "Reused connection" },
];

const SEGMENT_COLORS: Record<WaterfallSegment["id"], string> = {
	dns: "bg-teal-500 text-on-accent",
	tcp: "bg-cyan-500 text-on-accent",
	tls: "bg-blue-500 text-on-accent",
	redirects: "bg-rose-500 text-on-accent",
	request: "bg-amber-500 text-on-accent",
	server: "bg-orange-500 text-on-accent",
	"first-byte": "bg-emerald-500 text-on-accent",
};

const SHORT_LABELS: Record<WaterfallSegment["id"], string> = {
	dns: "DNS",
	tcp: "TCP",
	tls: "TLS",
	redirects: "Redirects",
	request: "Request",
	server: "Server",
	"first-byte": "First byte",
};

export function RequestWaterfallDemo() {
	const [cache, setCache] = useState<DnsCacheState>("cold");
	const [connection, setConnection] = useState<ConnectionState>("new");

	const waterfall = buildWaterfall({ cache, connection });

	return (
		<DemoSection
			title="Demo 4: Cold vs warm waterfall"
			description="A page load on one timeline, including three redirects. Each bar is time spent before the first byte of the final response arrives. Switch the cache and the connection to see which bars disappear."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap gap-6">
					<fieldset className="m-0 min-w-0 border-0 p-0 space-y-2">
						<legend className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
							DNS cache
						</legend>
						<div className="flex gap-2">
							{CACHE_OPTIONS.map((option) => (
								<button
									key={option.value}
									type="button"
									aria-pressed={cache === option.value}
									onClick={() => setCache(option.value)}
									className={`px-4 py-2 rounded-lg text-sm font-semibold border transition-all ${
										cache === option.value
											? "bg-teal-500/15 text-teal-300 border-teal-500/40"
											: "bg-zinc-800 text-zinc-400 border-zinc-700 hover:border-zinc-600"
									}`}
								>
									{option.label}
								</button>
							))}
						</div>
					</fieldset>

					<fieldset className="m-0 min-w-0 border-0 p-0 space-y-2">
						<legend className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
							Connection
						</legend>
						<div className="flex gap-2">
							{CONNECTION_OPTIONS.map((option) => (
								<button
									key={option.value}
									type="button"
									aria-pressed={connection === option.value}
									onClick={() => setConnection(option.value)}
									className={`px-4 py-2 rounded-lg text-sm font-semibold border transition-all ${
										connection === option.value
											? "bg-teal-500/15 text-teal-300 border-teal-500/40"
											: "bg-zinc-800 text-zinc-400 border-zinc-700 hover:border-zinc-600"
									}`}
								>
									{option.label}
								</button>
							))}
						</div>
					</fieldset>
				</div>

				{connection === "reused" && (
					<p className="text-xs text-zinc-500">
						For the first origin, a reused connection already knows the server's
						IP address, so DNS is skipped even if the DNS cache is cold.
					</p>
				)}

				<div className="rounded-xl border border-zinc-700 bg-zinc-900 p-4">
					<div className="flex items-center justify-between gap-2">
						<span className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
							First-byte timeline
						</span>
						<span className="font-mono text-xs text-zinc-500">
							scale: 0–{COLD_LOAD_MS} ms
						</span>
					</div>

					<div className="mt-3 space-y-3">
						{waterfall.segments.map((segment) => {
							const left = (segment.startMs / COLD_LOAD_MS) * 100;
							const width = (segment.durationMs / COLD_LOAD_MS) * 100;

							return (
								<div key={segment.id}>
									<div className="flex items-baseline justify-between gap-2">
										<span className="text-xs text-zinc-300">
											{segment.label}
										</span>
										<span className="font-mono text-xs text-zinc-400">
											{segment.durationMs} ms
										</span>
									</div>
									<div className="mt-1 h-4 overflow-hidden rounded bg-zinc-800">
										<div
											className={`h-full rounded ${SEGMENT_COLORS[segment.id]} transition-all duration-300`}
											style={{
												marginLeft: `${left}%`,
												width: `${width}%`,
											}}
										/>
									</div>
								</div>
							);
						})}
					</div>

					<div className="mt-3 flex justify-between font-mono text-[10px] text-zinc-500">
						<span>0 ms</span>
						<span>{COLD_LOAD_MS / 2} ms</span>
						<span>{COLD_LOAD_MS} ms</span>
					</div>
				</div>

				<div className="rounded-lg border border-teal-500/20 bg-teal-500/5 p-3">
					<p className="text-sm text-zinc-200">
						First byte at{" "}
						<span className="font-semibold text-teal-300">
							{waterfall.totalMs} ms
						</span>
						.{" "}
						{waterfall.savedMs > 0
							? `${waterfall.savedMs} ms saved vs the cold load.`
							: "This is the cold baseline."}
					</p>
					<p className="mt-1 text-xs text-zinc-400">
						{waterfall.skipped.length > 0
							? `Bars removed: ${waterfall.skipped
									.map((id) => SHORT_LABELS[id])
									.join(", ")}.`
							: "No bars removed: DNS, TCP, and TLS all run."}
					</p>
				</div>

				<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3">
					<p className="text-xs font-semibold text-zinc-200">What to notice</p>
					<ul className="mt-1 space-y-1 text-xs text-zinc-400">
						<li>
							A warm DNS cache removes only the DNS bar: 120 ms in this model,
							taking the 600 ms cold load to 480 ms.
						</li>
						<li>
							Connection reuse removes DNS, TCP, and TLS for the first origin,
							leaving 400 ms. The redirects bar remains because www needs a new
							connection.
						</li>
						<li>
							The redirects bar is 320 ms: 120 ms of request/response cycles
							plus 200 ms for the www host change. Reuse cannot remove that
							because a new scheme or host pays a new setup.
						</li>
						<li>
							The first byte is the start of the final server response, not the
							whole page.
						</li>
					</ul>
				</div>
			</div>
		</DemoSection>
	);
}
