import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";

interface CacheLayer {
	id: string;
	name: string;
	shortName: string;
	color: string;
	bgColor: string;
	borderColor: string;
	baseLatencyMs: number;
	description: string;
}

const LAYERS: CacheLayer[] = [
	{
		id: "browser-memory",
		name: "Browser Memory Cache",
		shortName: "Memory",
		color: "text-violet-300",
		bgColor: "bg-violet-500/10",
		borderColor: "border-violet-500/30",
		baseLatencyMs: 1,
		description: "In-process RAM — fastest possible",
	},
	{
		id: "browser-disk",
		name: "Browser Disk Cache",
		shortName: "Disk Cache",
		color: "text-cyan-300",
		bgColor: "bg-cyan-500/10",
		borderColor: "border-cyan-500/30",
		baseLatencyMs: 8,
		description: "Local filesystem cache",
	},
	{
		id: "cdn",
		name: "CDN / Edge Cache",
		shortName: "CDN",
		color: "text-sky-300",
		bgColor: "bg-sky-500/10",
		borderColor: "border-sky-500/30",
		baseLatencyMs: 20,
		description: "Nearest PoP — sub-region latency",
	},
	{
		id: "reverse-proxy",
		name: "Reverse Proxy Cache",
		shortName: "Nginx/Varnish",
		color: "text-amber-300",
		bgColor: "bg-amber-500/10",
		borderColor: "border-amber-500/30",
		baseLatencyMs: 5,
		description: "In-datacenter proxy cache",
	},
	{
		id: "app-cache",
		name: "Application Cache",
		shortName: "Redis",
		color: "text-rose-300",
		bgColor: "bg-rose-500/10",
		borderColor: "border-rose-500/30",
		baseLatencyMs: 3,
		description: "In-memory key-value store",
	},
	{
		id: "database",
		name: "Database → Disk",
		shortName: "Database",
		color: "text-zinc-300",
		bgColor: "bg-zinc-600/10",
		borderColor: "border-zinc-500/30",
		baseLatencyMs: 120,
		description: "Persistent storage — always the slowest",
	},
];

type LayerStatus = "idle" | "hit" | "miss" | "active";

interface SimState {
	running: boolean;
	ballY: number; // 0-indexed layer the ball is at
	hitLayer: number | null;
	statuses: LayerStatus[];
	totalLatency: number;
	done: boolean;
}

const INITIAL_SIM: SimState = {
	running: false,
	ballY: -1,
	hitLayer: null,
	statuses: LAYERS.map(() => "idle"),
	totalLatency: 0,
	done: false,
};

const STEP_DELAY = 700; // ms per layer
const RETURN_DELAY = 300;

export function CachingLayerStackDemo() {
	const [warmLayers, setWarmLayers] = useState<boolean[]>([
		true,
		true,
		false,
		false,
		true,
		false,
	]);
	const [sim, setSim] = useState<SimState>(INITIAL_SIM);
	const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);

	const clearTimeouts = useCallback(() => {
		for (const t of timeoutsRef.current) clearTimeout(t);
		timeoutsRef.current = [];
	}, []);

	const reset = useCallback(() => {
		clearTimeouts();
		setSim(INITIAL_SIM);
	}, [clearTimeouts]);

	const runSimulation = useCallback(() => {
		clearTimeouts();
		setSim({
			...INITIAL_SIM,
			running: true,
			statuses: LAYERS.map(() => "idle"),
		});

		let hitAt = -1;

		// Find which layer will hit - check all layers sequentially
		for (let i = 0; i < LAYERS.length; i++) {
			if (warmLayers[i] || i === LAYERS.length - 1) {
				hitAt = i;
				break;
			}
		}

		const schedule = (fn: () => void, delay: number) => {
			const t = setTimeout(fn, delay);
			timeoutsRef.current.push(t);
			return delay;
		};

		let elapsed = 0;
		let cumulativeLatency = 0;

		// Animate ball descending, marking misses
		for (let i = 0; i <= hitAt; i++) {
			const layerIdx = i;
			const isHit = layerIdx === hitAt;
			const layerLatency = LAYERS[layerIdx].baseLatencyMs;

			// Accumulate latency for all layers we pass through
			cumulativeLatency += layerLatency;

			const stepElapsed = elapsed;
			const currentLatency = cumulativeLatency;
			elapsed += STEP_DELAY;

			schedule(() => {
				setSim((prev) => {
					const newStatuses = [...prev.statuses] as LayerStatus[];
					newStatuses[layerIdx] = "active";
					if (layerIdx > 0) newStatuses[layerIdx - 1] = isHit ? "miss" : "miss";
					return {
						...prev,
						ballY: layerIdx,
						statuses: newStatuses,
						totalLatency: currentLatency,
					};
				});
			}, stepElapsed);

			schedule(() => {
				setSim((prev) => {
					const newStatuses = [...prev.statuses] as LayerStatus[];
					newStatuses[layerIdx] = isHit ? "hit" : "miss";
					return {
						...prev,
						hitLayer: isHit ? layerIdx : prev.hitLayer,
						statuses: newStatuses,
					};
				});
			}, stepElapsed + RETURN_DELAY);
		}

		// After settling: mark done
		schedule(() => {
			setSim((prev) => ({ ...prev, running: false, done: true }));
		}, elapsed + RETURN_DELAY);
	}, [warmLayers, clearTimeouts]);

	// Cleanup on unmount
	useEffect(() => () => clearTimeouts(), [clearTimeouts]);

	const toggleWarm = (idx: number) => {
		if (sim.running) return;
		if (idx === LAYERS.length - 1) return; // DB always "answers"
		setWarmLayers((prev) => {
			const next = [...prev];
			next[idx] = !next[idx];
			return next;
		});
		setSim(INITIAL_SIM);
	};

	return (
		<DemoSection
			title="Demo 1: The Caching Layer Stack"
			description="Every request passes through multiple cache layers before hitting the database. Toggle which layers are warm and watch the request ball reveal the latency impact of each miss."
		>
			<div className="space-y-6">
				{/* Controls */}
				<div className="flex flex-wrap items-center gap-4">
					<motion.button
						type="button"
						onClick={sim.running ? reset : runSimulation}
						whileTap={{ scale: 0.95 }}
						className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors ${
							sim.running
								? "bg-zinc-700 text-zinc-300 hover:bg-zinc-600"
								: "bg-violet-600 hover:bg-violet-500 text-on-accent"
						}`}
					>
						{match({ running: sim.running, done: sim.done })
							.with({ running: true }, () => "⏹ Stop")
							.with({ running: false, done: true }, () => "↺ Replay")
							.with({ running: false, done: false }, () => "▶ Send Request")
							.exhaustive()}
					</motion.button>
					{sim.done && (
						<motion.div
							initial={{ opacity: 0, x: -10 }}
							animate={{ opacity: 1, x: 0 }}
							className="text-sm text-zinc-400"
						>
							Total latency:{" "}
							<span className="font-semibold text-amber-300">
								~{sim.totalLatency}ms
							</span>
						</motion.div>
					)}
				</div>

				{/* Layer stack */}
				<div className="grid grid-cols-1 lg:grid-cols-[1fr_280px] gap-6">
					<div className="space-y-2 relative">
						{LAYERS.map((layer, idx) => {
							const status = sim.statuses[idx];
							const isWarm = warmLayers[idx];
							const isLast = idx === LAYERS.length - 1;
							const isBallHere = sim.ballY === idx && sim.running;

							return (
								<div
									key={layer.id}
									className="relative flex items-center gap-4"
								>
									{/* Animated ball - stays fixed */}
									<div className="relative w-8 h-8 shrink-0 flex items-center justify-center z-10">
										{isBallHere && (
											<motion.div
												layoutId="request-ball"
												initial={{ scale: 0 }}
												animate={{ scale: 1 }}
												className="absolute w-6 h-6 rounded-full bg-violet-400 shadow-lg shadow-violet-500/50 z-20 text-on-accent"
											/>
										)}
										{!isBallHere && (
											<div className="w-2.5 h-2.5 rounded-full bg-zinc-700" />
										)}
									</div>

									{/* Card content - scales independently */}
									<motion.div
										animate={{
											opacity: status === "miss" ? 0.55 : 1,
											scale: status === "active" || status === "hit" ? 1.01 : 1,
										}}
										className={`flex-1 flex items-center gap-4 px-4 py-3 rounded-xl border transition-colors ${layer.bgColor} ${layer.borderColor} ${
											status === "hit" ? "ring-2 ring-green-500/40" : ""
										} ${status === "active" ? "ring-2 ring-zinc-500/50" : ""}`}
									>
										{/* Layer info */}
										<div className="flex-1 min-w-0">
											<div className="flex items-center gap-2">
												<span
													className={`text-sm font-semibold ${layer.color}`}
												>
													{layer.name}
												</span>
												{/* HIT/MISS badge */}
												<AnimatePresence>
													{status === "hit" && (
														<motion.span
															key="hit"
															initial={{ opacity: 0, scale: 0.7 }}
															animate={{ opacity: 1, scale: 1 }}
															exit={{ opacity: 0 }}
															className="px-2 py-0.5 rounded-full text-xs font-bold bg-green-500/20 text-green-400 border border-green-500/30"
														>
															✓ HIT
														</motion.span>
													)}
													{status === "miss" && (
														<motion.span
															key="miss"
															initial={{ opacity: 0, scale: 0.7 }}
															animate={{ opacity: 1, scale: 1 }}
															exit={{ opacity: 0 }}
															className="px-2 py-0.5 rounded-full text-xs font-bold bg-orange-500/20 text-orange-400 border border-orange-500/30"
														>
															✗ MISS
														</motion.span>
													)}
												</AnimatePresence>
											</div>
											<p className="text-xs text-zinc-500 mt-0.5">
												{layer.description}
											</p>
										</div>

										{/* Latency */}
										<div className="text-right shrink-0">
											<div className="text-xs text-zinc-500">
												~{layer.baseLatencyMs}ms
											</div>
										</div>

										{/* Warm/Cold toggle (not for DB) */}
										{!isLast && (
											<button
												type="button"
												onClick={() => toggleWarm(idx)}
												disabled={sim.running}
												className={`shrink-0 w-16 py-1 rounded-full text-xs font-semibold border transition-all ${
													isWarm
														? "bg-green-500/15 text-green-400 border-green-500/30 hover:bg-green-500/25"
														: "bg-zinc-700/50 text-zinc-500 border-zinc-600 hover:bg-zinc-700"
												} disabled:opacity-50 disabled:cursor-not-allowed`}
											>
												{isWarm ? "🔥 Warm" : "❄️ Cold"}
											</button>
										)}
										{isLast && (
											<span className="shrink-0 w-16 text-center text-xs text-zinc-600 italic">
												source
											</span>
										)}
									</motion.div>
								</div>
							);
						})}
					</div>

					{/* Explanation panel */}
					<div className="space-y-3">
						<h4 className="text-sm font-semibold text-zinc-400 uppercase tracking-wider">
							How it works
						</h4>
						<div className="space-y-2.5 text-sm text-zinc-400">
							<div className="flex gap-2.5">
								<span className="text-zinc-50 mt-0.5">→</span>
								<p>
									Toggle each layer between{" "}
									<span className="text-green-400 font-medium">🔥 warm</span>{" "}
									(has cached data) and{" "}
									<span className="text-zinc-400 font-medium">❄️ cold</span>
									(cache empty or expired) before sending the request.
								</p>
							</div>
							<div className="flex gap-2.5">
								<span className="text-zinc-50 mt-0.5">→</span>
								<p>
									The request ball drops through each layer. A{" "}
									<span className="text-green-400 font-medium">warm</span> layer
									returns data immediately (HIT). A{" "}
									<span className="text-orange-400 font-medium">cold</span>{" "}
									layer passes through (MISS).
								</p>
							</div>
							<div className="flex gap-2.5">
								<span className="text-zinc-50 mt-0.5">→</span>
								<p>
									The cumulative latency grows with each miss — reaching the DB
									costs ~
									<span className="text-amber-300 font-medium">157ms+</span> vs
									~<span className="text-green-400 font-medium">1ms</span> from
									memory.
								</p>
							</div>
						</div>
						<div className="mt-4 p-3 rounded-lg bg-zinc-800/50 border border-zinc-700 text-xs text-zinc-500">
							<strong className="text-zinc-300">Key insight:</strong> The closer
							to the user the cache is, the faster the response. Browser memory
							cache is 5–100× faster than any network hop.
						</div>
					</div>
				</div>
			</div>
		</DemoSection>
	);
}
