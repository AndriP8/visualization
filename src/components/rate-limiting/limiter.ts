export function refillBucket(
	tokens: number,
	options: { capacity: number; refillRate: number; ticks?: number },
): number {
	const ticks = options.ticks ?? 1;
	return Math.min(
		options.capacity,
		Math.max(0, tokens) + options.refillRate * ticks,
	);
}

export function sendBurst(
	tokens: number,
	requests: number,
): { tokens: number; accepted: number; rejected: number } {
	const available = Math.max(0, tokens);
	const wanted = Math.max(0, requests);
	const accepted = Math.min(available, wanted);

	return {
		tokens: available - accepted,
		accepted,
		rejected: wanted - accepted,
	};
}

export function enqueueLeaky(options: {
	queued: number;
	capacity: number;
	incoming: number;
}): { queued: number; accepted: number; overflowed: number } {
	const room = Math.max(0, options.capacity - options.queued);
	const incoming = Math.max(0, options.incoming);
	const accepted = Math.min(room, incoming);

	return {
		queued: options.queued + accepted,
		accepted,
		overflowed: incoming - accepted,
	};
}

export function drainLeaky(options: { queued: number; drainRate: number }): {
	queued: number;
	delivered: number;
} {
	const delivered = Math.min(
		Math.max(0, options.queued),
		Math.max(0, options.drainRate),
	);
	return { queued: options.queued - delivered, delivered };
}

export type WindowAlgorithm = "fixed" | "sliding";

export interface WindowRequest {
	id: number;
	time: number;
}

export interface WindowResult extends WindowRequest {
	accepted: boolean;
}

export interface WindowEvaluation {
	results: WindowResult[];
	accepted: number;
	rejected: number;
	stateCost: number;
}

export function evaluateWindow(options: {
	algorithm: WindowAlgorithm;
	requests: WindowRequest[];
	limit: number;
	windowSize: number;
}): WindowEvaluation {
	const { algorithm, requests, limit, windowSize } = options;

	if (algorithm === "fixed") {
		const counts = new Map<number, number>();
		const results = requests.map((request) => {
			const window = Math.floor(request.time / windowSize);
			const count = counts.get(window) ?? 0;
			const accepted = count < limit;
			if (accepted) counts.set(window, count + 1);
			return { ...request, accepted };
		});

		return {
			results,
			accepted: results.filter((result) => result.accepted).length,
			rejected: results.filter((result) => !result.accepted).length,
			stateCost: 1,
		};
	}

	const acceptedTimes: number[] = [];
	const results = requests.map((request) => {
		while (
			acceptedTimes.length > 0 &&
			acceptedTimes[0] <= request.time - windowSize
		) {
			acceptedTimes.shift();
		}

		const accepted = acceptedTimes.length < limit;
		if (accepted) acceptedTimes.push(request.time);
		return { ...request, accepted };
	});

	return {
		results,
		accepted: results.filter((result) => result.accepted).length,
		rejected: results.filter((result) => !result.accepted).length,
		stateCost: limit,
	};
}

export type LimiterScope = "ip" | "user" | "global";

export interface ScopeRequest {
	id: number;
	time: number;
	user: string;
	ip: string;
}

export interface ScopeResult extends ScopeRequest {
	accepted: boolean;
	key: string;
}

export interface ScopeEvaluation {
	results: ScopeResult[];
	accepted: number;
	rejected: number;
	counters: Record<string, number>;
}

export function scopeKey(
	request: Pick<ScopeRequest, "user" | "ip">,
	scope: LimiterScope,
): string {
	if (scope === "global") return "global";
	if (scope === "ip") return request.ip;
	return request.user;
}

export function evaluateScope(options: {
	requests: ScopeRequest[];
	scope: LimiterScope;
	limit: number;
}): ScopeEvaluation {
	const counters: Record<string, number> = {};
	const results: ScopeResult[] = [];

	for (const request of options.requests) {
		const key = scopeKey(request, options.scope);
		const count = counters[key] ?? 0;
		counters[key] = count;
		const accepted = count < options.limit;
		if (accepted) counters[key] = count + 1;
		results.push({ ...request, accepted, key });
	}

	return {
		results,
		accepted: results.filter((result) => result.accepted).length,
		rejected: results.filter((result) => !result.accepted).length,
		counters,
	};
}

export type CounterMode = "local" | "shared";

export interface ServerLoad {
	id: string;
	requests: number;
}

export interface ServerResult extends ServerLoad {
	accepted: number;
	rejected: number;
}

export interface DistributedEvaluation {
	servers: ServerResult[];
	accepted: number;
	rejected: number;
}

export function evaluateDistributed(options: {
	servers: ServerLoad[];
	limit: number;
	mode: CounterMode;
}): DistributedEvaluation {
	const { servers, limit, mode } = options;

	if (mode === "local") {
		const results = servers.map((server) => {
			const accepted = Math.min(Math.max(0, server.requests), limit);
			return {
				...server,
				accepted,
				rejected: server.requests - accepted,
			};
		});

		return {
			servers: results,
			accepted: results.reduce((sum, server) => sum + server.accepted, 0),
			rejected: results.reduce((sum, server) => sum + server.rejected, 0),
		};
	}

	const remaining = servers.map((server) => Math.max(0, server.requests));
	const acceptedByServer = servers.map(() => 0);
	let accepted = 0;
	let progressed = true;

	while (accepted < limit && progressed) {
		progressed = false;
		for (let index = 0; index < remaining.length && accepted < limit; index++) {
			if (remaining[index] > 0) {
				remaining[index] -= 1;
				acceptedByServer[index] += 1;
				accepted += 1;
				progressed = true;
			}
		}
	}

	const results = servers.map((server, index) => ({
		...server,
		accepted: acceptedByServer[index],
		rejected: Math.max(0, server.requests) - acceptedByServer[index],
	}));

	return {
		servers: results,
		accepted,
		rejected: results.reduce((sum, server) => sum + server.rejected, 0),
	};
}
