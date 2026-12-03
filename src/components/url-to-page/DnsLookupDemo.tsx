import { motion } from "motion/react";
import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import {
	advanceDnsTtl,
	buildDnsLookup,
	DNS_TTL_SECONDS,
	DNS_TTL_STEP_SECONDS,
	type DnsCacheState,
} from "./requestModel";

const CACHE_OPTIONS: Array<{ value: DnsCacheState; label: string }> = [
	{ value: "cold", label: "Cold cache" },
	{ value: "warm", label: "Warm cache" },
];

export function DnsLookupDemo() {
	const [cache, setCache] = useState<DnsCacheState>("cold");
	const [revealed, setRevealed] = useState(0);
	const [ttlSeconds, setTtlSeconds] = useState(DNS_TTL_SECONDS);
	const [expired, setExpired] = useState(false);

	const lookup = buildDnsLookup(cache, ttlSeconds);
	const completed = lookup.steps.slice(0, revealed);
	const queriesSent = completed.filter((step) => step.network).length;
	const latencyMs = completed.reduce((sum, step) => sum + step.latencyMs, 0);
	const finished = revealed === lookup.steps.length;

	const runNext = () => {
		setRevealed((count) =>
			count === lookup.steps.length
				? 0
				: Math.min(count + 1, lookup.steps.length),
		);
	};

	const chooseCache = (value: DnsCacheState) => {
		setCache(value);
		setRevealed(0);
		setTtlSeconds(DNS_TTL_SECONDS);
		setExpired(false);
	};

	const waitOneStep = () => {
		const nextTtl = advanceDnsTtl(ttlSeconds, DNS_TTL_STEP_SECONDS);
		setTtlSeconds(nextTtl);
		setRevealed(0);

		if (nextTtl === 0) {
			setCache("cold");
			setExpired(true);
		}
	};

	return (
		<DemoSection
			title="Demo 1: DNS lookup"
			description="Before the browser can connect, it needs the server's IP address. A typical cold lookup starts at the local caches, then walks from the recursive resolver to the root, the TLD, and the authoritative server. A warm cache entry has a TTL: when it expires, the next lookup must walk the chain again."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap items-end justify-between gap-4">
					<fieldset className="m-0 min-w-0 border-0 p-0 space-y-2">
						<legend className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
							Cache state
						</legend>
						<div className="flex gap-2">
							{CACHE_OPTIONS.map((option) => (
								<button
									key={option.value}
									type="button"
									aria-pressed={cache === option.value}
									onClick={() => chooseCache(option.value)}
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

					<button
						type="button"
						onClick={runNext}
						className="px-4 py-2 rounded-lg text-sm font-semibold bg-teal-600 hover:bg-teal-500 text-on-accent transition-colors"
					>
						{finished
							? "Run lookup again"
							: revealed > 0
								? "Next hop"
								: "Run lookup"}
					</button>
				</div>

				{cache === "warm" && (
					<div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-zinc-700 bg-zinc-900 p-3">
						<div>
							<p className="text-xs text-zinc-400">Cache entry TTL</p>
							<p className="text-lg font-semibold text-teal-300">
								{ttlSeconds} s
							</p>
							<p className="text-xs text-zinc-500">
								TTL is how long a cached DNS answer may stay before the browser
								asks again.
							</p>
						</div>
						<button
							type="button"
							onClick={waitOneStep}
							className="px-4 py-2 rounded-lg text-sm font-semibold bg-zinc-700 hover:bg-zinc-600 text-zinc-50 transition-colors"
						>
							Wait {DNS_TTL_STEP_SECONDS} s
						</button>
					</div>
				)}

				{expired && (
					<output className="block rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-200">
						TTL expired. The cached answer was removed, so the next lookup
						starts cold.
					</output>
				)}

				<div className="grid grid-cols-2 gap-3">
					<div className="rounded-lg border border-zinc-700 bg-zinc-900 p-3">
						<p className="text-xs text-zinc-400">Queries sent</p>
						<p className="text-2xl font-semibold text-teal-300">
							{queriesSent}
						</p>
					</div>
					<div className="rounded-lg border border-zinc-700 bg-zinc-900 p-3">
						<p className="text-xs text-zinc-400">Estimated latency</p>
						<p className="text-2xl font-semibold text-teal-300">
							{latencyMs} ms
						</p>
					</div>
				</div>

				<div>
					<div className="flex items-center justify-between text-xs text-zinc-500">
						<span>
							{finished
								? "Lookup complete"
								: revealed > 0
									? "Lookup in progress"
									: "Ready to start"}
						</span>
						<span className="font-mono">
							Step {revealed} of {lookup.steps.length}
						</span>
					</div>

					<ol className="mt-3 space-y-2">
						{lookup.steps.map((step, index) => {
							const done = index < revealed;
							const upNext = index === revealed;

							return (
								<li
									key={step.id}
									aria-current={upNext ? "step" : undefined}
									className={`rounded-lg border px-3 py-2.5 transition-colors ${
										done
											? "border-teal-500/30 bg-teal-500/5"
											: upNext
												? "border-zinc-600 bg-zinc-800/60"
												: "border-zinc-800 bg-zinc-900/40"
									}`}
								>
									<div className="flex items-center justify-between gap-2">
										<div className="flex min-w-0 items-center gap-2">
											<span
												className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
													done
														? "border-teal-400 bg-teal-500 text-zinc-950"
														: upNext
															? "border-teal-500/60 text-teal-300"
															: "border-zinc-700 text-zinc-500"
												}`}
											>
												{done ? "✓" : index + 1}
											</span>
											<span
												className={`truncate text-sm font-medium ${
													done || upNext ? "text-zinc-200" : "text-zinc-500"
												}`}
											>
												{step.label}
											</span>
										</div>
										<span
											className={`shrink-0 font-mono text-xs ${
												done ? "text-teal-300" : "text-zinc-500"
											}`}
										>
											{done
												? `${step.latencyMs} ms`
												: upNext
													? "next"
													: "waiting"}
										</span>
									</div>
									<p className="mt-1 ml-8 text-xs text-zinc-500">
										{step.question}
									</p>
									{done && (
										<motion.p
											initial={{ opacity: 0, y: -4 }}
											animate={{ opacity: 1, y: 0 }}
											className="mt-1 ml-8 text-xs text-teal-300"
										>
											↳ {step.answer}
										</motion.p>
									)}
								</li>
							);
						})}
					</ol>
				</div>

				<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3">
					<p className="text-xs font-semibold text-zinc-200">What to notice</p>
					<ul className="mt-1 space-y-1 text-xs text-zinc-400">
						<li>
							A warm browser cache answers in 0 ms with 0 network queries. Its
							TTL decides how long that answer may stay.
						</li>
						<li>
							When the TTL reaches 0, the cached answer is removed and the next
							lookup starts cold.
						</li>
						<li>
							This is a typical cold lookup, not a fixed rule. A cached answer
							in the OS or the resolver would stop the walk earlier.
						</li>
					</ul>
				</div>
			</div>
		</DemoSection>
	);
}
