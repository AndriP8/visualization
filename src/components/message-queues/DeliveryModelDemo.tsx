import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import {
	type DeliveryCell,
	type DeliveryModel,
	type DeliveryModelView,
	simulateDeliveryModel,
} from "./queue";

const MODES: { id: DeliveryModel; label: string }[] = [
	{ id: "work-queue", label: "Work queue" },
	{ id: "pubsub", label: "Pub/sub" },
	{ id: "log", label: "Replayable log" },
];

const MODE_COPY: Record<DeliveryModel, { description: string }> = {
	"work-queue": {
		description:
			"Each message goes to one consumer. The two consumers form a consumer group: together they drain the queue, but each message reaches only one member.",
	},
	pubsub: {
		description:
			"Every subscriber gets a copy. Fan-out means one publish reaches every subscriber. A subscriber that is offline misses messages unless it has a durable subscription.",
	},
	log: {
		description:
			"Messages are retained. Each consumer reads at its own offset — its position in the log — so a restart resumes where it stopped.",
	},
};

const CELL_STYLE: Record<DeliveryCell, { label: string; className: string }> = {
	delivered: {
		label: "✓ delivered",
		className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
	},
	replayed: {
		label: "↻ replayed",
		className: "border-blue-500/30 bg-blue-500/10 text-blue-300",
	},
	missed: {
		label: "✕ missed",
		className: "border-rose-500/30 bg-rose-500/10 text-rose-300",
	},
	"not-sent": {
		label: "— not assigned",
		className: "border-zinc-800 bg-zinc-900/60 text-zinc-500",
	},
};

export function DeliveryModelDemo() {
	const [mode, setMode] = useState<DeliveryModel>("work-queue");
	const [restart, setRestart] = useState(true);
	const view = simulateDeliveryModel({ mode, restart });

	return (
		<DemoSection
			title="Demo 2: Work queue, pub/sub, and a replayable log"
			description="The same five events reach consumers in three different ways. Switch the model and restart consumer A to see what each one loses or replays."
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
					<button
						type="button"
						aria-pressed={restart}
						onClick={() => setRestart((previous) => !previous)}
						className={`ml-auto rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
							restart
								? "border-amber-500/40 bg-amber-500/15 text-amber-300"
								: "border-zinc-800 text-zinc-400 hover:border-zinc-700"
						}`}
					>
						{restart ? "✓ Consumer A restarts" : "Restart consumer A"}
					</button>
				</div>

				<div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
					<p className="text-sm text-zinc-300">{MODE_COPY[mode].description}</p>
					{restart && (
						<p className="mt-2 text-xs text-amber-300/90">
							Timeline: consumer A goes offline before m3 and returns before m4.
							The restart applies to every tab.
						</p>
					)}
				</div>

				<div className="grid gap-4 md:grid-cols-2">
					<div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
						<h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
							Events
						</h4>
						<ul className="mt-3 space-y-2">
							{view.events.map((event) => (
								<li
									key={event.id}
									className="rounded-md border border-zinc-800 bg-zinc-900/60 p-2.5"
								>
									<div className="flex flex-wrap items-baseline justify-between gap-2">
										<span className="font-mono text-xs text-zinc-300">
											{event.id}
										</span>
										<span className="text-xs text-zinc-500">{event.label}</span>
									</div>
									<div className="mt-2 flex flex-wrap gap-1.5">
										<CellBadge consumer="A" cell={event.consumerA} />
										<CellBadge consumer="B" cell={event.consumerB} />
									</div>
								</li>
							))}
						</ul>
					</div>

					<div className="space-y-3">
						<ConsumerCard
							name="Consumer A"
							view={view}
							consumer="A"
							note={consumerNote(mode, "A", view, restart)}
						/>
						<ConsumerCard
							name="Consumer B"
							view={view}
							consumer="B"
							note={consumerNote(mode, "B", view, restart)}
						/>
					</div>
				</div>

				<div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
					<div className="flex items-start gap-3">
						<div className="text-2xl">💡</div>
						<div>
							<h4 className="mb-1 font-semibold text-amber-300">
								What to notice
							</h4>
							<p className="text-sm text-zinc-300">
								A work queue spreads messages across a consumer group, so a
								restart only moves work to another member. Pub/sub copies every
								message to every subscriber, but an offline subscriber misses
								what was published meanwhile. A log keeps the messages and
								tracks each consumer's offset, so a restart can replay exactly
								what was missed — at the cost of storing the log.
							</p>
						</div>
					</div>
				</div>
			</div>
		</DemoSection>
	);
}

function CellBadge({
	consumer,
	cell,
}: {
	consumer: string;
	cell: DeliveryCell;
}) {
	const style = CELL_STYLE[cell];

	return (
		<span
			className={`rounded border px-1.5 py-0.5 text-[11px] ${style.className}`}
		>
			{consumer} {style.label}
		</span>
	);
}

function ConsumerCard({
	name,
	view,
	consumer,
	note,
}: {
	name: string;
	view: DeliveryModelView;
	consumer: "A" | "B";
	note: string;
}) {
	const seen = consumer === "A" ? view.consumerASeen : view.consumerBSeen;

	return (
		<div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-4">
			<div className="flex items-center justify-between gap-2">
				<h4 className="text-sm font-semibold text-zinc-100">{name}</h4>
				<span className="font-mono text-xs text-zinc-400">
					{seen} of {view.events.length} events
				</span>
			</div>
			<p className="mt-2 text-xs leading-relaxed text-zinc-400">{note}</p>
		</div>
	);
}

function consumerNote(
	mode: DeliveryModel,
	consumer: "A" | "B",
	view: DeliveryModelView,
	restart: boolean,
): string {
	const missed = view.events.filter((event) =>
		consumer === "A"
			? event.consumerA === "missed"
			: event.consumerB === "missed",
	);
	const replayed = view.events.filter((event) =>
		consumer === "A"
			? event.consumerA === "replayed"
			: event.consumerB === "replayed",
	);

	if (mode === "work-queue") {
		if (consumer === "A") {
			return restart
				? "Handled two messages. While A was offline, its next turn went to B instead. No queued work was lost."
				: "Handled three messages in rotation with B. Each message reaches one consumer.";
		}
		return restart
			? "Handled three messages: m2 and m4 on its normal turns, plus m3 while A was offline. Each message reaches one consumer, not both."
			: "Handled the other two. Each message reaches one consumer, not both.";
	}

	if (mode === "pubsub") {
		if (missed.length > 0) {
			return `Received every message except ${missed.map((event) => event.id).join(", ")}. An offline subscriber has no copy to read later.`;
		}
		return consumer === "A"
			? "Received all five copies. A was online the whole time."
			: "Received all five copies. B was online the whole time.";
	}

	if (consumer === "A") {
		return replayed.length > 0
			? `Read all five. The message published while A was down (${replayed.map((event) => event.id).join(", ")}) was replayed from its saved offset.`
			: "Read all five from its own offset.";
	}
	return restart
		? "Read all five from its own offset. A's restart did not move B's position."
		: "Read all five from its own offset.";
}
