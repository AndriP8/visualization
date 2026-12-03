import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import {
	canRespond,
	getHydrationMs,
	nextStageIndex,
	TIMELINE_STAGES,
} from "./hydration";

const LAST_STAGE_INDEX = TIMELINE_STAGES.length - 1;
const PLAY_STEP_MS = 900;

export function HydrationTimelineDemo() {
	const [stageIndex, setStageIndex] = useState(1);
	const [playing, setPlaying] = useState(false);
	const [count, setCount] = useState(0);
	const [ignored, setIgnored] = useState(0);

	const stage = TIMELINE_STAGES[stageIndex];
	const interactive = canRespond(stage);
	const position = (stage.atMs / getHydrationMs()) * 100;

	useEffect(() => {
		if (!playing) return;

		if (stageIndex >= LAST_STAGE_INDEX) {
			setPlaying(false);
			return;
		}

		const timer = setTimeout(() => {
			setStageIndex((index) => nextStageIndex(index));
		}, PLAY_STEP_MS);

		return () => clearTimeout(timer);
	}, [playing, stageIndex]);

	function handlePlay() {
		if (stageIndex >= LAST_STAGE_INDEX) {
			setStageIndex(0);
			setCount(0);
			setIgnored(0);
		}
		setPlaying(true);
	}

	function handleStep() {
		setPlaying(false);
		setStageIndex((index) => nextStageIndex(index));
	}

	function handleReset() {
		setPlaying(false);
		setStageIndex(0);
		setCount(0);
		setIgnored(0);
	}

	function handleCounterClick() {
		if (interactive) {
			setCount((current) => current + 1);
			return;
		}
		setIgnored((current) => current + 1);
	}

	return (
		<DemoSection
			title="Demo 1: Paint to interactive"
			description="Server HTML paints long before hydration attaches handlers. Step through the timeline and click the counter at every stage. In this no-replay simulation, clicks before hydration are ignored; native HTML controls would still work."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap gap-2">
					<button
						type="button"
						onClick={handlePlay}
						disabled={playing}
						className="rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-4 py-2 text-sm font-semibold text-indigo-200 transition-colors hover:border-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
					>
						Play timeline
					</button>
					<button
						type="button"
						onClick={() => setPlaying(false)}
						disabled={!playing}
						className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-200 transition-colors hover:border-zinc-600 disabled:cursor-not-allowed disabled:opacity-50"
					>
						Pause timeline
					</button>
					<button
						type="button"
						onClick={handleStep}
						className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-200 transition-colors hover:border-zinc-600"
					>
						Step forward
					</button>
					<button
						type="button"
						onClick={handleReset}
						className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-200 transition-colors hover:border-zinc-600"
					>
						Reset timeline
					</button>
				</div>

				<div className="rounded-xl border border-zinc-700 bg-zinc-900 p-4">
					<div className="flex items-center justify-between gap-2">
						<span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
							Timeline
						</span>
						<span className="font-mono text-xs text-zinc-500">
							stage {stageIndex + 1} of {TIMELINE_STAGES.length}
						</span>
					</div>

					<div className="mt-5">
						<div className="h-2 overflow-hidden rounded-full bg-zinc-800">
							<motion.div
								className="h-full rounded-full bg-indigo-500"
								animate={{ width: `${position}%` }}
								transition={{ duration: 0.35 }}
							/>
						</div>
						<div className="mt-2 grid grid-cols-5 gap-1">
							{TIMELINE_STAGES.map((item, index) => {
								const reached = index <= stageIndex;
								const current = index === stageIndex;
								const labelClassName = match({ current, reached })
									.with(
										{ current: true },
										() => "font-semibold text-indigo-300",
									)
									.with({ reached: true }, () => "text-zinc-300")
									.otherwise(() => "text-zinc-500");

								return (
									<div key={item.id} className="min-w-0 text-center">
										<div
											className={`mx-auto h-2 w-2 rounded-full ${
												reached ? "bg-indigo-400" : "bg-zinc-700"
											} ${current ? "ring-4 ring-indigo-500/20" : ""}`}
										/>
										<p
											className={`mt-1 break-words text-[10px] leading-tight ${labelClassName}`}
										>
											{item.label}
										</p>
										<p className="font-mono text-[10px] text-zinc-500">
											{item.atMs} ms
										</p>
									</div>
								);
							})}
						</div>
					</div>
				</div>

				<div className="grid gap-4 lg:grid-cols-2">
					<div className="rounded-xl border border-zinc-700 bg-zinc-900 p-4">
						<p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
							Stage {stageIndex + 1} of {TIMELINE_STAGES.length}
						</p>
						<h4 className="mt-1 text-lg font-semibold text-zinc-50">
							{stage.label}
						</h4>
						<p className="mt-1 text-sm text-zinc-400">{stage.detail}</p>
						<div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
							<span className="rounded-full border border-zinc-700 bg-zinc-800 px-2 py-1 font-mono text-zinc-300">
								{stage.atMs} ms
							</span>
							<span
								className={`rounded-full border px-2 py-1 font-medium ${
									interactive
										? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
										: "border-amber-500/30 bg-amber-500/10 text-amber-300"
								}`}
							>
								{interactive ? "Interactive" : "Visible, not interactive"}
							</span>
						</div>
						<p className="mt-3 border-t border-zinc-800 pt-3 text-xs text-zinc-400">
							<span className="font-semibold text-indigo-300">
								Hydration complete:
							</span>{" "}
							{getHydrationMs()} ms.
						</p>
					</div>

					<div className="rounded-xl border border-zinc-700 bg-zinc-900 p-4">
						<p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
							Page preview
						</p>
						<div className="mt-3 rounded-lg border border-zinc-800 bg-zinc-950 p-4">
							{stageIndex === 0 ? (
								<p className="text-sm text-zinc-400">
									HTML received. The browser has not painted it yet, so there is
									nothing to click.
								</p>
							) : (
								<>
									<p className="text-sm text-zinc-300">
										Server HTML is already painted here.
									</p>
									<div className="mt-3 flex flex-wrap items-center gap-3">
										<button
											type="button"
											onClick={handleCounterClick}
											className="rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-4 py-2 text-sm font-semibold text-indigo-200 transition-colors hover:border-indigo-400"
										>
											Click counter
										</button>
										<span className="font-mono text-sm text-zinc-50">
											Count: {count}
										</span>
									</div>
									<p
										aria-live="polite"
										className={`mt-3 text-xs ${
											interactive ? "text-emerald-300" : "text-amber-300"
										}`}
									>
										{interactive
											? "Handlers are attached. Clicks update state."
											: "No handler is attached yet. Clicks are ignored."}
									</p>
									{ignored > 0 && (
										<p className="mt-1 font-mono text-xs text-zinc-500">
											Ignored clicks: {ignored}
										</p>
									)}
								</>
							)}
						</div>
					</div>
				</div>

				<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3">
					<p className="text-xs font-semibold text-zinc-200">What to notice</p>
					<ul className="mt-1 space-y-1 text-xs text-zinc-400">
						<li>
							At 400 ms the page is visible. Hydration completes at 1800 ms, so
							React's handlers are missing for 1400 ms after the first paint.
						</li>
						<li>
							Clicks before hydration increase the ignored counter. Clicks after
							hydration update the counter.
						</li>
						<li>
							Downloading and parsing JavaScript do not make the page
							interactive. Hydration is the step that attaches behavior.
						</li>
					</ul>
				</div>
			</div>
		</DemoSection>
	);
}
