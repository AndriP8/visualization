import { motion } from "motion/react";
import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";

interface Phase {
	label: string;
	description: string;
	nodes: string[];
	color: string;
	interruptible: boolean;
}

const PHASES: Phase[] = [
	{
		label: "1. Trigger",
		description: "setState() is called — React schedules a re-render",
		nodes: ["App"],
		color: "var(--color-violet-400)",
		interruptible: false,
	},
	{
		label: "2. Render Phase — Walk Tree",
		description:
			"React calls your component functions top-down, building a new fiber tree. This phase is INTERRUPTIBLE.",
		nodes: ["App", "Header", "Main"],
		color: "var(--color-blue-400)",
		interruptible: true,
	},
	{
		label: "3. Render Phase — Diff",
		description:
			"React compares new fibers with the current tree. Marks nodes that need DOM changes as 'effects'.",
		nodes: ["h1 (update)", "p (delete)", "p (insert)"],
		color: "var(--color-amber-400)",
		interruptible: true,
	},
	{
		label: "4. Commit Phase — Mutate DOM",
		description:
			"React applies all collected effects to the real DOM in one synchronous batch. This phase is NOT interruptible.",
		nodes: ["DOM: h1.textContent", "DOM: remove p", "DOM: insert p"],
		color: "var(--color-emerald-400)",
		interruptible: false,
	},
	{
		label: "5. Commit Phase — Effects",
		description:
			"useLayoutEffect runs synchronously. Then useEffect runs asynchronously after paint.",
		nodes: ["useLayoutEffect", "paint", "useEffect"],
		color: "var(--color-pink-400)",
		interruptible: false,
	},
];

export function PhasesDemo() {
	const [step, setStep] = useState(-1);
	const [paused, setPaused] = useState(false);

	const advance = () => {
		if (paused) {
			setPaused(false);
			return;
		}
		if (step < PHASES.length - 1) {
			const nextStep = step + 1;
			setStep(nextStep);
			if (PHASES[nextStep].interruptible) {
				setPaused(true);
			}
		}
	};

	const reset = () => {
		setStep(-1);
		setPaused(false);
	};

	return (
		<DemoSection
			title="Demo 2: Render vs Commit Phase"
			description="Step through the reconciliation pipeline. Notice which phases can be paused (interruptible)."
		>
			{/* Controls */}
			<div className="flex gap-3 mb-6">
				<button
					type="button"
					onClick={advance}
					disabled={step >= PHASES.length - 1 && !paused}
					className="px-4 py-2 rounded-lg text-sm font-medium bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/30 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
				>
					{step === -1
						? "▶ Start"
						: paused
							? "▶ Resume (interruptible!)"
							: "▶ Next Step"}
				</button>
				<button
					type="button"
					onClick={reset}
					className="px-4 py-2 rounded-lg text-sm font-medium bg-zinc-800 text-zinc-400 border border-zinc-700 hover:text-zinc-300 transition-colors"
				>
					↺ Reset
				</button>
			</div>

			{/* Phase timeline */}
			<div className="space-y-3">
				{PHASES.map((phase, i) => {
					const isActive = i === step;
					const isPast = i < step;
					const isFuture = i > step;

					return (
						<motion.div
							key={phase.label}
							animate={{
								opacity: isFuture ? 0.3 : 1,
								scale: isActive ? 1.01 : 1,
							}}
							transition={{ duration: 0.3 }}
							className={`p-4 rounded-lg border relative overflow-hidden ${
								isActive
									? "border-zinc-500/50 bg-zinc-800"
									: isPast
										? "border-zinc-700/50 bg-zinc-800/30"
										: "border-zinc-800 bg-zinc-900/30"
							}`}
						>
							{/* Glow line for active phase */}
							{isActive && (
								<motion.div
									className="absolute left-0 top-0 bottom-0 w-1 rounded-full"
									style={{ backgroundColor: phase.color }}
									layoutId="phase-indicator"
								/>
							)}

							<div className="flex items-start justify-between gap-4 pl-3">
								<div>
									<div className="flex items-center gap-2">
										<span
											className="text-sm font-semibold"
											style={{
												color:
													isActive || isPast
														? phase.color
														: "var(--color-zinc-500)",
											}}
										>
											{phase.label}
										</span>
										{phase.interruptible && (
											<span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
												INTERRUPTIBLE
											</span>
										)}
										{!phase.interruptible && isActive && (
											<span className="text-[10px] px-1.5 py-0.5 rounded bg-red-500/10 text-red-400 border border-red-500/20">
												SYNCHRONOUS
											</span>
										)}
									</div>
									<p className="text-xs text-zinc-400 mt-1">
										{phase.description}
									</p>
								</div>
							</div>

							{/* Affected nodes */}
							{(isActive || isPast) && (
								<motion.div
									initial={{ height: 0, opacity: 0 }}
									animate={{ height: "auto", opacity: 1 }}
									className="flex flex-wrap gap-1.5 mt-3 pl-3"
								>
									{phase.nodes.map((node) => (
										<span
											key={node}
											className="px-2 py-1 text-xs rounded font-mono border"
											style={{
												borderColor: `${phase.color}44`,
												backgroundColor: `${phase.color}11`,
												color: phase.color,
											}}
										>
											{node}
										</span>
									))}
								</motion.div>
							)}

							{/* Paused overlay */}
							{isActive && paused && (
								<motion.div
									initial={{ opacity: 0 }}
									animate={{ opacity: 1 }}
									className="mt-3 pl-3 text-xs text-blue-400 flex items-center gap-2"
								>
									<span className="inline-block w-2 h-2 rounded-full bg-blue-400 animate-pulse text-on-accent" />
									Paused — browser can handle events & paint frames here
								</motion.div>
							)}
						</motion.div>
					);
				})}
			</div>
		</DemoSection>
	);
}
