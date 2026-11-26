export type OutboxMode = "dual-write" | "outbox";
export type OutboxFailure = "none" | "after-db" | "after-publish";

export interface OutboxSnapshot {
	db: "empty" | "pending" | "committed" | "rolled-back";
	outbox: "none" | "pending" | "sent";
	queue: "empty" | "published" | "duplicate";
}

export type OutboxStageTone = "neutral" | "good" | "warn" | "bad";

export interface OutboxStage {
	title: string;
	detail: string;
	state: OutboxSnapshot;
	tone: OutboxStageTone;
}

export type OutboxVerdictKind =
	| "consistent"
	| "lost"
	| "phantom"
	| "pending"
	| "recovered"
	| "duplicate";

export interface OutboxVerdict {
	kind: OutboxVerdictKind;
	label: string;
	detail: string;
}

export interface OutboxRun {
	stages: OutboxStage[];
	verdict: OutboxVerdict;
}

export interface OutboxScenario {
	mode: OutboxMode;
	failure: OutboxFailure;
	relayRetried: boolean;
}

export function simulateOutbox(scenario: OutboxScenario): OutboxRun {
	return scenario.mode === "dual-write"
		? simulateDualWrite(scenario.failure)
		: simulateOutboxPattern(scenario.failure, scenario.relayRetried);
}

function simulateDualWrite(failure: OutboxFailure): OutboxRun {
	if (failure === "none") {
		return {
			stages: [
				{
					title: "Commit the order",
					detail: "The service writes the order row and commits it.",
					state: { db: "committed", outbox: "none", queue: "empty" },
					tone: "neutral",
				},
				{
					title: "Publish the event",
					detail:
						"The service publishes the order event. The database and the queue agree.",
					state: { db: "committed", outbox: "none", queue: "published" },
					tone: "good",
				},
			],
			verdict: {
				kind: "consistent",
				label: "Consistent",
				detail: "The order exists and exactly one message was published.",
			},
		};
	}

	if (failure === "after-db") {
		return {
			stages: [
				{
					title: "Commit the order",
					detail: "The service writes and commits the order row.",
					state: { db: "committed", outbox: "none", queue: "empty" },
					tone: "neutral",
				},
				{
					title: "Crash before publishing",
					detail:
						"The process dies between the two writes. The order is stored, but no message was ever sent.",
					state: { db: "committed", outbox: "none", queue: "empty" },
					tone: "bad",
				},
			],
			verdict: {
				kind: "lost",
				label: "Lost event",
				detail: "The database has the order. Downstream never hears about it.",
			},
		};
	}

	return {
		stages: [
			{
				title: "Publish the event first",
				detail: "This service publishes before it commits the order.",
				state: { db: "empty", outbox: "none", queue: "published" },
				tone: "neutral",
			},
			{
				title: "The database write fails",
				detail:
					"The transaction rolls back, but the message is already in the queue.",
				state: { db: "rolled-back", outbox: "none", queue: "published" },
				tone: "bad",
			},
		],
		verdict: {
			kind: "phantom",
			label: "Phantom event",
			detail: "Downstream receives a message for an order that does not exist.",
		},
	};
}

function simulateOutboxPattern(
	failure: OutboxFailure,
	relayRetried: boolean,
): OutboxRun {
	const stages: OutboxStage[] = [
		{
			title: "Write both rows in one transaction",
			detail:
				"The order row and an outbox row go into the same database transaction.",
			state: { db: "pending", outbox: "pending", queue: "empty" },
			tone: "neutral",
		},
		{
			title: "Commit",
			detail: "One commit stores both rows. Either both exist or neither does.",
			state: { db: "committed", outbox: "pending", queue: "empty" },
			tone: "neutral",
		},
	];

	if (failure === "none") {
		stages.push(
			{
				title: "Relay publishes",
				detail: "A relay reads the pending outbox row and publishes it.",
				state: { db: "committed", outbox: "pending", queue: "published" },
				tone: "neutral",
			},
			{
				title: "Mark the row sent",
				detail:
					"The relay marks the outbox row as sent. The database and the queue agree.",
				state: { db: "committed", outbox: "sent", queue: "published" },
				tone: "good",
			},
		);

		return {
			stages,
			verdict: {
				kind: "consistent",
				label: "Consistent",
				detail:
					"One transaction created the order and the outbox row that follows it.",
			},
		};
	}

	if (failure === "after-db") {
		stages.push({
			title: "Crash before the relay runs",
			detail:
				"The process dies after the commit. The order and its outbox row are durable; the queue is still empty.",
			state: { db: "committed", outbox: "pending", queue: "empty" },
			tone: "warn",
		});

		if (!relayRetried) {
			return {
				stages,
				verdict: {
					kind: "pending",
					label: "Recoverable",
					detail:
						"Nothing was lost. Restart the relay and it will publish the pending row.",
				},
			};
		}

		stages.push(
			{
				title: "Relay restarts",
				detail: "The relay finds the pending row and publishes it.",
				state: { db: "committed", outbox: "pending", queue: "published" },
				tone: "neutral",
			},
			{
				title: "Mark the row sent",
				detail: "The relay records that the row is done.",
				state: { db: "committed", outbox: "sent", queue: "published" },
				tone: "good",
			},
		);

		return {
			stages,
			verdict: {
				kind: "recovered",
				label: "Recovered",
				detail:
					"The pending outbox row was published after restart. The order and the message agree.",
			},
		};
	}

	stages.push(
		{
			title: "Relay publishes",
			detail: "The relay publishes the outbox row.",
			state: { db: "committed", outbox: "pending", queue: "published" },
			tone: "neutral",
		},
		{
			title: "Crash before marking the row",
			detail:
				"The relay dies before it marks the row sent. The message is out, but the outbox still says pending.",
			state: { db: "committed", outbox: "pending", queue: "published" },
			tone: "warn",
		},
	);

	if (!relayRetried) {
		return {
			stages,
			verdict: {
				kind: "pending",
				label: "Recoverable",
				detail:
					"Restart the relay. It will publish the pending row again, so the consumer may see a duplicate.",
			},
		};
	}

	stages.push(
		{
			title: "Relay retries",
			detail:
				"The relay cannot tell that the first publish succeeded, so it publishes the row again.",
			state: { db: "committed", outbox: "pending", queue: "duplicate" },
			tone: "warn",
		},
		{
			title: "Mark the row sent",
			detail: "The outbox row is now marked sent. Delivery was at-least-once.",
			state: { db: "committed", outbox: "sent", queue: "duplicate" },
			tone: "good",
		},
	);

	return {
		stages,
		verdict: {
			kind: "duplicate",
			label: "Delivered twice",
			detail:
				"The consumer may process the message twice. An idempotency key makes the second delivery harmless only if the key is recorded in the same transaction as the effect.",
		},
	};
}
