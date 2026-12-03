import { motion } from "motion/react";
import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import {
	buildDeliveryTimeline,
	type CrashPoint,
	type DeliveryGuarantee,
	type DeliveryScenario,
} from "./queue";

const GUARANTEES: { id: DeliveryGuarantee; label: string }[] = [
	{ id: "at-most-once", label: "At-most-once" },
	{ id: "at-least-once", label: "At-least-once" },
];

const CRASH_POINTS: { id: CrashPoint; label: string }[] = [
	{ id: "none", label: "No crash" },
	{ id: "before-processing", label: "Crash before processing" },
	{ id: "after-processing", label: "Crash before ack" },
];

const QUEUE_LABELS = {
	"in-flight": "Message still held by the queue",
	removed: "Message removed from the queue",
	empty: "Queue has nothing left",
} as const;

export function AckFailureDemo() {
	const [scenario, setScenario] = useState<DeliveryScenario>({
		guarantee: "at-least-once",
		crashPoint: "after-processing",
		idempotent: false,
	});
	const [step, setStep] = useState(0);

	const timeline = buildDeliveryTimeline(scenario);
	const stages = timeline.stages;
	const safeStep = Math.min(step, stages.length - 1);
	const atEnd = safeStep === stages.length - 1;
	const current = stages[safeStep];

	const changeScenario = (patch: Partial<DeliveryScenario>) => {
		setScenario((previous) => ({ ...previous, ...patch }));
		setStep(0);
	};

	const outcome = timeline.lost
		? {
				tone: "border-rose-500/40 bg-rose-500/10 text-rose-300",
				label: "Outcome: the message was lost.",
			}
		: timeline.effects > 1
			? {
					tone: "border-amber-500/40 bg-amber-500/10 text-amber-300",
					label: "Outcome: the effect was applied twice.",
				}
			: timeline.duplicateDeliveries > 0
				? {
						tone: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
						label: "Outcome: one effect, despite a duplicate delivery.",
					}
				: {
						tone: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
						label: "Outcome: one effect, no duplicate.",
					};

	return (
		<DemoSection
			title="Demo 4: Acknowledgements and delivery guarantees"
			description="A consumer acknowledges a message by telling the queue the work is done. The moment the queue removes the message decides whether a crash loses it or repeats it."
		>
			<div className="space-y-6">
				<div className="grid gap-4 md:grid-cols-2">
					<div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
						<h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
							Delivery guarantee
						</h4>
						<div className="mt-3 flex flex-wrap gap-2">
							{GUARANTEES.map((guarantee) => (
								<button
									key={guarantee.id}
									type="button"
									aria-pressed={scenario.guarantee === guarantee.id}
									onClick={() => changeScenario({ guarantee: guarantee.id })}
									className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
										scenario.guarantee === guarantee.id
											? "border-blue-500/40 bg-blue-500/15 text-blue-300"
											: "border-zinc-800 text-zinc-400 hover:border-zinc-700"
									}`}
								>
									{guarantee.label}
								</button>
							))}
						</div>
						<p className="mt-3 text-xs leading-relaxed text-zinc-500">
							{scenario.guarantee === "at-most-once"
								? "At-most-once removes the message before the handler runs."
								: "At-least-once removes the message only after an acknowledgement."}
						</p>
					</div>

					<div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
						<h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
							Where does the consumer crash?
						</h4>
						<div className="mt-3 flex flex-wrap gap-2">
							{CRASH_POINTS.map((point) => (
								<button
									key={point.id}
									type="button"
									aria-pressed={scenario.crashPoint === point.id}
									onClick={() => changeScenario({ crashPoint: point.id })}
									className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
										scenario.crashPoint === point.id
											? "border-rose-500/40 bg-rose-500/15 text-rose-300"
											: "border-zinc-800 text-zinc-400 hover:border-zinc-700"
									}`}
								>
									{point.id === "after-processing" &&
									scenario.guarantee === "at-most-once"
										? "Crash after processing"
										: point.label}
								</button>
							))}
						</div>
						{scenario.guarantee === "at-least-once" && (
							<button
								type="button"
								aria-pressed={scenario.idempotent}
								onClick={() =>
									changeScenario({ idempotent: !scenario.idempotent })
								}
								className={`mt-3 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
									scenario.idempotent
										? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
										: "border-zinc-800 text-zinc-400 hover:border-zinc-700"
								}`}
							>
								Idempotency key: {scenario.idempotent ? "on" : "off"}
							</button>
						)}
						<p className="mt-3 text-xs leading-relaxed text-zinc-500">
							{scenario.guarantee === "at-least-once"
								? "With a key, the consumer records each message and skips work it has already done."
								: "At-most-once has no retry, so the idempotency key changes nothing."}
						</p>
					</div>
				</div>

				<div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div>
							<div className="text-xs uppercase tracking-wider text-zinc-500">
								Step {safeStep + 1} of {stages.length}
							</div>
							<h4 className="mt-1 text-base font-semibold text-zinc-50">
								{current.title}
							</h4>
						</div>
						<div className="flex flex-wrap gap-2">
							<button
								type="button"
								onClick={() => setStep((previous) => Math.max(0, previous - 1))}
								disabled={safeStep === 0}
								className="rounded-lg border border-zinc-700 px-3 py-2 text-xs text-zinc-300 transition-colors hover:border-zinc-600 disabled:cursor-not-allowed disabled:opacity-40"
							>
								Previous step
							</button>
							<button
								type="button"
								onClick={() =>
									setStep((previous) =>
										Math.min(stages.length - 1, previous + 1),
									)
								}
								disabled={atEnd}
								className="rounded-lg bg-blue-500 px-3 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-40"
							>
								Next step
							</button>
							<button
								type="button"
								onClick={() => setStep(0)}
								className="rounded-lg border border-zinc-700 px-3 py-2 text-xs text-zinc-300 transition-colors hover:border-zinc-600"
							>
								Restart
							</button>
						</div>
					</div>

					<div className="mt-4 grid gap-3 sm:grid-cols-3">
						<div className="rounded-md border border-indigo-500/20 bg-indigo-500/5 p-3">
							<div className="text-[11px] uppercase tracking-wider text-indigo-300">
								Queue
							</div>
							<p className="mt-1 text-sm text-zinc-300">
								{QUEUE_LABELS[current.queueState]}
							</p>
						</div>
						<div className="rounded-md border border-zinc-800 bg-zinc-900/60 p-3">
							<div className="text-[11px] uppercase tracking-wider text-zinc-500">
								Effects applied
							</div>
							<p className="mt-1 font-mono text-lg font-semibold text-zinc-100">
								{current.applications}
							</p>
						</div>
						<div className="rounded-md border border-zinc-800 bg-zinc-900/60 p-3">
							<div className="text-[11px] uppercase tracking-wider text-zinc-500">
								Idempotency key
							</div>
							<p className="mt-1 text-sm text-zinc-300">
								{scenario.guarantee === "at-most-once"
									? "Not used"
									: scenario.idempotent
										? "Recorded and checked"
										: "Not recorded"}
							</p>
						</div>
					</div>

					<motion.p
						key={`${scenario.guarantee}-${scenario.crashPoint}-${scenario.idempotent}-${safeStep}`}
						initial={{ opacity: 0, y: 4 }}
						animate={{ opacity: 1, y: 0 }}
						className="mt-4 text-sm leading-relaxed text-zinc-300"
					>
						{current.detail}
					</motion.p>

					{atEnd && (
						<div
							className={`mt-4 rounded-md border px-3 py-2 text-sm ${outcome.tone}`}
						>
							{outcome.label}
						</div>
					)}
				</div>

				<div className="grid gap-3 md:grid-cols-3">
					<GuaranteeCard
						title="At-most-once"
						remove="Removes before processing"
						failure="A crash can lose the message"
						duplicate="Never applies the effect twice"
						tone="border-rose-500/25 bg-rose-500/5 text-rose-300"
					/>
					<GuaranteeCard
						title="At-least-once"
						remove="Removes after acknowledgement"
						failure="A crash before the ack redelivers"
						duplicate="The consumer may see a duplicate"
						tone="border-amber-500/25 bg-amber-500/5 text-amber-300"
					/>
					<GuaranteeCard
						title="At-least-once + idempotency key"
						remove="Removes after acknowledgement"
						failure="A crash before the ack redelivers"
						duplicate="Skips a key it already handled, if the key commits with the effect"
						tone="border-emerald-500/25 bg-emerald-500/5 text-emerald-300"
					/>
				</div>

				<ShikiCode
					language="javascript"
					showLineNumbers={false}
					className="text-xs"
					code={`// At-most-once: remove first, then process
const message = queue.remove();
await process(message); // a crash here loses the message

// At-least-once: process, then remove on ack
const message = queue.reserve();
await process(message);
queue.ack(message); // a crash before ack redelivers the message`}
				/>

				<div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
					<div className="flex items-start gap-3">
						<div className="text-2xl">💡</div>
						<div>
							<h4 className="mb-1 font-semibold text-amber-300">
								What to notice
							</h4>
							<p className="text-sm text-zinc-300">
								At-most-once trades duplicates for loss. At-least-once trades
								loss for duplicates. Most systems pick at-least-once and give
								the consumer an idempotency key, so a redelivery repeats the
								delivery but not the effect. That combination is the common
								practical way to get "effectively once". It only holds if the
								key is written in the same transaction as the effect; a crash
								between the two can still apply the effect twice.
							</p>
						</div>
					</div>
				</div>
			</div>
		</DemoSection>
	);
}

interface GuaranteeCardProps {
	title: string;
	remove: string;
	failure: string;
	duplicate: string;
	tone: string;
}

function GuaranteeCard({
	title,
	remove,
	failure,
	duplicate,
	tone,
}: GuaranteeCardProps) {
	const rows = [
		{ label: "Queue removal", value: remove },
		{ label: "On a crash", value: failure },
		{ label: "Duplicates", value: duplicate },
	];

	return (
		<div className={`rounded-lg border p-4 ${tone}`}>
			<h4 className="text-sm font-semibold">{title}</h4>
			<dl className="mt-3 space-y-2">
				{rows.map((row) => (
					<div key={row.label}>
						<dt className="text-[11px] uppercase tracking-wider text-zinc-500">
							{row.label}
						</dt>
						<dd className="text-xs text-zinc-300">{row.value}</dd>
					</div>
				))}
			</dl>
		</div>
	);
}
