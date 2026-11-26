import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";

interface TraceStep {
	kind: "call" | "return";
	fn: string;
	note: string;
	line: number;
}

const TRACE: TraceStep[] = [
	{ kind: "call", fn: "main", note: "script starts, frame pushed", line: 0 },
	{ kind: "call", fn: "greet", note: "main calls greet", line: 5 },
	{
		kind: "call",
		fn: "formatName",
		note: "greet calls formatName",
		line: 10,
	},
	{
		kind: "return",
		fn: "formatName",
		note: 'returns "Ada" to greet',
		line: 7,
	},
	{
		kind: "return",
		fn: "greet",
		note: 'returns "Hello, Ada!" to main',
		line: 2,
	},
	{ kind: "call", fn: "bye", note: "main calls bye", line: 14 },
	{ kind: "return", fn: "bye", note: "returns to main", line: 3 },
	{ kind: "return", fn: "main", note: "script done, stack empty", line: -1 },
];

const CODE = `function main() {
  greet("Ada");
  bye();
}

function greet(name) {
  const msg = formatName(name);
  return \`Hello, \${msg}!\`;
}

function formatName(name) {
  return name.trim();
}

function bye() {
  console.log("bye");
}`;

const STEP_MS = 1000;
const SPEEDS = [0.5, 1, 2] as const;

export function CallStackDemo() {
	const [stepIndex, setStepIndex] = useState(-1);
	const [running, setRunning] = useState(false);
	const [speed, setSpeed] = useState<(typeof SPEEDS)[number]>(1);

	const atEnd = stepIndex === TRACE.length - 1;
	const log = TRACE.slice(0, stepIndex + 1);
	const activeLine = stepIndex === -1 ? -1 : TRACE[stepIndex].line;
	const frames: string[] = [];
	for (const step of log) {
		if (step.kind === "call") frames.push(step.fn);
		else frames.pop();
	}

	useEffect(() => {
		if (!running) return;
		if (atEnd) {
			setRunning(false);
			return;
		}
		const id = setTimeout(() => setStepIndex(stepIndex + 1), STEP_MS / speed);
		return () => clearTimeout(id);
	}, [running, stepIndex, atEnd, speed]);

	return (
		<DemoSection
			title="Where you meet stacks: the call stack"
			description="Every function call pushes a frame onto the call stack, and every return pops that frame off. That is why deep recursion can overflow the stack — the real stack overflow. Undo history works the same way: each action is pushed, and undo pops the most recent one."
		>
			<div className="space-y-4">
				<div className="flex flex-wrap items-center gap-2">
					<button
						type="button"
						onClick={() => {
							if (stepIndex === -1 || atEnd) setStepIndex(0);
							setRunning((value) => !value);
						}}
						className="rounded-lg border border-purple-500/30 bg-purple-600/20 px-3 py-1.5 text-sm text-purple-300 transition-colors hover:bg-purple-600/30"
					>
						{running ? "Pause" : "Run script"}
					</button>
					<button
						type="button"
						disabled={atEnd}
						onClick={() => {
							setRunning(false);
							setStepIndex((index) => Math.min(index + 1, TRACE.length - 1));
						}}
						className="rounded-lg border border-zinc-600/40 bg-zinc-700/30 px-3 py-1.5 text-sm text-zinc-300 transition-colors hover:bg-zinc-700/60 disabled:opacity-50"
					>
						Step
					</button>
					<button
						type="button"
						onClick={() => {
							setRunning(false);
							setStepIndex(-1);
						}}
						className="rounded-lg border border-zinc-600/40 bg-zinc-700/30 px-3 py-1.5 text-sm text-zinc-300 transition-colors hover:bg-zinc-700/60"
					>
						Reset
					</button>
					<span className="text-xs text-zinc-500">
						Step {stepIndex + 1} of {TRACE.length}
					</span>
					<div className="ml-auto flex items-center gap-1">
						<span className="text-xs text-zinc-500">Speed</span>
						{SPEEDS.map((option) => (
							<button
								key={option}
								type="button"
								onClick={() => setSpeed(option)}
								className={`rounded-lg border px-2 py-1 text-xs transition-colors ${speed === option ? "border-purple-500/40 bg-purple-600/30 text-purple-200" : "border-zinc-700 bg-zinc-800/60 text-zinc-400 hover:bg-zinc-700/60"}`}
							>
								{option}x
							</button>
						))}
					</div>
				</div>
				<div
					role="log"
					aria-live="polite"
					className="flex max-h-24 flex-col-reverse gap-1 overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-950/50 p-3 font-mono text-xs"
				>
					{log.length ? (
						log
							.map((step, index) => ({ step, index }))
							.reverse()
							.map(({ step, index }) => (
								<p
									key={index}
									className={
										index === stepIndex ? "text-amber-300" : "text-zinc-500"
									}
								>
									<span className="mr-1">
										{step.kind === "call" ? "→" : "←"}
									</span>
									{step.fn}() · {step.note}
								</p>
							))
					) : (
						<p className="text-zinc-600">Ready to run.</p>
					)}
				</div>
				<div className="grid gap-4 lg:grid-cols-2 lg:items-start">
					<div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4">
						<p className="mb-3 text-sm font-medium text-zinc-200">Call stack</p>
						<p className="mb-2 text-xs text-zinc-500">
							top → next frame to return
						</p>
						<div className="flex min-h-16 flex-col-reverse items-start gap-2">
							{frames.length ? (
								<AnimatePresence>
									{frames.map((fn, index) => (
										<motion.span
											// biome-ignore lint/suspicious/noArrayIndexKey: these frame chips have no per-item state
											key={`${fn}-${index}`}
											initial={{ opacity: 0, scale: 0.8 }}
											animate={{ opacity: 1, scale: 1 }}
											exit={{ opacity: 0, scale: 0.6 }}
											className={`rounded-md border px-3 py-2 font-mono text-sm ${index === frames.length - 1 ? "border-amber-500/40 bg-amber-500/15 text-amber-200" : "border-purple-500/30 bg-purple-500/10 text-purple-200"}`}
										>
											{fn}()
										</motion.span>
									))}
								</AnimatePresence>
							) : (
								<span className="text-sm text-zinc-600">Empty</span>
							)}
						</div>
					</div>
					<div>
						<p className="mb-1 text-sm font-medium text-zinc-200">The script</p>
						<p className="mb-3 text-xs text-zinc-500">
							Highlighted line is the one running now.
						</p>
						<ShikiCode code={CODE} highlightLine={activeLine} />
					</div>
				</div>
			</div>
		</DemoSection>
	);
}
