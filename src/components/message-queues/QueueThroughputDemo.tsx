import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import {
	averageWait,
	createThroughputState,
	type FullQueuePolicy,
	stepThroughput,
	type ThroughputConfig,
	type ThroughputStep,
} from "./queue";

interface RunState {
	state: ReturnType<typeof createThroughputState>;
	last: ThroughputStep | null;
}

const INITIAL_CONFIG: ThroughputConfig = {
	produceRate: 2,
	consumeRate: 1,
	capacity: 6,
	policy: "block",
};

function initialRun(): RunState {
	return { state: createThroughputState(), last: null };
}

export function QueueThroughputDemo() {
	const [config, setConfig] = useState<ThroughputConfig>(INITIAL_CONFIG);
	const [run, setRun] = useState<RunState>(initialRun);
	const [running, setRunning] = useState(false);
	const configRef = useRef(config);
	configRef.current = config;

	const advance = useCallback(() => {
		setRun((current) => {
			const result = stepThroughput(current.state, configRef.current);
			return { state: result.state, last: result };
		});
	}, []);

	useEffect(() => {
		if (!running) return;
		const timer = setInterval(advance, 700);
		return () => clearInterval(timer);
	}, [running, advance]);

	const update = (patch: Partial<ThroughputConfig>) => {
		setConfig((previous) => ({ ...previous, ...patch }));
	};

	const setPolicy = (policy: FullQueuePolicy) => update({ policy });

	const reset = () => {
		setRunning(false);
		setRun(initialRun());
	};

	const { state, last } = run;
	const depth = state.queue.length;
	const fillPercent = Math.min(100, (depth / config.capacity) * 100);
	const fillColor =
		depth >= config.capacity
			? "bg-rose-400 text-on-accent"
			: fillPercent >= 70
				? "bg-amber-400 text-on-accent"
				: "bg-blue-400 text-on-accent";
	const wait = averageWait(state);

	return (
		<DemoSection
			title="Demo 1: A bounded queue under unequal rates"
			description="Set how fast work arrives and how fast it drains. When the queue is full, slow the producer down or throw new work away."
		>
			<div className="space-y-6">
				<div className="grid gap-4 md:grid-cols-3">
					<SliderControl
						id="produce-rate"
						label="Produce rate"
						value={config.produceRate}
						display={`${config.produceRate} msg/tick`}
						min={0}
						max={5}
						onChange={(value) => update({ produceRate: value })}
					/>
					<SliderControl
						id="consume-rate"
						label="Consume rate"
						value={config.consumeRate}
						display={`${config.consumeRate} msg/tick`}
						min={0}
						max={5}
						onChange={(value) => update({ consumeRate: value })}
					/>
					<SliderControl
						id="capacity"
						label="Queue capacity"
						value={config.capacity}
						display={`${config.capacity} messages`}
						min={Math.max(1, depth)}
						max={20}
						onChange={(value) => update({ capacity: value })}
					/>
				</div>

				<div className="space-y-3">
					<div className="flex flex-wrap items-center gap-2">
						<button
							type="button"
							aria-pressed={config.policy === "block"}
							onClick={() => setPolicy("block")}
							className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
								config.policy === "block"
									? "border-blue-500/40 bg-blue-500/15 text-blue-300"
									: "border-zinc-800 text-zinc-400 hover:border-zinc-700"
							}`}
						>
							Block producer
						</button>
						<button
							type="button"
							aria-pressed={config.policy === "drop"}
							onClick={() => setPolicy("drop")}
							className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
								config.policy === "drop"
									? "border-rose-500/40 bg-rose-500/15 text-rose-300"
									: "border-zinc-800 text-zinc-400 hover:border-zinc-700"
							}`}
						>
							Drop newest
						</button>
						<span className="text-xs text-zinc-500">
							{config.policy === "block"
								? "Full queue: the producer waits upstream; messages enter the queue as slots free."
								: "Full queue: the newest message is discarded."}
						</span>
					</div>

					<div className="flex flex-wrap gap-2">
						<button
							type="button"
							onClick={() => setRunning((previous) => !previous)}
							className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-blue-400"
						>
							{running ? "Pause" : "Run"}
						</button>
						<button
							type="button"
							onClick={advance}
							className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-200 transition-colors hover:border-zinc-600"
						>
							Step one tick
						</button>
						<button
							type="button"
							onClick={reset}
							className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-300 transition-colors hover:border-zinc-600"
						>
							Reset
						</button>
					</div>
				</div>

				<div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
					<Stat
						label="Queue depth"
						value={`${depth} / ${config.capacity}`}
						testId="queue-depth"
					/>
					<Stat
						label="Average wait"
						value={wait === 0 ? "0 ticks" : `${wait.toFixed(1)} ticks`}
					/>
					<Stat label="Accepted" value={state.accepted} />
					<Stat label="Delivered" value={state.delivered} />
					<Stat label="Dropped" value={state.dropped} testId="dropped-count" />
					<Stat label="Blocked" value={state.blocked} testId="blocked-count" />
					<Stat
						label="Backlog"
						value={state.pending.length}
						testId="backlog-count"
					/>
				</div>

				<div className="grid items-stretch gap-3 sm:grid-cols-[1fr_2fr_1fr]">
					<div className="rounded-lg border border-blue-500/20 bg-blue-500/5 p-4">
						<div className="text-xs font-semibold uppercase tracking-wider text-blue-300">
							Producer
						</div>
						<p className="mt-2 text-sm text-zinc-400">
							Creates {config.produceRate} message
							{config.produceRate === 1 ? "" : "s"} per tick.
						</p>
						{state.pending.length > 0 && (
							<p className="mt-1 text-xs text-amber-300">
								{state.pending.length} waiting upstream.
							</p>
						)}
					</div>

					<div className="rounded-lg border border-indigo-500/25 bg-indigo-500/5 p-4">
						<div className="flex items-center justify-between gap-2">
							<div className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
								Queue
							</div>
							<div className="text-xs text-zinc-400">
								{depth} of {config.capacity} slots used
							</div>
						</div>
						<div className="mt-3 h-2 overflow-hidden rounded-full bg-zinc-800">
							<div
								className={`h-full transition-all duration-500 ${fillColor}`}
								style={{ width: `${fillPercent}%` }}
							/>
						</div>
						<div className="mt-3 flex min-h-16 flex-wrap content-start gap-1.5">
							<AnimatePresence initial={false}>
								{state.queue.map((message) => (
									<motion.span
										key={message.id}
										layout
										initial={{ opacity: 0, scale: 0.6 }}
										animate={{ opacity: 1, scale: 1 }}
										exit={{ opacity: 0, scale: 0.6 }}
										transition={{ duration: 0.25 }}
										className="flex h-7 w-7 items-center justify-center rounded-md border border-indigo-400/40 bg-indigo-500/20 font-mono text-[10px] text-indigo-200"
										title={`Message ${message.id + 1}, waiting since tick ${message.arrivedAtTick}`}
									>
										{message.id + 1}
									</motion.span>
								))}
							</AnimatePresence>
							{depth === 0 && (
								<span className="text-xs text-zinc-600">Queue empty.</span>
							)}
						</div>
						{last && (
							<p className="mt-2 text-[11px] text-zinc-500">
								Last tick:{" "}
								<span className="text-blue-300">+{last.accepted} in</span>
								{" · "}
								<span className="text-emerald-300">
									{last.delivered} delivered
								</span>
								{last.dropped > 0 && (
									<>
										{" · "}
										<span className="text-rose-300">
											{last.dropped} dropped
										</span>
									</>
								)}
								{last.blocked > 0 && (
									<>
										{" · "}
										<span className="text-amber-300">
											{last.blocked} blocked
										</span>
									</>
								)}
							</p>
						)}
					</div>

					<div className="rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-4">
						<div className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
							Consumer
						</div>
						<p className="mt-2 text-sm text-zinc-400">
							Drains {config.consumeRate} message
							{config.consumeRate === 1 ? "" : "s"} per tick.
						</p>
					</div>
				</div>

				<ShikiCode
					language="javascript"
					showLineNumbers={false}
					className="text-xs"
					code={`function enqueue(queue, backlog, message, capacity, policy) {
  if (policy === "block") {
    if (queue.length < capacity && backlog.length === 0) {
      queue.push(message);
    } else {
      backlog.push(message);           // producer waits upstream
    }
    return;
  }
  if (queue.length < capacity) {
    queue.push(message);
  }
  // drop: the newest message is discarded
}

function admit(queue, backlog, capacity) {
  while (backlog.length > 0 && queue.length < capacity) {
    queue.push(backlog.shift());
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
								Keep producing faster than you consume and the queue sits at its
								capacity. The difference has to go somewhere: a growing producer
								backlog or dropped messages. A bigger buffer only delays that
								moment. If the mismatch is permanent, add consumers or lower the
								produce rate.
							</p>
						</div>
					</div>
				</div>
			</div>
		</DemoSection>
	);
}

interface SliderControlProps {
	id: string;
	label: string;
	value: number;
	display: string;
	min: number;
	max: number;
	onChange: (value: number) => void;
}

function SliderControl({
	id,
	label,
	value,
	display,
	min,
	max,
	onChange,
}: SliderControlProps) {
	return (
		<div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
			<div className="flex items-center justify-between gap-2">
				<label htmlFor={id} className="text-xs text-zinc-400">
					{label}
				</label>
				<span className="text-xs font-medium text-blue-300">{display}</span>
			</div>
			<input
				id={id}
				type="range"
				min={min}
				max={max}
				value={value}
				onChange={(event) => onChange(Number(event.target.value))}
				className="mt-3 w-full accent-blue-400"
			/>
		</div>
	);
}

interface StatProps {
	label: string;
	value: string | number;
	testId?: string;
}

function Stat({ label, value, testId }: StatProps) {
	return (
		<div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
			<div className="text-[11px] uppercase tracking-wider text-zinc-500">
				{label}
			</div>
			<div
				data-testid={testId}
				className="mt-1 font-mono text-lg font-semibold text-zinc-100"
			>
				{value}
			</div>
		</div>
	);
}
