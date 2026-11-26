import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import {
	type OrderingMode,
	type OrderingView,
	simulateOrdering,
} from "./queue";

const MODES: { id: OrderingMode; label: string }[] = [
	{ id: "shared", label: "Shared queue" },
	{ id: "partitioned", label: "Partition by key" },
];

export function OrderingDemo() {
	const [mode, setMode] = useState<OrderingMode>("shared");
	const view = simulateOrdering(mode);
	const staleAccounts = view.accounts.filter((account) => account.stale);

	return (
		<DemoSection
			title="Demo 3: Ordering with parallel consumers"
			description="Two consumers process the same queue in parallel. Without a key rule, two updates to one account can be applied in the wrong order."
		>
			<div className="space-y-5">
				<div className="flex flex-wrap gap-2">
					{MODES.map((item) => (
						<button
							key={item.id}
							type="button"
							aria-pressed={mode === item.id}
							onClick={() => setMode(item.id)}
							className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
								mode === item.id
									? "border-blue-500/40 bg-blue-500/15 text-blue-300"
									: "border-zinc-800 text-zinc-400 hover:border-zinc-700"
							}`}
						>
							{item.label}
						</button>
					))}
				</div>

				<p className="text-sm leading-relaxed text-zinc-400">
					{mode === "shared"
						? "Both consumers pull from one queue. Consumer 2 finishes first in this run, so it applies later events while consumer 1 is still working on event 1."
						: "The partition key decides which ordered stream a message belongs to. Every event for Account 42 goes to consumer 1, and every event for Account 17 goes to consumer 2."}
				</p>

				<div className="grid gap-4 md:grid-cols-2">
					<ConsumerLane
						name="Consumer 1"
						subtitle="slower in this run"
						consumer={1}
						view={view}
					/>
					<ConsumerLane
						name="Consumer 2"
						subtitle="faster in this run"
						consumer={2}
						view={view}
					/>
				</div>

				<div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
					<h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
						Applied in this order
					</h4>
					<div className="mt-3 flex flex-wrap items-center gap-2">
						{view.applyOrder.map((eventId, index) => {
							const assignment = view.assignments.find(
								(item) => item.event.id === eventId,
							);
							return (
								<span key={eventId} className="flex items-center gap-2">
									<span
										className={`rounded-md border px-2 py-1 font-mono text-xs ${
											index === 0
												? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
												: "border-zinc-700 bg-zinc-900 text-zinc-300"
										}`}
									>
										#{eventId}
										<span className="ml-1.5 text-[10px] text-zinc-500">
											{assignment?.event.keyLabel}
										</span>
									</span>
									{index < view.applyOrder.length - 1 && (
										<span className="text-zinc-600">→</span>
									)}
								</span>
							);
						})}
					</div>
				</div>

				<div className="grid gap-3 sm:grid-cols-2">
					{view.accounts.map((account) => (
						<div
							key={account.key}
							className={`rounded-lg border p-4 ${
								account.stale
									? "border-rose-500/30 bg-rose-500/5"
									: "border-emerald-500/25 bg-emerald-500/5"
							}`}
						>
							<div className="flex items-center justify-between gap-2">
								<h4 className="text-sm font-semibold text-zinc-100">
									{account.keyLabel}
								</h4>
								<span
									className={`rounded border px-1.5 py-0.5 text-[11px] ${
										account.stale
											? "border-rose-500/30 bg-rose-500/10 text-rose-300"
											: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
									}`}
								>
									{account.stale ? "STALE" : "IN ORDER"}
								</span>
							</div>
							<div className="mt-3 space-y-1.5 text-xs">
								<div className="flex justify-between gap-2">
									<span className="text-zinc-500">Final value</span>
									<span className="text-right font-mono text-zinc-200">
										{account.finalValue} (v{account.finalVersion})
									</span>
								</div>
								<div className="flex justify-between gap-2">
									<span className="text-zinc-500">Latest write</span>
									<span className="text-right font-mono text-zinc-400">
										v{account.latestVersion}
									</span>
								</div>
							</div>
							<p className="mt-2 text-[11px] leading-relaxed text-zinc-400">
								{account.stale
									? "The older write was applied after the newer one, so it overwrote it."
									: "The writes were applied in version order."}
							</p>
						</div>
					))}
				</div>

				{staleAccounts.length > 0 && (
					<div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-200">
						Out of order:{" "}
						{staleAccounts.map((account) => account.keyLabel).join(", ")}. A
						shared queue coordinates delivery, not the order in which two
						consumers finish.
					</div>
				)}

				<div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
					<div className="flex items-start gap-3">
						<div className="text-2xl">💡</div>
						<div>
							<h4 className="mb-1 font-semibold text-amber-300">
								What to notice
							</h4>
							<p className="text-sm text-zinc-300">
								A partition key keeps all events for one key on one consumer, so
								per-key order survives. The trade-off is parallelism: that
								consumer processes the key's events one at a time, and a hot key
								can overload it. Other keys still run on other consumers.
							</p>
						</div>
					</div>
				</div>
			</div>
		</DemoSection>
	);
}

function ConsumerLane({
	name,
	subtitle,
	consumer,
	view,
}: {
	name: string;
	subtitle: string;
	consumer: 1 | 2;
	view: OrderingView;
}) {
	const items = view.assignments.filter(
		(assignment) => assignment.consumer === consumer,
	);

	return (
		<div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
			<div className="flex flex-wrap items-baseline justify-between gap-2">
				<h4 className="text-sm font-semibold text-zinc-100">{name}</h4>
				<span className="text-[11px] text-zinc-500">{subtitle}</span>
			</div>
			<ul className="mt-3 space-y-2">
				{items.map((assignment) => (
					<li
						key={assignment.event.id}
						className="rounded-md border border-zinc-800 bg-zinc-900/60 px-3 py-2"
					>
						<div className="flex flex-wrap items-baseline justify-between gap-2">
							<span className="font-mono text-xs text-zinc-300">
								#{assignment.event.id}
							</span>
							<span className="text-[11px] text-zinc-500">
								{assignment.event.keyLabel}
							</span>
						</div>
						<div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
							<span className="font-mono text-[11px] text-zinc-400">
								{assignment.event.value}
							</span>
							<span className="rounded border border-zinc-700 px-1.5 py-0.5 text-[10px] text-zinc-400">
								v{assignment.event.version}
							</span>
						</div>
					</li>
				))}
			</ul>
		</div>
	);
}
