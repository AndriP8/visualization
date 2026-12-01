export type StreamingMode = "unary" | "server" | "client" | "bidi";

export interface StreamingModeInfo {
	id: StreamingMode;
	label: string;
	shape: string;
}

export const STREAMING_MODES: StreamingModeInfo[] = [
	{ id: "unary", label: "Unary", shape: "1 request → 1 response" },
	{
		id: "server",
		label: "Server streaming",
		shape: "1 request → many responses",
	},
	{
		id: "client",
		label: "Client streaming",
		shape: "many requests → 1 response",
	},
	{
		id: "bidi",
		label: "Bidirectional",
		shape: "many requests ↔ many responses",
	},
];

export type StreamDirection = "request" | "response";

export interface StreamStep {
	id: number;
	direction: StreamDirection;
	label: string;
}

export interface StreamingPlan {
	mode: StreamingMode;
	requestCount: number;
	responseCount: number;
	steps: StreamStep[];
	fit: string;
	tradeoff: string;
}

function withIds(steps: Omit<StreamStep, "id">[]): StreamStep[] {
	return steps.map((step, index) => ({ ...step, id: index + 1 }));
}

export function buildStreamingPlan(
	mode: StreamingMode,
	messageCount: number,
): StreamingPlan {
	const count = Math.min(6, Math.max(1, Math.trunc(messageCount)));

	switch (mode) {
		case "unary":
			return {
				mode,
				requestCount: 1,
				responseCount: 1,
				steps: withIds([
					{ direction: "request", label: "GetUser(id: 42)" },
					{ direction: "response", label: "User(name: Ada)" },
				]),
				fit: "One request, one response. Lookups and writes.",
				tradeoff:
					"The simplest call. It still uses HTTP/2, but sends exactly one message each way.",
			};
		case "server":
			return {
				mode,
				requestCount: 1,
				responseCount: count,
				steps: withIds([
					{ direction: "request", label: "WatchPrices(item: 42)" },
					...Array.from({ length: count }, (_, index) => ({
						direction: "response" as const,
						label: `Price update ${index + 1}`,
					})),
				]),
				fit: "One request, many responses. Live feeds, file downloads, progress.",
				tradeoff:
					"The server pushes until it closes the stream. The client keeps reading the same HTTP/2 response.",
			};
		case "client":
			return {
				mode,
				requestCount: count,
				responseCount: 1,
				steps: withIds([
					...Array.from({ length: count }, (_, index) => ({
						direction: "request" as const,
						label: `Upload chunk ${index + 1}`,
					})),
					{ direction: "response", label: `Upload summary: ${count} chunks` },
				]),
				fit: "Many requests, one response. Uploads and aggregation.",
				tradeoff:
					"The client closes its side of the stream, then the server replies once.",
			};
		case "bidi":
			return {
				mode,
				requestCount: count,
				responseCount: count,
				steps: withIds(
					Array.from({ length: count }, (_, index) => [
						{
							direction: "request" as const,
							label: `Order ${index + 1}`,
						},
						{
							direction: "response" as const,
							label: `Fill ${index + 1}`,
						},
					]).flat(),
				),
				fit: "Both sides send independently. Chat, realtime sync, trading.",
				tradeoff:
					"Messages interleave, but ordering is guaranteed only within each direction.",
			};
	}
}

export type DeadlineMode = "none" | "deadline" | "cancel";

export interface DeadlineScenario {
	mode: DeadlineMode;
	deadlineMs: number | null;
	workMs: number;
	cancelAtMs: number | null;
}

export const DEADLINE_SCENARIOS: Record<DeadlineMode, DeadlineScenario> = {
	none: { mode: "none", deadlineMs: null, workMs: 8000, cancelAtMs: null },
	deadline: {
		mode: "deadline",
		deadlineMs: 3000,
		workMs: 8000,
		cancelAtMs: null,
	},
	cancel: { mode: "cancel", deadlineMs: null, workMs: 8000, cancelAtMs: null },
};

export type CallOutcome = "running" | "ok" | "deadline-exceeded" | "cancelled";

export interface CallSnapshot {
	elapsedMs: number;
	serverWorkMs: number;
	remainingMs: number | null;
	outcome: CallOutcome;
	serverStopped: boolean;
}

interface StopCandidate {
	at: number;
	outcome: "deadline-exceeded" | "cancelled";
}

export function callAt({
	scenario,
	elapsedMs,
}: {
	scenario: DeadlineScenario;
	elapsedMs: number;
}): CallSnapshot {
	const elapsed = Math.max(0, elapsedMs);
	const finishAt = scenario.workMs;
	const remainingMs =
		scenario.deadlineMs === null
			? null
			: Math.max(0, scenario.deadlineMs - elapsed);

	const stops: StopCandidate[] = [];
	if (scenario.deadlineMs !== null) {
		stops.push({ at: scenario.deadlineMs, outcome: "deadline-exceeded" });
	}
	if (scenario.cancelAtMs !== null) {
		stops.push({ at: scenario.cancelAtMs, outcome: "cancelled" });
	}
	stops.sort((a, b) => a.at - b.at);
	const firstStop = stops[0] ?? null;

	if (
		firstStop !== null &&
		firstStop.at < finishAt &&
		elapsed >= firstStop.at
	) {
		return {
			elapsedMs: elapsed,
			serverWorkMs: Math.min(scenario.workMs, firstStop.at),
			remainingMs,
			outcome: firstStop.outcome,
			serverStopped: true,
		};
	}

	if (elapsed >= finishAt) {
		return {
			elapsedMs: elapsed,
			serverWorkMs: finishAt,
			remainingMs,
			outcome: "ok",
			serverStopped: true,
		};
	}

	const runningUntil =
		firstStop === null ? finishAt : Math.min(finishAt, firstStop.at);

	return {
		elapsedMs: elapsed,
		serverWorkMs: Math.min(elapsed, runningUntil),
		remainingMs,
		outcome: "running",
		serverStopped: false,
	};
}

export interface Hop {
	name: string;
	workMs: number;
}

export interface HopBudget extends Hop {
	budgetMs: number;
}

export function propagateDeadline(totalMs: number, hops: Hop[]): HopBudget[] {
	let usedMs = 0;
	return hops.map((hop) => {
		const budgetMs = Math.max(0, totalMs - usedMs);
		usedMs += hop.workMs;
		return { ...hop, budgetMs };
	});
}

export type GrpcTransport = "native" | "web";
export type GrpcStatus = "ok" | "deadline-exceeded";
export type GrpcFrameKind = "HEADERS" | "DATA" | "TRAILERS";

export interface GrpcFrame {
	id: string;
	kind: GrpcFrameKind;
	title: string;
	lines: string[];
}

export interface GrpcFrameFlow {
	request: GrpcFrame[];
	response: GrpcFrame[];
	browserCanReadStatus: boolean;
}

function dataFrame(
	id: string,
	kind: "request" | "response",
	index: number,
): GrpcFrame {
	return {
		id,
		kind: "DATA",
		title: `${kind === "request" ? "Request" : "Response"} message ${index + 1}`,
		lines: [
			"prefix: 0x00 (not compressed)",
			"prefix: 4-byte length = 18",
			"payload: 18 bytes of Protobuf",
		],
	};
}

export function buildGrpcFrames({
	transport,
	status,
	responseCount,
	trailersOnly = false,
}: {
	transport: GrpcTransport;
	status: GrpcStatus;
	responseCount: number;
	trailersOnly?: boolean;
}): GrpcFrameFlow {
	const count = Math.min(6, Math.max(1, Math.trunc(responseCount)));
	const statusLine = status === "ok" ? "grpc-status: 0" : "grpc-status: 4";
	const messageLine =
		status === "ok" ? "grpc-message: OK" : "grpc-message: deadline exceeded";

	const request: GrpcFrame[] = [
		{
			id: "request-headers",
			kind: "HEADERS",
			title: "Request headers",
			lines:
				transport === "native"
					? [
							":method: POST",
							":path: /pricing.PriceService/Watch",
							"content-type: application/grpc+proto",
							"te: trailers",
							"grpc-timeout: 3000m",
						]
					: [
							":method: POST",
							":path: /grpc-web/pricing.PriceService/Watch",
							"content-type: application/grpc-web+proto",
							"x-grpc-web: 1",
						],
		},
		dataFrame("request-data-1", "request", 0),
	];

	const response: GrpcFrame[] = [
		{
			id: "response-headers",
			kind: "HEADERS",
			title: trailersOnly
				? "Headers — trailers-only status"
				: "Response headers",
			lines: [
				":status: 200",
				`content-type: application/${
					transport === "native" ? "grpc+proto" : "grpc-web+proto"
				}`,
				...(trailersOnly ? [statusLine, messageLine, "end of stream"] : []),
			],
		},
	];

	if (!trailersOnly) {
		response.push(
			...Array.from({ length: count }, (_, index) =>
				dataFrame(`response-data-${index + 1}`, "response", index),
			),
		);
		if (transport === "native") {
			response.push({
				id: "response-trailers",
				kind: "TRAILERS",
				title: "Trailers — the real status",
				lines: [statusLine, messageLine, "end of stream"],
			});
		} else {
			response.push({
				id: "response-trailer-body",
				kind: "DATA",
				title: "Final data — trailer block in the body",
				lines: ["0x80 + trailer length", statusLine, messageLine],
			});
		}
	}

	return {
		request,
		response,
		browserCanReadStatus: transport === "web" || trailersOnly,
	};
}
