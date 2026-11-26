import { motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import {
	createRetryState,
	POISON_MESSAGE_ID,
	type RetryConfig,
	type RetryLogEntry,
	type RetryState,
	stepRetry,
} from "./queue";

const ATTEMPT_LIMITS = [2, 3, 4] as const;

const INITIAL_CONFIG: RetryConfig = {
	maxAttempts: 3,
	baseDelayTicks: 2,
};

export function RetryDlqDemo() {
	const [config, setConfig] = useState<RetryConfig>(INITIAL_CONFIG);
	const [state, setState] = useState<RetryState>(createRetryState);
	const [running, setRunning] = useState(false);
	const configRef = useRef(config);
	configRef.current = config;

	const advance = useCallback(() => {
		setState((current) => stepRetry(current, configRef.current));
	}, []);

	useEffect(() => {
		if (!running) return;
		const timer = setInterval(advance, 900);
		return () => clearInterval(timer);
	}, [running, advance]);

	useEffect(() => {
		if (running && state.done) setRunning(false);
	}, [running, state.done]);

	const reset = () => {
		setRunning(false);
		setState(createRetryState());
	};

	const setAttemptLimit = (maxAttempts: number) => {
		reset();
		setConfig((previous) => ({ ...previous, maxAttempts }));
	};

	const attempts = state.log.filter(
		(entry) =>
			entry.messageId === POISON_MESSAGE_ID &&
			(entry.kind === "failed" || entry.kind === "dead-lettered"),
	).length;

	const waiting = [...state.waiting].sort(
		(a, b) => a.readyAtTick - b.readyAtTick,
	);

	return (
		<DemoSection
			title="Demo 5: Retry with backoff, then a dead-letter queue"
			description="A poison message fails every time it is processed. Backoff delays each retry, and the other messages keep moving through the queue."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap items-center gap-2">
					<span className="text-xs text-zinc-500">Attempt limit:</span>
					{ATTEMPT_LIMITS.map((limit) => (
						<button
							key={limit}
							type="button"
							aria-pressed={config.maxAttempts === limit}
							onClick={() => setAttemptLimit(limit)}
							className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
								config.maxAttempts === limit
									? "border-blue-500/40 bg-blue-500/15 text-blue-300"
									: "border-zinc-800 text-zinc-400 hover:border-zinc-700"
							}`}
						>
							{limit} attempts
						</button>
					))}
					<span className="ml-auto flex flex-wrap gap-2">
						<button
							type="button"
							onClick={() => setRunning((previous) => !previous)}
							disabled={state.done}
							className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-40"
						>
							{running ? "Pause" : "Run"}
						</button>
						<button
							type="button"
							onClick={advance}
							disabled={state.done}
							className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-200 transition-colors hover:border-zinc-600 disabled:cursor-not-allowed disabled:opacity-40"
						>
							Step
						</button>
						<button
							type="button"
							onClick={reset}
							className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300 transition-colors hover:border-zinc-600"
						>
							Reset
						</button>
					</span>
				</div>

				<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
					<Stat label="Current tick" value={state.tick} />
					<Stat
						label="Poison attempts"
						value={`${attempts} / ${config.maxAttempts}`}
					/>
					<Stat label="Good delivered" value={state.delivered.length} />
					<Stat label="Dead-lettered" value={state.deadLetter.length} />
				</div>

				<div className="grid gap-4 md:grid-cols-2">
					<div className="rounded-lg border border-indigo-500/25 bg-indigo-500/5 p-4">
						<div className="flex items-center justify-between gap-2">
							<h4 className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
								Waiting in the queue
							</h4>
							<span className="text-xs text-zinc-500">Tick {state.tick}</span>
						</div>
						{waiting.length > 0 ? (
							<ul className="mt-3 space-y-2">
								{waiting.map((message) => {
									const isPoison = message.id === POISON_MESSAGE_ID;
									const wait = Math.max(0, message.readyAtTick - state.tick);
									return (
										<li
											key={message.id}
											className={`rounded-md border px-3 py-2 text-xs ${
												isPoison
													? "border-rose-500/30 bg-rose-500/10 text-rose-200"
													: "border-zinc-800 bg-zinc-900/60 text-zinc-300"
											}`}
										>
											<div className="flex flex-wrap items-center justify-between gap-2 font-mono">
												<span>{message.id}</span>
												<span className="text-[11px] text-zinc-500">
													{isPoison
														? message.attempts === 0
															? "Poison · not attempted yet"
															: `Poison · attempt ${message.attempts} failed`
														: "Ready"}
												</span>
											</div>
											{isPoison && (
												<div className="mt-1 text-[11px] text-rose-300/80">
													{message.attempts === 0
														? "Ready for its first attempt."
														: wait === 0
															? "Retry is ready."
															: `Retry in ${wait} tick${wait === 1 ? "" : "s"}.`}
												</div>
											)}
										</li>
									);
								})}
							</ul>
						) : (
							<p className="mt-3 text-xs text-zinc-600">Queue empty.</p>
						)}
					</div>

					<div className="rounded-lg border border-rose-500/25 bg-rose-500/5 p-4">
						<div className="flex items-center justify-between gap-2">
							<h4 className="text-xs font-semibold uppercase tracking-wider text-rose-300">
								Dead-letter queue
							</h4>
							<span className="text-xs text-zinc-500">
								{state.deadLetter.length} message
								{state.deadLetter.length === 1 ? "" : "s"}
							</span>
						</div>
						{state.deadLetter.length > 0 ? (
							<ul className="mt-3 space-y-2">
								{state.deadLetter.map((message) => (
									<motion.li
										key={message.id}
										initial={{ opacity: 0, x: -8 }}
										animate={{ opacity: 1, x: 0 }}
										className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200"
									>
										<div className="flex flex-wrap items-center justify-between gap-2 font-mono">
											<span>{message.id}</span>
											<span className="text-[11px]">
												{message.attempts} attempts exhausted
											</span>
										</div>
									</motion.li>
								))}
							</ul>
						) : (
							<p className="mt-3 text-xs text-zinc-600">
								Empty. Messages land here only after the attempt limit.
							</p>
						)}
						<p className="mt-3 text-[11px] leading-relaxed text-zinc-500">
							A dead-letter queue keeps poison messages out of the main flow so
							one bad message cannot block the rest.
						</p>
					</div>
				</div>

				<div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
					<h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
						Activity
					</h4>
					{state.log.length > 0 ? (
						<ol className="mt-3 max-h-56 space-y-1.5 overflow-y-auto pr-1">
							{state.log.map((entry, index) => (
								<LogRow
									key={`${entry.tick}-${entry.messageId}-${entry.kind}-${index}`}
									entry={entry}
								/>
							))}
						</ol>
					) : (
						<p className="mt-3 text-xs text-zinc-600">
							Press Step to process the first message.
						</p>
					)}
				</div>

				{state.done && (
					<div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
						Dead-lettered after {config.maxAttempts} attempts. The{" "}
						{state.delivered.length} good messages were delivered while the
						poison message waited.
					</div>
				)}

				<ShikiCode
					language="javascript"
					showLineNumbers={false}
					className="text-xs"
					code={`async function handle(message) {
  message.attempts += 1;               // count this attempt first
  try {
    await process(message);
    queue.ack(message);
  } catch {
    if (message.attempts >= MAX_ATTEMPTS) {
      queue.deadLetter(message);        // stop retrying
      return;
    }
    const delay = BASE_DELAY * 2 ** (message.attempts - 1);
    queue.retryAfter(message, delay);   // other messages continue
  }
}`}
				/>

				<div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
					<div className="flex items-start gap-3">
						<div className="text-2xl">💡</div>
						<div>
							<h4 className="mb-1 font-semibold text-amber-300">
								What to notice
							</h4>
							<p className="text-sm text-zinc-300">
								Backoff gives the failing work room to recover and stops a
								failing consumer from spinning at full speed. The attempt limit
								stops the retries. Moving the message to a dead-letter queue
								keeps one bad message from blocking the rest — the good messages
								keep flowing between retries.
							</p>
						</div>
					</div>
				</div>
			</div>
		</DemoSection>
	);
}

function LogRow({ entry }: { entry: RetryLogEntry }) {
	const tone =
		entry.kind === "delivered"
			? "text-emerald-300"
			: entry.kind === "dead-lettered"
				? "text-rose-300"
				: "text-amber-300";

	const message =
		entry.kind === "delivered"
			? `${entry.messageId} delivered`
			: entry.kind === "failed"
				? `${entry.messageId} attempt ${entry.attempt} failed · retry in ${entry.delay} ticks`
				: `${entry.messageId} attempt ${entry.attempt} failed · moved to dead-letter queue`;

	return (
		<li className="flex flex-wrap items-baseline gap-2 rounded-md bg-zinc-900/60 px-3 py-2 font-mono text-[11px]">
			<span className="text-zinc-600">tick {entry.tick}</span>
			<span className={tone}>{message}</span>
		</li>
	);
}

interface StatProps {
	label: string;
	value: string | number;
}

function Stat({ label, value }: StatProps) {
	return (
		<div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
			<div className="text-[11px] uppercase tracking-wider text-zinc-500">
				{label}
			</div>
			<div className="mt-1 font-mono text-lg font-semibold text-zinc-100">
				{value}
			</div>
		</div>
	);
}
