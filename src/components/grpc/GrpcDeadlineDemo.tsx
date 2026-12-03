import { useEffect, useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import {
	callAt,
	DEADLINE_SCENARIOS,
	type DeadlineMode,
	propagateDeadline,
} from "./streaming";

const TICK_MS = 100;
const STEP_MS = 250;

const HOPS = [
	{ name: "Gateway", workMs: 400 },
	{ name: "Orders", workMs: 700 },
	{ name: "Inventory", workMs: 6900 },
];

const MODES: { id: DeadlineMode; label: string; hint: string }[] = [
	{ id: "none", label: "No deadline", hint: "wait as long as it takes" },
	{ id: "deadline", label: "Deadline 3s", hint: "server work takes 8s" },
	{ id: "cancel", label: "Cancellation", hint: "click Cancel call" },
];

function seconds(value: number): string {
	return `${(value / 1000).toFixed(1)}s`;
}

export function GrpcDeadlineDemo() {
	const [mode, setMode] = useState<DeadlineMode>("deadline");
	const [elapsedMs, setElapsedMs] = useState(0);
	const [running, setRunning] = useState(false);
	const [cancelAtMs, setCancelAtMs] = useState<number | null>(null);

	const scenario = { ...DEADLINE_SCENARIOS[mode], cancelAtMs };
	const snapshot = callAt({ scenario, elapsedMs });

	useEffect(() => {
		if (!running) return;
		const timer = setInterval(
			() => setElapsedMs((previous) => previous + STEP_MS),
			TICK_MS,
		);
		return () => clearInterval(timer);
	}, [running]);

	useEffect(() => {
		if (running && snapshot.outcome !== "running") {
			setRunning(false);
		}
	}, [running, snapshot.outcome]);

	const selectMode = (next: DeadlineMode) => {
		setMode(next);
		setElapsedMs(0);
		setCancelAtMs(null);
		setRunning(false);
	};

	const runCall = () => {
		setElapsedMs(0);
		setCancelAtMs(null);
		setRunning(true);
	};

	const cancelCall = () => {
		if (running) setCancelAtMs(elapsedMs);
	};

	const contextSetup =
		mode === "cancel"
			? `ctx, cancel := context.WithCancel(ctx)
defer cancel()

// Cancellation can fire at any time; the signal
// travels to every downstream call.`
			: `ctx, cancel := context.WithTimeout(ctx, 3*time.Second)
defer cancel()

// The deadline travels with the context to every
// downstream call, so each hop knows the time left.`;

	const barColor = match(snapshot.outcome)
		.with("running", () => "bg-teal-400/70")
		.with("ok", () => "bg-emerald-400/80")
		.with("deadline-exceeded", () => "bg-rose-400/80")
		.with("cancelled", () => "bg-amber-400/80")
		.exhaustive();

	const started = running || elapsedMs > 0 || cancelAtMs !== null;

	const status = !started
		? {
				icon: "▶️",
				label: "Ready",
				className: "border-zinc-700 bg-zinc-800/50 text-zinc-300",
				text: "Press Run call. The server needs 8s of work, and each scenario decides when the client stops waiting.",
			}
		: match(snapshot.outcome)
				.with("running", () => ({
					icon: "⏳",
					label: "Running",
					className: "border-teal-500/30 bg-teal-500/10 text-teal-200",
					text: "The client is waiting. The server is still working.",
				}))
				.with("ok", () => ({
					icon: "✅",
					label: "OK",
					className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
					text: `The server finished in ${seconds(scenario.workMs)} and returned OK.`,
				}))
				.with("deadline-exceeded", () => ({
					icon: "⛔",
					label: "DEADLINE_EXCEEDED",
					className: "border-rose-500/40 bg-rose-500/10 text-rose-200",
					text: `The client stopped waiting at ${seconds(
						scenario.deadlineMs ?? 0,
					)}. If the handler observes the cancelled context, its work stops too; the call fails with DEADLINE_EXCEEDED.`,
				}))
				.with("cancelled", () => ({
					icon: "🚫",
					label: "CANCELLED",
					className: "border-amber-500/30 bg-amber-500/10 text-amber-200",
					text: `The client cancelled at ${seconds(
						snapshot.serverWorkMs,
					)}. If the handler observes the cancelled context, its work stops too and the call returns CANCELLED.`,
				}))
				.exhaustive();

	const deadlinePercent =
		scenario.deadlineMs === null
			? null
			: (scenario.deadlineMs / scenario.workMs) * 100;
	const workPercent = (snapshot.serverWorkMs / scenario.workMs) * 100;
	const elapsedPercent = Math.min(
		100,
		(snapshot.elapsedMs / scenario.workMs) * 100,
	);
	const deadlineBudgets = propagateDeadline(3000, HOPS);

	return (
		<DemoSection
			title="Demo 4: Deadlines and cancellation"
			description="A deadline is the absolute time by which a call must finish. Run the call and watch the client give up, the server stop work, and the budget shrink at each downstream hop."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap gap-2">
					{MODES.map((item) => (
						<button
							key={item.id}
							type="button"
							onClick={() => selectMode(item.id)}
							className={`rounded-lg border px-3 py-2 text-left text-sm font-semibold transition-colors ${
								mode === item.id
									? "border-teal-500/40 bg-teal-500/15 text-teal-200"
									: "border-zinc-700 bg-zinc-800 text-zinc-400 hover:border-zinc-600"
							}`}
						>
							<span className="block">{item.label}</span>
							<span className="block text-[11px] font-normal opacity-70">
								{item.hint}
							</span>
						</button>
					))}
				</div>

				<div className="flex flex-wrap gap-2">
					<button
						type="button"
						onClick={runCall}
						className="rounded-lg bg-teal-600 px-4 py-2 text-sm font-semibold text-on-accent transition-colors hover:bg-teal-500"
					>
						{running ? "Restart call" : "Run call"}
					</button>
					<button
						type="button"
						onClick={cancelCall}
						disabled={!running}
						className="rounded-lg border border-amber-500/40 bg-amber-500/10 px-4 py-2 text-sm font-semibold text-amber-200 transition-colors hover:bg-amber-500/20 disabled:cursor-not-allowed disabled:opacity-40"
					>
						Cancel call
					</button>
					<button
						type="button"
						onClick={() => selectMode(mode)}
						className="rounded-lg bg-zinc-700 px-4 py-2 text-sm font-semibold text-zinc-50 transition-colors hover:bg-zinc-600"
					>
						Reset
					</button>
				</div>

				<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
					<div className="flex flex-wrap items-center justify-between gap-2 text-xs">
						<span className="text-zinc-400">
							Client elapsed{" "}
							<span className="font-mono text-zinc-200">
								{seconds(snapshot.elapsedMs)}
							</span>
						</span>
						<span className="text-zinc-400">
							Server work done{" "}
							<span className="font-mono text-zinc-200">
								{seconds(snapshot.serverWorkMs)}
							</span>
						</span>
						<span className="text-zinc-400">
							{snapshot.remainingMs === null
								? "No deadline"
								: `${seconds(snapshot.remainingMs)} left`}
						</span>
					</div>

					<div className="relative mt-8">
						{deadlinePercent !== null ? (
							<span
								className="absolute -top-5 -translate-x-1/2 whitespace-nowrap text-[10px] text-rose-300"
								style={{ left: `${deadlinePercent}%` }}
							>
								deadline {seconds(scenario.deadlineMs ?? 0)}
							</span>
						) : null}
						<div className="h-4 overflow-hidden rounded-full bg-zinc-800">
							<div
								className={`h-full rounded-full transition-all ${barColor}`}
								style={{ width: `${workPercent}%` }}
							/>
						</div>
						<div
							className="absolute -top-1 h-6 w-0.5 bg-white/70"
							style={{ left: `${elapsedPercent}%` }}
						/>
						<div className="mt-1 flex justify-between text-[10px] text-zinc-500">
							<span>0s</span>
							<span>{seconds(scenario.workMs)} of server work</span>
						</div>
					</div>
				</div>

				<output
					className={`flex flex-wrap items-center gap-2 rounded-lg border px-4 py-3 text-sm ${status.className}`}
				>
					<span className="text-base">{status.icon}</span>
					<span className="font-mono font-semibold">{status.label}</span>
					<span className="text-zinc-300">{status.text}</span>
				</output>

				<div className="grid items-start gap-4 lg:grid-cols-2">
					<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
						<h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
							Deadline propagation
						</h4>
						{mode === "deadline" ? (
							<>
								<div className="mt-3 flex flex-wrap items-center gap-1.5">
									{deadlineBudgets.map((hop, index) => (
										<span key={hop.name} className="flex items-center gap-1.5">
											{index > 0 ? (
												<span className="text-zinc-600">→</span>
											) : null}
											<span className="rounded-md border border-teal-500/30 bg-teal-500/5 px-2 py-1 text-xs">
												<span className="text-zinc-200">{hop.name}</span>{" "}
												<span className="font-mono text-teal-300">
													{seconds(hop.budgetMs)}
												</span>
											</span>
										</span>
									))}
								</div>
								<p className="mt-3 text-xs text-zinc-400">
									Each hop receives the time that is left, not a fresh 3s
									timeout. The gateway passed 2600ms to Orders and Orders passed
									1900ms to Inventory.
								</p>
							</>
						) : (
							<p className="mt-3 text-sm text-zinc-400">
								{mode === "none"
									? "With no deadline, every hop can wait forever. A stuck dependency holds the whole call open."
									: "Cancellation needs no deadline. When the caller gives up, the cancellation signal stops the downstream work too."}
							</p>
						)}
					</div>

					<div className="min-w-0">
						<ShikiCode
							language="go"
							code={`${contextSetup}
resp, err := inventory.Reserve(ctx, req)
if status.Code(err) == codes.DeadlineExceeded {
    return status.Error(codes.DeadlineExceeded, "caller gave up")
}

// Server side: stop work when the deadline or a
// cancellation fires.
select {
case <-ctx.Done():
    return nil, status.FromContextError(ctx.Err()).Err()
case result := <-work:
    return result, nil
}`}
							showLineNumbers={false}
							className="text-[11px] sm:text-xs"
						/>
					</div>
				</div>

				<div className="rounded-lg border border-teal-500/20 bg-teal-500/5 p-4 text-sm text-zinc-300">
					<span className="font-semibold text-teal-300">What to notice: </span>A
					deadline is an absolute point in time, not a per-attempt timeout. It
					does not reset for each retry or each service hop. Cancellation is the
					caller saying "stop now"; it should free the server and every
					downstream call, not only the client connection.
				</div>
			</div>
		</DemoSection>
	);
}
