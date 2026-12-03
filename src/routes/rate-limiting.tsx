import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { DistributedLimiterDemo } from "../components/rate-limiting/DistributedLimiterDemo";
import { LeakyBucketDemo } from "../components/rate-limiting/LeakyBucketDemo";
import { LimiterScopeDemo } from "../components/rate-limiting/LimiterScopeDemo";
import { TokenBucketDemo } from "../components/rate-limiting/TokenBucketDemo";
import { WindowComparisonDemo } from "../components/rate-limiting/WindowComparisonDemo";
import { PageHeader } from "../components/shared/PageHeader";

export const Route = createFileRoute("/rate-limiting")({
	component: RateLimitingPage,
});

const ALGORITHMS = [
	{
		name: "Token bucket",
		burst: "Allowed up to the bucket capacity",
		output: "As fast as requests arrive",
		state: "Token count plus last refill time",
		fit: "Public APIs that can tolerate short bursts",
	},
	{
		name: "Leaky bucket",
		burst: "Queued until the queue fills",
		output: "At most the drain rate",
		state: "Queue plus drain timer",
		fit: "Protecting a downstream at a fixed rate",
	},
	{
		name: "Fixed window",
		burst: "Up to twice the limit at a boundary",
		output: "Immediate, up to the limit",
		state: "One counter per window",
		fit: "Coarse limits when a boundary spike is acceptable",
	},
	{
		name: "Sliding window log",
		burst: "Counts the trailing window from each request",
		output: "Immediate, up to the trailing-window limit",
		state: "Up to limit timestamps with a rolling log",
		fit: "Fair per-client limits where boundary spikes matter",
	},
] as const;

function RateLimitingPage() {
	return (
		<div className="max-w-6xl mx-auto space-y-8">
			<PageHeader
				topic={{ label: "System Design", color: "blue" }}
				title="Rate Limiting Algorithms"
				subtitle="A rate limiter protects a service by capping how much traffic a client can send in a window. The algorithms differ in how they treat bursts."
				gradient={{ from: "blue-400", to: "sky-400" }}
				explanation={{
					content: (
						<div className="space-y-2 text-sm text-zinc-300">
							<p>
								A rate limiter caps how many requests a client may send in a
								window so one client cannot consume the whole service. A{" "}
								<span className="text-blue-300 font-medium">burst</span> is many
								requests arriving close together; a{" "}
								<span className="text-blue-300 font-medium">window</span> is the
								time range the limit applies to, such as 100 requests per
								minute. Limiter scope is what the limit is counted per: an IP, a
								user, an API key, a route, or the whole service.
							</p>
							<p>
								The algorithms differ in burst behavior. A{" "}
								<span className="text-blue-300 font-medium">token bucket</span>{" "}
								stores allowance that refills at a steady refill rate — tokens
								added per unit of time — and spends one token per request, so it
								admits a burst up to its capacity. A{" "}
								<span className="text-blue-300 font-medium">leaky bucket</span>{" "}
								queues requests and drains them at a fixed maximum drain rate —
								requests released per unit of time — so it smooths output but
								adds wait time. A fixed window counts requests in clock-aligned
								windows and can allow twice the limit around a boundary; a{" "}
								<span className="text-blue-300 font-medium">
									sliding window log
								</span>{" "}
								looks back over the trailing window from each request and closes
								that gap with more state.
							</p>
							<p className="text-zinc-400">
								The demos cover token bucket, leaky bucket, fixed windows versus
								the sliding-window log, limiter scope, and{" "}
								<span className="text-blue-300 font-medium">
									distributed limiter
								</span>{" "}
								enforcement across app servers.
							</p>
						</div>
					),
				}}
			/>

			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				transition={{ delay: 0.2, duration: 0.4 }}
				className="space-y-8"
			>
				<TokenBucketDemo />
				<LeakyBucketDemo />
				<WindowComparisonDemo />
				<LimiterScopeDemo />
				<DistributedLimiterDemo />

				<section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
					<h3 className="text-lg font-semibold text-zinc-50">
						Choosing a limiter
					</h3>
					<p className="mt-2 text-sm text-zinc-400">
						Each algorithm makes a different trade-off between burst tolerance,
						output smoothness, and state. No algorithm is universally best.
					</p>
					<div className="mt-4 grid gap-4 md:grid-cols-2">
						{ALGORITHMS.map((algorithm) => (
							<div
								key={algorithm.name}
								className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-4"
							>
								<h4 className="font-semibold text-blue-200">
									{algorithm.name}
								</h4>
								<dl className="mt-3 space-y-2 text-sm text-zinc-300">
									<div className="flex gap-2">
										<dt className="w-16 shrink-0 text-zinc-500">Bursts</dt>
										<dd>{algorithm.burst}</dd>
									</div>
									<div className="flex gap-2">
										<dt className="w-16 shrink-0 text-zinc-500">Output</dt>
										<dd>{algorithm.output}</dd>
									</div>
									<div className="flex gap-2">
										<dt className="w-16 shrink-0 text-zinc-500">State</dt>
										<dd>{algorithm.state}</dd>
									</div>
									<div className="flex gap-2">
										<dt className="w-16 shrink-0 text-zinc-500">Good fit</dt>
										<dd>{algorithm.fit}</dd>
									</div>
								</dl>
							</div>
						))}
					</div>
					<p className="mt-4 text-sm text-zinc-400">
						Scope and enforcement matter as much as the algorithm. Choose what
						to count per client, then decide whether a local counter is accurate
						enough or whether every server must share one budget.
					</p>
				</section>
			</motion.div>
		</div>
	);
}
