import { motion } from "motion/react";
import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import { refillBucket, sendBurst } from "./limiter";

const MAX_CAPACITY = 10;
const MAX_REFILL_RATE = 3;

const TOKEN_SLOTS = Array.from({ length: MAX_CAPACITY }, (_, index) => ({
	id: `token-slot-${index}`,
}));

export function TokenBucketDemo() {
	const [capacity, setCapacity] = useState(5);
	const [refillRate, setRefillRate] = useState(1);
	const [tokens, setTokens] = useState(5);
	const [accepted, setAccepted] = useState(0);
	const [rejected, setRejected] = useState(0);
	const [message, setMessage] = useState(
		"Bucket is full. Send a burst and watch the tokens drain.",
	);

	const send = (requests: number) => {
		const result = sendBurst(tokens, requests);
		setTokens(result.tokens);
		setAccepted((current) => current + result.accepted);
		setRejected((current) => current + result.rejected);

		if (result.rejected === 0) {
			setMessage(
				`${result.accepted} accepted. ${result.tokens} tokens left in the bucket.`,
			);
			return;
		}

		setMessage(
			`${result.accepted} accepted, ${result.rejected} rejected. The bucket ran out of tokens.`,
		);
	};

	const refill = () => {
		const next = refillBucket(tokens, { capacity, refillRate });
		const added = next - tokens;
		setTokens(next);
		setMessage(
			refillRate === 0
				? "Refill rate is 0, so no tokens were added."
				: `Added ${added} ${added === 1 ? "token" : "tokens"}. The bucket holds ${next} of ${capacity}.`,
		);
	};

	const changeCapacity = (value: number) => {
		setCapacity(value);
		setTokens((current) => Math.min(current, value));
		setMessage(`Capacity is now ${value} tokens.`);
	};

	const reset = () => {
		setTokens(capacity);
		setAccepted(0);
		setRejected(0);
		setMessage("Bucket refilled to capacity and counters reset.");
	};

	return (
		<DemoSection
			title="Demo 1: Token bucket — bursts until empty"
			description="Each request spends one token. Tokens refill at a steady rate, so a saved-up burst is allowed until the bucket empties."
		>
			<div className="space-y-6">
				<div className="grid gap-4 sm:grid-cols-2">
					<label
						htmlFor="token-capacity"
						className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4"
					>
						<span className="flex items-center justify-between gap-2 text-xs text-zinc-400">
							<span>Bucket capacity</span>
							<span className="font-medium text-blue-300">
								{capacity} tokens
							</span>
						</span>
						<input
							id="token-capacity"
							type="range"
							min={1}
							max={MAX_CAPACITY}
							value={capacity}
							onChange={(event) => changeCapacity(Number(event.target.value))}
							className="mt-3 w-full accent-blue-400"
						/>
					</label>

					<label
						htmlFor="token-refill-rate"
						className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4"
					>
						<span className="flex items-center justify-between gap-2 text-xs text-zinc-400">
							<span>Refill rate</span>
							<span className="font-medium text-blue-300">
								{refillRate} {refillRate === 1 ? "token" : "tokens"} per tick
							</span>
						</span>
						<input
							id="token-refill-rate"
							type="range"
							min={0}
							max={MAX_REFILL_RATE}
							value={refillRate}
							onChange={(event) => setRefillRate(Number(event.target.value))}
							className="mt-3 w-full accent-blue-400"
						/>
					</label>
				</div>

				<div className="flex flex-wrap gap-2">
					<button
						type="button"
						onClick={() => send(1)}
						className="rounded-lg bg-blue-500 px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-blue-400"
					>
						Send 1 request
					</button>
					<button
						type="button"
						onClick={() => send(5)}
						className="rounded-lg bg-blue-500/80 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-500"
					>
						Send 5 requests
					</button>
					<button
						type="button"
						onClick={() => send(10)}
						className="rounded-lg bg-blue-500/60 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-500/80"
					>
						Send 10 requests
					</button>
					<button
						type="button"
						onClick={refill}
						className="rounded-lg border border-zinc-700 px-4 py-2 text-sm text-zinc-200 transition-colors hover:border-zinc-600"
					>
						Refill one tick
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
						label="Tokens"
						value={`${tokens} / ${capacity}`}
						testId="token-count"
					/>
					<Stat label="Accepted" value={accepted} testId="accepted-count" />
					<Stat label="Rejected" value={rejected} testId="rejected-count" />
					<Stat
						label="Refill"
						value={`${refillRate} / tick`}
						testId="refill-rate"
					/>
				</div>

				<div className="rounded-xl border border-blue-500/25 bg-blue-500/5 p-5">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h4 className="text-sm font-semibold text-blue-200">Bucket</h4>
						<span className="text-xs text-zinc-400">
							{tokens} of {capacity} token slots filled
						</span>
					</div>
					<div className="mt-4 flex flex-wrap gap-2">
						{TOKEN_SLOTS.slice(0, capacity).map((slot, index) => {
							const filled = index < tokens;
							return (
								<motion.div
									key={slot.id}
									layout
									animate={{
										scale: filled ? 1 : 0.8,
										opacity: filled ? 1 : 0.35,
									}}
									transition={{ duration: 0.2 }}
									className={`flex h-10 w-10 items-center justify-center rounded-full border text-sm font-semibold ${
										filled
											? "border-blue-400/60 bg-blue-500/30 text-blue-100"
											: "border-zinc-700 bg-zinc-900 text-zinc-600"
									}`}
									title={
										filled
											? `Token slot ${index + 1}: filled`
											: `Token slot ${index + 1}: empty`
									}
								>
									{filled ? "●" : "○"}
								</motion.div>
							);
						})}
					</div>
					<p className="mt-3 text-xs text-zinc-500">
						Filled circles are available tokens. Empty circles are slots that
						refill over time.
					</p>
				</div>

				<output className="block rounded-lg border border-zinc-800 bg-zinc-950/60 px-4 py-3 text-sm text-zinc-300">
					{message}
				</output>

				<ShikiCode
					language="javascript"
					showLineNumbers={false}
					className="text-xs"
					code={`function allow(bucket, now) {
  const elapsed = now - bucket.updatedAt;
  bucket.tokens = Math.min(
    bucket.capacity,
    bucket.tokens + elapsed * bucket.refillRate
  );
  bucket.updatedAt = now;

  if (bucket.tokens < 1) return false;
  bucket.tokens -= 1;
  return true;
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
								Send five requests with a full bucket and all five pass. Send
								one more and it is rejected. The bucket does not smooth those
								five requests; it admits them immediately. Capacity sets the
								largest burst and refill rate sets the long-run rate. A big
								bucket tolerates bursts, but it can let a client send a large
								spike after an idle period.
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
