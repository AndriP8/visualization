import { motion } from "motion/react";
import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import {
	type OutboxFailure,
	type OutboxMode,
	type OutboxSnapshot,
	type OutboxVerdictKind,
	simulateOutbox,
} from "./outbox";

const MODES: { id: OutboxMode; label: string }[] = [
	{ id: "dual-write", label: "Dual write" },
	{ id: "outbox", label: "Transactional outbox" },
];

const FAILURES: { id: OutboxFailure; label: string }[] = [
	{ id: "none", label: "No failure" },
	{ id: "after-db", label: "Crash after DB commit" },
	{ id: "after-publish", label: "Crash after publish" },
];

const DB_LABEL: Record<OutboxSnapshot["db"], string> = {
	empty: "No row",
	pending: "Uncommitted",
	committed: "Order committed",
	"rolled-back": "Rolled back",
};

const QUEUE_LABEL: Record<OutboxSnapshot["queue"], string> = {
	empty: "Empty",
	published: "1 message",
	duplicate: "2 messages (duplicate)",
};

const VERDICT_STYLE: Record<OutboxVerdictKind, string> = {
	consistent: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
	lost: "border-rose-500/40 bg-rose-500/10 text-rose-300",
	phantom: "border-rose-500/40 bg-rose-500/10 text-rose-300",
	pending: "border-amber-500/40 bg-amber-500/10 text-amber-300",
	recovered: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
	duplicate: "border-amber-500/40 bg-amber-500/10 text-amber-300",
};

export function OutboxDemo() {
	const [mode, setMode] = useState<OutboxMode>("dual-write");
	const [failure, setFailure] = useState<OutboxFailure>("after-db");
	const [relayRetried, setRelayRetried] = useState(false);
	const [step, setStep] = useState(0);

	const run = simulateOutbox({ mode, failure, relayRetried });
	const safeStep = Math.min(step, run.stages.length - 1);
	const stage = run.stages[safeStep];
	const atEnd = safeStep === run.stages.length - 1;
	const canRestartRelay =
		mode === "outbox" && failure !== "none" && !relayRetried && atEnd;

	const changeMode = (next: OutboxMode) => {
		setMode(next);
		setStep(0);
		setRelayRetried(false);
	};

	const changeFailure = (next: OutboxFailure) => {
		setFailure(next);
		setStep(0);
		setRelayRetried(false);
	};

	return (
		<DemoSection
			title="Demo 6: The transactional outbox"
			description="A service must save an order and publish an event. Doing them as two separate writes creates a window where one succeeds and the other fails."
		>
			<div className="space-y-5">
				<div className="grid gap-4 md:grid-cols-2">
					<div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
						<h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
							How the event is sent
						</h4>
						<div className="mt-3 flex flex-wrap gap-2">
							{MODES.map((item) => (
								<button
									key={item.id}
									type="button"
									aria-pressed={mode === item.id}
									onClick={() => changeMode(item.id)}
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
						<p className="mt-3 text-xs leading-relaxed text-zinc-500">
							{mode === "dual-write"
								? "The database write and the queue publish are separate operations, so either one can succeed alone."
								: "The transactional outbox writes the order row and an outbox row in one transaction. A relay publishes the outbox row after the commit."}
						</p>
					</div>

					<div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
						<h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
							Where does the process die?
						</h4>
						<div className="mt-3 flex flex-wrap gap-2">
							{FAILURES.map((item) => (
								<button
									key={item.id}
									type="button"
									aria-pressed={failure === item.id}
									onClick={() => changeFailure(item.id)}
									className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
										failure === item.id
											? "border-rose-500/40 bg-rose-500/15 text-rose-300"
											: "border-zinc-800 text-zinc-400 hover:border-zinc-700"
									}`}
								>
									{item.label}
								</button>
							))}
						</div>
						<p className="mt-3 text-xs leading-relaxed text-zinc-500">
							{failure === "none" && "No process dies."}
							{failure === "after-db" &&
								"The process dies after the database commit and before the next step."}
							{failure === "after-publish" &&
								(mode === "dual-write"
									? "This service publishes first. The database write then fails and rolls back."
									: "The relay publishes, then dies before it marks the outbox row sent.")}
						</p>
					</div>
				</div>

				<div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div>
							<div className="text-xs uppercase tracking-wider text-zinc-500">
								Step {safeStep + 1} of {run.stages.length}
							</div>
							<h4 className="mt-1 text-base font-semibold text-zinc-50">
								{stage.title}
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
										Math.min(run.stages.length - 1, previous + 1),
									)
								}
								disabled={atEnd}
								className="rounded-lg bg-blue-500 px-3 py-2 text-xs font-semibold text-zinc-950 transition-colors hover:bg-blue-400 disabled:cursor-not-allowed disabled:opacity-40"
							>
								Next step
							</button>
							<button
								type="button"
								onClick={() => {
									setStep(0);
									setRelayRetried(false);
								}}
								className="rounded-lg border border-zinc-700 px-3 py-2 text-xs text-zinc-300 transition-colors hover:border-zinc-600"
							>
								Restart
							</button>
						</div>
					</div>

					<div className="mt-4 grid gap-3 sm:grid-cols-3">
						<StateCard
							label="Database"
							value={DB_LABEL[stage.state.db]}
							active={stage.state.db === "committed"}
							bad={stage.state.db === "rolled-back"}
						/>
						<StateCard
							label="Outbox table"
							value={
								mode === "dual-write"
									? "Not used"
									: stage.state.outbox === "none"
										? "No row"
										: stage.state.outbox === "pending"
											? "1 pending row"
											: "1 sent row"
							}
							active={stage.state.outbox === "sent"}
							bad={false}
						/>
						<StateCard
							label="Queue"
							value={QUEUE_LABEL[stage.state.queue]}
							active={stage.state.queue === "published"}
							bad={stage.state.queue === "duplicate"}
						/>
					</div>

					<motion.p
						key={`${mode}-${failure}-${relayRetried}-${safeStep}`}
						initial={{ opacity: 0, y: 4 }}
						animate={{ opacity: 1, y: 0 }}
						className="mt-4 text-sm leading-relaxed text-zinc-300"
					>
						{stage.detail}
					</motion.p>

					<div className="mt-4 flex flex-wrap items-center gap-2">
						{canRestartRelay && (
							<button
								type="button"
								onClick={() => setRelayRetried(true)}
								className="rounded-lg border border-blue-500/40 bg-blue-500/15 px-3 py-2 text-xs font-medium text-blue-300 transition-colors hover:bg-blue-500/25"
							>
								Restart the relay
							</button>
						)}
						{atEnd && (
							<span
								className={`rounded-md border px-3 py-2 text-sm ${VERDICT_STYLE[run.verdict.kind]}`}
							>
								{run.verdict.label}: {run.verdict.detail}
							</span>
						)}
					</div>
				</div>

				<ShikiCode
					language="javascript"
					showLineNumbers={false}
					className="text-xs"
					code={`await db.transaction(async (tx) => {
  await tx.orders.insert(order);
  await tx.outbox.insert({ topic: "orders", payload: order });
});

// A separate relay publishes after the commit
for (const row of await db.outbox.findPending()) {
  await queue.publish(row.topic, row.payload);
  await db.outbox.markSent(row.id); // may publish twice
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
								A dual write has two failure windows: the message can be missing
								while the order exists, or the message can be published while
								the order rolls back. The outbox closes both by making one
								transaction the source of truth. The relay may publish twice, so
								this pattern is at-least-once and the consumer needs an
								idempotency key.
							</p>
						</div>
					</div>
				</div>
			</div>
		</DemoSection>
	);
}

function StateCard({
	label,
	value,
	active,
	bad,
}: {
	label: string;
	value: string;
	active: boolean;
	bad: boolean;
}) {
	const tone = bad
		? "border-rose-500/30 bg-rose-500/5 text-rose-300"
		: active
			? "border-emerald-500/25 bg-emerald-500/5 text-emerald-300"
			: "border-zinc-800 bg-zinc-900/60 text-zinc-300";

	return (
		<div className={`rounded-md border p-3 ${tone}`}>
			<div className="text-[11px] uppercase tracking-wider text-zinc-500">
				{label}
			</div>
			<p className="mt-1 text-sm">{value}</p>
		</div>
	);
}
