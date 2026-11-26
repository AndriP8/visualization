export type FullQueuePolicy = "block" | "drop";

export interface ThroughputConfig {
	produceRate: number;
	consumeRate: number;
	capacity: number;
	policy: FullQueuePolicy;
}

export interface QueueMessage {
	id: number;
	arrivedAtTick: number;
}

export interface ThroughputState {
	tick: number;
	queue: QueueMessage[];
	pending: QueueMessage[];
	nextId: number;
	accepted: number;
	dropped: number;
	blocked: number;
	delivered: number;
	totalWaitTicks: number;
}

export interface ThroughputStep {
	state: ThroughputState;
	accepted: number;
	dropped: number;
	blocked: number;
	delivered: number;
}

export function createThroughputState(): ThroughputState {
	return {
		tick: 0,
		queue: [],
		pending: [],
		nextId: 0,
		accepted: 0,
		dropped: 0,
		blocked: 0,
		delivered: 0,
		totalWaitTicks: 0,
	};
}

export function stepThroughput(
	state: ThroughputState,
	config: ThroughputConfig,
): ThroughputStep {
	const queue = [...state.queue];
	const pending = [...state.pending];
	let nextId = state.nextId;
	let accepted = 0;
	let dropped = 0;
	let blocked = 0;
	let delivered = 0;
	let totalWaitTicks = state.totalWaitTicks;

	const admit = () => {
		while (queue.length < config.capacity && pending.length > 0) {
			const message = pending.shift();
			if (!message) return;
			queue.push(message);
			accepted++;
		}
	};

	for (let i = 0; i < config.produceRate; i++) {
		const message = { id: nextId, arrivedAtTick: state.tick };

		if (config.policy === "block") {
			// No barging: once anything waits, new messages join the back of the backlog.
			if (queue.length < config.capacity && pending.length === 0) {
				queue.push(message);
				accepted++;
			} else {
				pending.push(message);
				blocked++;
			}
		} else if (queue.length < config.capacity) {
			queue.push(message);
			accepted++;
		} else {
			dropped++;
		}

		nextId++;
	}

	admit();

	for (let i = 0; i < config.consumeRate; i++) {
		const message = queue.shift();
		if (!message) break;
		delivered++;
		totalWaitTicks += state.tick - message.arrivedAtTick;
	}

	// Deliveries free slots, so waiting producers enter in the same tick.
	admit();

	return {
		state: {
			tick: state.tick + 1,
			queue,
			pending,
			nextId,
			accepted: state.accepted + accepted,
			dropped: state.dropped + dropped,
			blocked: state.blocked + blocked,
			delivered: state.delivered + delivered,
			totalWaitTicks,
		},
		accepted,
		dropped,
		blocked,
		delivered,
	};
}

export function averageWait(state: ThroughputState): number {
	return state.delivered === 0 ? 0 : state.totalWaitTicks / state.delivered;
}

export type DeliveryModel = "work-queue" | "pubsub" | "log";

export interface DeliveryEvent {
	id: string;
	label: string;
}

export const DELIVERY_EVENTS: DeliveryEvent[] = [
	{ id: "m1", label: "order.created" },
	{ id: "m2", label: "payment.captured" },
	{ id: "m3", label: "order.shipped" },
	{ id: "m4", label: "order.delivered" },
	{ id: "m5", label: "receipt.sent" },
];

const OFFLINE_MESSAGE_INDEX = 2;

export type DeliveryCell = "delivered" | "replayed" | "missed" | "not-sent";

export interface DeliveryModelView {
	events: {
		id: string;
		label: string;
		consumerA: DeliveryCell;
		consumerB: DeliveryCell;
	}[];
	consumerASeen: number;
	consumerBSeen: number;
}

export function simulateDeliveryModel(input: {
	mode: DeliveryModel;
	restart: boolean;
}): DeliveryModelView {
	const events = DELIVERY_EVENTS.map((event, index) => {
		const aOffline = input.restart && index === OFFLINE_MESSAGE_INDEX;

		if (input.mode === "work-queue") {
			const toA = index % 2 === 0 && !aOffline;
			return {
				id: event.id,
				label: event.label,
				consumerA: toA ? ("delivered" as const) : ("not-sent" as const),
				consumerB: toA ? ("not-sent" as const) : ("delivered" as const),
			};
		}

		if (input.mode === "pubsub") {
			return {
				id: event.id,
				label: event.label,
				consumerA: aOffline ? ("missed" as const) : ("delivered" as const),
				consumerB: "delivered" as const,
			};
		}

		return {
			id: event.id,
			label: event.label,
			consumerA: aOffline ? ("replayed" as const) : ("delivered" as const),
			consumerB: "delivered" as const,
		};
	});

	const seen = (cell: DeliveryCell) =>
		cell === "delivered" || cell === "replayed";

	return {
		events,
		consumerASeen: events.filter((event) => seen(event.consumerA)).length,
		consumerBSeen: events.filter((event) => seen(event.consumerB)).length,
	};
}

export type OrderingMode = "shared" | "partitioned";

export interface OrderingEvent {
	id: number;
	key: string;
	keyLabel: string;
	value: string;
	version: number;
}

export const ORDERING_EVENTS: OrderingEvent[] = [
	{
		id: 1,
		key: "acct-42",
		keyLabel: "Account 42",
		value: "name = Alice",
		version: 1,
	},
	{
		id: 2,
		key: "acct-17",
		keyLabel: "Account 17",
		value: "tier = gold",
		version: 1,
	},
	{
		id: 3,
		key: "acct-42",
		keyLabel: "Account 42",
		value: "name = Alicia",
		version: 2,
	},
	{
		id: 4,
		key: "acct-17",
		keyLabel: "Account 17",
		value: "tier = platinum",
		version: 2,
	},
];

export interface OrderingAssignment {
	event: OrderingEvent;
	consumer: 1 | 2;
}

export interface OrderingAccount {
	key: string;
	keyLabel: string;
	finalValue: string;
	finalVersion: number;
	latestVersion: number;
	stale: boolean;
}

export interface OrderingView {
	assignments: OrderingAssignment[];
	applyOrder: number[];
	accounts: OrderingAccount[];
}

export function simulateOrdering(mode: OrderingMode): OrderingView {
	// In this run consumer 2 finishes first. On a shared queue it grabs events
	// 2-4 while consumer 1 is still working on event 1.
	const assignments: OrderingAssignment[] = ORDERING_EVENTS.map(
		(event, index) => ({
			event,
			consumer:
				mode === "partitioned"
					? event.key === "acct-42"
						? 1
						: 2
					: index === 0
						? 1
						: 2,
		}),
	);

	const applyOrder = [
		...assignments.filter((item) => item.consumer === 2),
		...assignments.filter((item) => item.consumer === 1),
	].map((item) => item.event.id);

	const keys = [...new Set(ORDERING_EVENTS.map((event) => event.key))];
	const accounts = keys.map((key) => {
		const keyEvents = ORDERING_EVENTS.filter((event) => event.key === key);
		const applied = applyOrder
			.map((id) => keyEvents.find((event) => event.id === id))
			.filter((event): event is OrderingEvent => Boolean(event));
		const final = applied[applied.length - 1];
		const latestVersion = keyEvents.reduce(
			(max, event) => Math.max(max, event.version),
			0,
		);

		return {
			key,
			keyLabel: keyEvents[0].keyLabel,
			finalValue: final?.value ?? "—",
			finalVersion: final?.version ?? 0,
			latestVersion,
			stale: (final?.version ?? 0) < latestVersion,
		};
	});

	return { assignments, applyOrder, accounts };
}

export type DeliveryGuarantee = "at-most-once" | "at-least-once";
export type CrashPoint = "none" | "before-processing" | "after-processing";

export interface DeliveryScenario {
	guarantee: DeliveryGuarantee;
	crashPoint: CrashPoint;
	idempotent: boolean;
}

export interface DeliveryStage {
	title: string;
	detail: string;
	queueState: "in-flight" | "removed" | "empty";
	applications: number;
	tone: "neutral" | "good" | "warn" | "bad";
}

export interface DeliveryTimeline {
	stages: DeliveryStage[];
	effects: number;
	lost: boolean;
	duplicateDeliveries: number;
}

export function buildDeliveryTimeline(
	scenario: DeliveryScenario,
): DeliveryTimeline {
	const stages: DeliveryStage[] = [];

	if (scenario.guarantee === "at-most-once") {
		stages.push({
			title: "Receive",
			detail:
				"The consumer takes the message. The queue removes it immediately, before the handler runs.",
			queueState: "removed",
			applications: 0,
			tone: "neutral",
		});

		if (scenario.crashPoint === "before-processing") {
			stages.push({
				title: "Crash before processing",
				detail:
					"The handler never runs. The queue already removed the message, so it cannot be retried.",
				queueState: "empty",
				applications: 0,
				tone: "bad",
			});
			return { stages, effects: 0, lost: true, duplicateDeliveries: 0 };
		}

		stages.push({
			title: "Process",
			detail: "The handler applies the effect once.",
			queueState: "removed",
			applications: 1,
			tone: "neutral",
		});

		if (scenario.crashPoint === "after-processing") {
			stages.push({
				title: "Crash after processing",
				detail:
					"The work is done, but there is no retry path. At-most-once never redelivers.",
				queueState: "empty",
				applications: 1,
				tone: "warn",
			});
			return { stages, effects: 1, lost: false, duplicateDeliveries: 0 };
		}

		stages.push({
			title: "No acknowledgement",
			detail:
				"At-most-once has nothing to acknowledge. The message is not delivered again.",
			queueState: "empty",
			applications: 1,
			tone: "good",
		});
		return { stages, effects: 1, lost: false, duplicateDeliveries: 0 };
	}

	stages.push({
		title: "Receive",
		detail:
			"The queue marks the message in flight but keeps it until an acknowledgement arrives.",
		queueState: "in-flight",
		applications: 0,
		tone: "neutral",
	});

	if (scenario.crashPoint === "before-processing") {
		stages.push({
			title: "Crash before processing",
			detail:
				"No acknowledgement was sent, so the queue still holds the message.",
			queueState: "in-flight",
			applications: 0,
			tone: "warn",
		});
		stages.push({
			title: "Redeliver",
			detail: "After the consumer restarts, the same message arrives again.",
			queueState: "in-flight",
			applications: 0,
			tone: "neutral",
		});
		stages.push({
			title: "Process",
			detail: "The handler runs once. Nothing was applied before the crash.",
			queueState: "in-flight",
			applications: 1,
			tone: "neutral",
		});
		stages.push({
			title: "Acknowledge",
			detail:
				"The consumer tells the queue the work is done, and the queue removes the message.",
			queueState: "removed",
			applications: 1,
			tone: "good",
		});
		return { stages, effects: 1, lost: false, duplicateDeliveries: 1 };
	}

	stages.push({
		title: "Process",
		detail: "The handler applies the effect once.",
		queueState: "in-flight",
		applications: 1,
		tone: "neutral",
	});

	if (scenario.crashPoint === "after-processing") {
		stages.push({
			title: "Crash before acknowledgement",
			detail:
				"The effect is already applied, but the queue never learns the work is done.",
			queueState: "in-flight",
			applications: 1,
			tone: "warn",
		});
		stages.push({
			title: "Redeliver",
			detail:
				"The queue sends the same message again because it never saw an acknowledgement.",
			queueState: "in-flight",
			applications: 1,
			tone: "warn",
		});

		if (scenario.idempotent) {
			stages.push({
				title: "Duplicate suppressed",
				detail:
					"The consumer checks the message's idempotency key, sees it already handled that key, and skips the effect. This holds only if the key was written in the same transaction as the effect.",
				queueState: "in-flight",
				applications: 1,
				tone: "good",
			});
			stages.push({
				title: "Acknowledge",
				detail:
					"The consumer acknowledges the duplicate, and the queue removes the message.",
				queueState: "removed",
				applications: 1,
				tone: "good",
			});
			return { stages, effects: 1, lost: false, duplicateDeliveries: 1 };
		}

		stages.push({
			title: "Process again",
			detail:
				"Without an idempotency key, the handler applies the effect a second time.",
			queueState: "in-flight",
			applications: 2,
			tone: "bad",
		});
		stages.push({
			title: "Acknowledge",
			detail:
				"The queue is now clean, but the duplicate effect already happened.",
			queueState: "removed",
			applications: 2,
			tone: "warn",
		});
		return { stages, effects: 2, lost: false, duplicateDeliveries: 1 };
	}

	stages.push({
		title: "Acknowledge",
		detail:
			"The consumer tells the queue the work is done, and the queue removes the message.",
		queueState: "removed",
		applications: 1,
		tone: "good",
	});
	return { stages, effects: 1, lost: false, duplicateDeliveries: 0 };
}

export interface RetryMessage {
	id: string;
	poison: boolean;
	attempts: number;
	readyAtTick: number;
}

export type RetryEventKind = "delivered" | "failed" | "dead-lettered";

export interface RetryLogEntry {
	tick: number;
	messageId: string;
	kind: RetryEventKind;
	attempt: number;
	delay?: number;
}

export interface RetryState {
	tick: number;
	waiting: RetryMessage[];
	delivered: string[];
	deadLetter: RetryMessage[];
	log: RetryLogEntry[];
	done: boolean;
}

export interface RetryConfig {
	maxAttempts: number;
	baseDelayTicks: number;
}

export const POISON_MESSAGE_ID = "msg-7";

export function createRetryState(): RetryState {
	return {
		tick: 0,
		waiting: [
			{ id: POISON_MESSAGE_ID, poison: true, attempts: 0, readyAtTick: 0 },
			{ id: "msg-1", poison: false, attempts: 0, readyAtTick: 0 },
			{ id: "msg-2", poison: false, attempts: 0, readyAtTick: 0 },
			{ id: "msg-3", poison: false, attempts: 0, readyAtTick: 0 },
		],
		delivered: [],
		deadLetter: [],
		log: [],
		done: false,
	};
}

export function stepRetry(state: RetryState, config: RetryConfig): RetryState {
	if (state.done) return state;

	const waiting = [...state.waiting].sort(
		(a, b) => a.readyAtTick - b.readyAtTick,
	);
	const next = waiting[0];
	if (!next) return { ...state, done: true };

	const tick = Math.max(state.tick, next.readyAtTick);
	const nextTick = tick + 1;
	const rest = waiting.slice(1);
	const attempt = next.attempts + 1;

	if (!next.poison) {
		return {
			...state,
			tick: nextTick,
			waiting: rest,
			delivered: [...state.delivered, next.id],
			log: [
				...state.log,
				{ tick, messageId: next.id, kind: "delivered", attempt },
			],
			done: rest.length === 0,
		};
	}

	if (attempt >= config.maxAttempts) {
		return {
			...state,
			tick: nextTick,
			waiting: rest,
			deadLetter: [...state.deadLetter, { ...next, attempts: attempt }],
			log: [
				...state.log,
				{ tick, messageId: next.id, kind: "dead-lettered", attempt },
			],
			done: rest.length === 0,
		};
	}

	const delay = config.baseDelayTicks * 2 ** (attempt - 1);
	return {
		...state,
		tick: nextTick,
		waiting: [
			...rest,
			{ ...next, attempts: attempt, readyAtTick: nextTick + delay },
		],
		log: [
			...state.log,
			{ tick, messageId: next.id, kind: "failed", attempt, delay },
		],
		done: false,
	};
}
