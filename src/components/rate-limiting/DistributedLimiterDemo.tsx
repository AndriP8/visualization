import { motion } from "motion/react";
import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import {
	type CounterMode,
	evaluateDistributed,
	type ServerLoad,
} from "./limiter";

const LIMIT = 5;
const SERVERS: ServerLoad[] = [
	{ id: "A", requests: 5 },
	{ id: "B", requests: 5 },
	{ id: "C", requests: 5 },
];
const TOTAL_REQUESTS = SERVERS.reduce(
	(sum, server) => sum + server.requests,
	0,
);
const REQUEST_SLOTS = Array.from({ length: LIMIT }, (_, index) => ({
	id: index + 1,
}));

export function DistributedLimiterDemo() {
	const [mode, setMode] = useState<CounterMode>("local");

	const evaluation = evaluateDistributed({
		servers: SERVERS,
		limit: LIMIT,
		mode,
	});
	const rateMultiple = evaluation.accepted / LIMIT;

	return (
		<DemoSection
			title="Demo 5: Distributed limiter — local vs shared counters"
			description="Three app servers receive the same 15-request burst, five each. Local counters enforce the limit three times over; one shared counter enforces it once."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap items-center gap-2">
					<button
						type="button"
						aria-pressed={mode === "local"}
						onClick={() => setMode("local")}
						className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
							mode === "local"
								? "border-rose-500/40 bg-rose-500/15 text-rose-200"
								: "border-zinc-800 text-zinc-400 hover:border-zinc-700"
						}`}
					>
						Local counters
					</button>
					<button
						type="button"
						aria-pressed={mode === "shared"}
						onClick={() => setMode("shared")}
						className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
							mode === "shared"
								? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
								: "border-zinc-800 text-zinc-400 hover:border-zinc-700"
						}`}
					>
						Shared counter
					</button>
					<span className="text-xs text-zinc-500">
						Limit: {LIMIT} requests per window
					</span>
				</div>

				<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
					<Stat
						label="Accepted"
						value={evaluation.accepted}
						testId="distributed-accepted"
					/>
					<Stat
						label="Rejected"
						value={evaluation.rejected}
						testId="distributed-rejected"
					/>
					<Stat label="Burst" value={TOTAL_REQUESTS} />
					<Stat
						label="Rate vs limit"
						value={`${rateMultiple.toFixed(0)}× limit`}
						testId="distributed-rate"
					/>
				</div>

				<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-5">
					<div className="mx-auto max-w-md rounded-lg border border-blue-500/30 bg-blue-500/10 p-4 text-center">
						<p className="text-sm font-semibold text-blue-100">
							15-request burst
						</p>
						<p className="mt-1 text-xs text-zinc-400">
							Five requests reach each server
						</p>
					</div>

					<div className="mx-auto my-3 h-6 w-px bg-zinc-700" />

					<div className="grid gap-3 sm:grid-cols-3">
						{evaluation.servers.map((server) => (
							<div
								key={server.id}
								className="rounded-lg border border-zinc-800 bg-zinc-900 p-4"
							>
								<div className="flex items-center justify-between gap-2">
									<h4 className="text-sm font-semibold text-zinc-200">
										Server {server.id}
									</h4>
									<span
										className={`rounded-full px-2 py-0.5 text-xs ${
											server.rejected === 0
												? "bg-emerald-500/15 text-emerald-300"
												: "bg-rose-500/15 text-rose-300"
										}`}
									>
										{server.accepted} / {server.requests}
									</span>
								</div>
								<p className="mt-2 text-xs text-zinc-500">
									{mode === "local"
										? `Local counter: ${server.accepted} / ${LIMIT}`
										: "Uses the shared counter"}
								</p>
								<div className="mt-3 flex flex-wrap gap-1.5">
									{REQUEST_SLOTS.slice(0, server.requests).map(
										(slot, index) => {
											const accepted = index < server.accepted;
											return (
												<span
													key={slot.id}
													title={`Request ${slot.id}: ${accepted ? "accepted" : "rejected"}`}
													className={`inline-flex h-7 w-7 items-center justify-center rounded-md border text-xs ${
														accepted
															? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
															: "border-rose-500/30 bg-rose-500/10 text-rose-200"
													}`}
												>
													<span aria-hidden="true">{accepted ? "✓" : "✗"}</span>
													<span className="sr-only">
														{`Request ${slot.id}: ${accepted ? "accepted" : "rejected"}`}
													</span>
												</span>
											);
										},
									)}
								</div>
							</div>
						))}
					</div>

					<motion.div
						key={mode}
						initial={{ opacity: 0, y: 4 }}
						animate={{ opacity: 1, y: 0 }}
						className={`mt-4 rounded-lg border px-4 py-3 text-sm ${
							mode === "local"
								? "border-rose-500/30 bg-rose-500/10 text-rose-100"
								: "border-emerald-500/30 bg-emerald-500/10 text-emerald-100"
						}`}
					>
						{mode === "local" ? (
							<>
								<span className="font-semibold">Local counters: </span>
								Each server has its own {LIMIT}-request budget and never sees
								the others. The service accepts {evaluation.accepted} requests,{" "}
								{rateMultiple.toFixed(0)}× the intended limit.
							</>
						) : (
							<>
								<span className="font-semibold">Shared counter: </span>
								All three servers spend one {LIMIT}-request budget. The service
								accepts exactly {evaluation.accepted} requests.
								<span className="mt-1 block text-xs text-emerald-200/80">
									The shared increment must be atomic: two servers must not read
									the same count and both add one.
								</span>
							</>
						)}
					</motion.div>
				</div>

				<ShikiCode
					language="javascript"
					showLineNumbers={false}
					className="text-xs"
					code={`// Local: every server keeps its own counter
if (localCount < limit) {
  localCount += 1;
  allow();
}

// Shared: one counter for the whole service
const next = atomicIncrement("limit:client-42");
if (next <= limit) {
  allow();
}
// The increment must be atomic, or two servers can both
// read 4, both write 5, and accept one extra request.`}
				/>

				<p className="text-xs text-zinc-500">
					One window is shown. A real shared key includes the window start (for
					example, <code>limit:client-42:1730000000</code>) and expires with it;
					otherwise the counter never resets.
				</p>

				<div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
					<div className="flex items-start gap-3">
						<div className="text-2xl">💡</div>
						<div>
							<h4 className="mb-1 font-semibold text-amber-300">
								What to notice
							</h4>
							<p className="text-sm text-zinc-300">
								A local counter only knows the traffic that reached that server.
								Spread one client's burst across three servers and each server
								approves its share, so the service accepts three times the
								intended rate. A shared counter makes the limit global, at the
								cost of an extra network hop and one coordination point. The
								increment must be atomic; otherwise two servers can both decide
								the budget has room.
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
