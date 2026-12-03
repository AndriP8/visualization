import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import { drainLeaky, enqueueLeaky } from "./limiter";

const MAX_CAPACITY = 10;
const MAX_DRAIN_RATE = 3;

export function LeakyBucketDemo() {
	const [capacity, setCapacity] = useState(5);
	const [drainRate, setDrainRate] = useState(1);
	const [queued, setQueued] = useState(0);
	const [accepted, setAccepted] = useState(0);
	const [overflowed, setOverflowed] = useState(0);
	const [delivered, setDelivered] = useState(0);
	const [history, setHistory] = useState<
		Array<{ tick: number; delivered: number }>
	>([]);
	const [nextTick, setNextTick] = useState(0);
	const [message, setMessage] = useState(
		"Queue is empty. Send a burst and then step one tick at a time.",
	);

	const send = (incoming: number) => {
		const result = enqueueLeaky({ queued, capacity, incoming });
		setQueued(result.queued);
		setAccepted((current) => current + result.accepted);
		setOverflowed((current) => current + result.overflowed);

		if (result.overflowed === 0) {
			setMessage(
				`${result.accepted} queued. ${result.queued} of ${capacity} slots used.`,
			);
			return;
		}

		setMessage(
			`${result.accepted} queued, ${result.overflowed} dropped. The queue was full.`,
		);
	};

	const step = () => {
		const result = drainLeaky({ queued, drainRate });
		const tick = nextTick;
		setQueued(result.queued);
		setDelivered((current) => current + result.delivered);
		setNextTick(tick + 1);
		setHistory((current) =>
			[...current, { tick, delivered: result.delivered }].slice(-12),
		);
		setMessage(
			queued === 0
				? "Queue is empty, so this tick released nothing."
				: drainRate === 0
					? "Drain rate is 0, so the queue did not move."
					: `Released ${result.delivered} ${result.delivered === 1 ? "request" : "requests"} at the drain rate.`,
		);
	};

	const reset = () => {
		setQueued(0);
		setAccepted(0);
		setOverflowed(0);
		setDelivered(0);
		setHistory([]);
		setNextTick(0);
		setMessage("Queue emptied and counters reset.");
	};

	return (
		<DemoSection
			title="Demo 2: Leaky bucket — bursts in, steady out"
			description="A burst fills a queue, and the queue drains at a fixed rate. When the queue is full, new requests are dropped."
		>
			<div className="space-y-6">
				<div className="grid gap-4 sm:grid-cols-2">
					<label
						htmlFor="leaky-capacity"
						className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4"
					>
						<span className="flex items-center justify-between gap-2 text-xs text-zinc-400">
							<span>Queue capacity</span>
							<span className="font-medium text-blue-300">
								{capacity} requests
							</span>
						</span>
						<input
							id="leaky-capacity"
							type="range"
							min={Math.max(1, queued)}
							max={MAX_CAPACITY}
							value={capacity}
							onChange={(event) => setCapacity(Number(event.target.value))}
							className="mt-3 w-full accent-blue-400"
						/>
					</label>

					<label
						htmlFor="leaky-drain-rate"
						className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4"
					>
						<span className="flex items-center justify-between gap-2 text-xs text-zinc-400">
							<span>Drain rate</span>
							<span className="font-medium text-blue-300">
								{drainRate} {drainRate === 1 ? "request" : "requests"} per tick
							</span>
						</span>
						<input
							id="leaky-drain-rate"
							type="range"
							min={0}
							max={MAX_DRAIN_RATE}
							value={drainRate}
							onChange={(event) => setDrainRate(Number(event.target.value))}
							className="mt-3 w-full accent-blue-400"
						/>
					</label>
				</div>

				<div className="flex flex-wrap gap-2">
					<button
						type="button"
						onClick={() => send(5)}
						className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-blue-400"
					>
						Send 5 requests
					</button>
					<button
						type="button"
						onClick={() => send(10)}
						className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-blue-400"
					>
						Send 10 requests
					</button>
					<button
						type="button"
						onClick={step}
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

				<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
					<Stat
						label="Queued"
						value={`${queued} / ${capacity}`}
						testId="leaky-queue"
					/>
					<Stat label="Admitted" value={accepted} testId="leaky-accepted" />
					<Stat label="Delivered" value={delivered} testId="leaky-delivered" />
					<Stat
						label="Overflowed"
						value={overflowed}
						testId="leaky-overflowed"
					/>
				</div>

				<div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
					<div className="rounded-xl border border-blue-500/25 bg-blue-500/5 p-5">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<h4 className="text-sm font-semibold text-blue-200">Queue</h4>
							<span className="text-xs text-zinc-400">
								{queued} of {capacity} slots used
							</span>
						</div>
						<div className="mt-4 flex min-h-12 flex-wrap content-start gap-2">
							<AnimatePresence initial={false}>
								{Array.from({ length: queued }, (_, index) => {
									const requestId = delivered + index + 1;
									return (
										<motion.span
											key={requestId}
											layout
											initial={{ opacity: 0, scale: 0.6 }}
											animate={{ opacity: 1, scale: 1 }}
											exit={{ opacity: 0, scale: 0.6 }}
											transition={{ duration: 0.2 }}
											className="flex h-9 w-9 items-center justify-center rounded-md border border-blue-400/40 bg-blue-500/20 text-xs font-semibold text-blue-100"
											title={`Queued request ${requestId}`}
										>
											req
										</motion.span>
									);
								})}
							</AnimatePresence>
							{queued === 0 && (
								<span className="text-xs text-zinc-600">Queue empty.</span>
							)}
						</div>
						<p className="mt-3 text-xs text-zinc-500">
							Queued requests wait. They leave in arrival order at the drain
							rate.
						</p>
					</div>

					<div className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-5">
						<div className="flex items-center justify-between gap-2">
							<h4 className="text-sm font-semibold text-zinc-300">
								Output per tick
							</h4>
							<span className="text-xs text-zinc-500">last 12</span>
						</div>
						<div className="mt-4 flex h-16 items-end gap-1">
							{history.length === 0 ? (
								<span className="text-xs text-zinc-600">
									Step a tick to release requests.
								</span>
							) : (
								history.map((entry) => (
									<div
										key={entry.tick}
										className="flex-1 rounded-t bg-emerald-400/70"
										style={{
											height:
												entry.delivered === 0
													? "0%"
													: `${Math.max(6, (entry.delivered / MAX_DRAIN_RATE) * 100)}%`,
										}}
										title={`Tick ${entry.tick + 1}: ${entry.delivered} delivered`}
									/>
								))
							)}
						</div>
					</div>
				</div>

				<output className="block rounded-lg border border-zinc-800 bg-zinc-950/60 px-4 py-3 text-sm text-zinc-300">
					{message}
				</output>

				<ShikiCode
					language="javascript"
					showLineNumbers={false}
					className="text-xs"
					code={`function enqueue(queue, incoming, capacity) {
  const room = capacity - queue.length;
  const accepted = Math.min(room, incoming.length);
  queue.push(...incoming.slice(0, accepted));
  return incoming.length - accepted; // dropped
}

function drain(queue, rate) {
  return queue.splice(0, rate); // steady output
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
								Send ten requests with a queue capacity of five: five wait and
								five are dropped. Each tick then releases up to the drain rate —
								less when the queue is short — so output stays smooth instead of
								bursty. Unlike a token bucket, spare capacity does not build up
								credit; a leaky bucket only smooths what is already queued, and
								adds wait time. If arrivals keep exceeding the drain rate, the
								queue stays full and overflow continues.
							</p>
						</div>
					</div>
				</div>
			</div>
		</DemoSection>
	);
}

interface StatProps {
	label: string;
	value: string | number;
	testId: string;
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
