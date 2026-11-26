export type DnsCacheState = "cold" | "warm";
export type TlsVersion = "1.3" | "1.2";
export type ConnectionState = "new" | "reused";

export interface DnsStep {
	id: string;
	label: string;
	question: string;
	answer: string;
	latencyMs: number;
	network: boolean;
}

export interface DnsLookup {
	steps: DnsStep[];
	queryCount: number;
	totalLatencyMs: number;
}

const CACHED_IP = "203.0.113.10";

export const DNS_TTL_SECONDS = 120;
export const DNS_TTL_STEP_SECONDS = 60;

export function advanceDnsTtl(
	remainingSeconds: number,
	elapsedSeconds: number = DNS_TTL_STEP_SECONDS,
): number {
	return Math.max(0, remainingSeconds - elapsedSeconds);
}

export function buildDnsLookup(
	cache: DnsCacheState,
	ttlSeconds: number = DNS_TTL_SECONDS,
): DnsLookup {
	if (cache === "warm" && ttlSeconds > 0) {
		return {
			steps: [
				{
					id: "browser-cache",
					label: "Browser cache",
					question: "What is example.com's IP address?",
					answer: `${CACHED_IP} (cached)`,
					latencyMs: 0,
					network: false,
				},
			],
			queryCount: 0,
			totalLatencyMs: 0,
		};
	}

	const steps: DnsStep[] = [
		{
			id: "browser-cache",
			label: "Browser cache",
			question: "What is example.com's IP address?",
			answer: "Miss — no cached answer",
			latencyMs: 0,
			network: false,
		},
		{
			id: "os-cache",
			label: "OS cache",
			question: "What is example.com's IP address?",
			answer: "Miss — ask the recursive resolver",
			latencyMs: 0,
			network: false,
		},
		{
			id: "resolver",
			label: "Recursive resolver",
			question: "What is example.com's IP address?",
			answer: "I do not have it — asking the root server",
			latencyMs: 20,
			network: true,
		},
		{
			id: "root",
			label: "Root server",
			question: "Where is the .com TLD server?",
			answer: "Ask the .com TLD server",
			latencyMs: 30,
			network: true,
		},
		{
			id: "tld",
			label: ".com TLD server",
			question: "Which nameserver owns example.com?",
			answer: "Ask ns1.example.com",
			latencyMs: 30,
			network: true,
		},
		{
			id: "authoritative",
			label: "Authoritative server",
			question: "What is example.com's IP address?",
			answer: CACHED_IP,
			latencyMs: 40,
			network: true,
		},
	];

	return {
		steps,
		queryCount: steps.filter((step) => step.network).length,
		totalLatencyMs: steps.reduce((sum, step) => sum + step.latencyMs, 0),
	};
}

export interface HandshakeMessage {
	from: "client" | "server";
	label: string;
}

export interface HandshakePhase {
	id: "tcp" | "tls";
	label: string;
	summary: string;
	rtt: number;
	messages: HandshakeMessage[];
}

export interface Handshake {
	phases: HandshakePhase[];
	totalRtt: number;
}

export const RTT_MS = 40;

export const DNS_LOOKUP_MS = buildDnsLookup("cold").totalLatencyMs;
export const TCP_SETUP_MS = RTT_MS;
export const TLS_SETUP_MS = RTT_MS;

const REQUEST_SENT_MS = RTT_MS / 2;
const SERVER_PROCESSING_MS = RTT_MS;
const FIRST_BYTE_MS = RTT_MS / 2;

export function buildHandshake(input: {
	tls: TlsVersion;
	connection: ConnectionState;
}): Handshake {
	if (input.connection === "reused") {
		return { phases: [], totalRtt: 0 };
	}

	const tcp: HandshakePhase = {
		id: "tcp",
		label: "TCP handshake",
		summary: "Opens the connection. One message there and one back.",
		rtt: 1,
		messages: [
			{ from: "client", label: "SYN" },
			{ from: "server", label: "SYN + ACK" },
			{ from: "client", label: "ACK" },
		],
	};

	const tls: HandshakePhase =
		input.tls === "1.3"
			? {
					id: "tls",
					label: "TLS 1.3 handshake",
					summary: "Establishes trust and encryption in one round trip.",
					rtt: 1,
					messages: [
						{ from: "client", label: "ClientHello + key share" },
						{ from: "server", label: "ServerHello + certificate + Finished" },
					],
				}
			: {
					id: "tls",
					label: "TLS 1.2 handshake",
					summary: "Establishes trust and encryption, then agrees the key.",
					rtt: 2,
					messages: [
						{ from: "client", label: "ClientHello" },
						{ from: "server", label: "ServerHello + certificate" },
						{ from: "client", label: "Key exchange + Finished" },
						{ from: "server", label: "Finished" },
					],
				};

	return {
		phases: [tcp, tls],
		totalRtt: tcp.rtt + tls.rtt,
	};
}

export interface RedirectHop {
	id: string;
	url: string;
	origin: string;
	status: 301 | 200;
	location?: string;
	note: string;
	costMs: number;
	setupMs: number;
	setupNote?: string;
}

export interface RedirectPlan {
	hops: RedirectHop[];
	redirectCount: number;
	redirectMs: number;
	setupMs: number;
	totalMs: number;
}

export type RedirectTarget = "chain" | "direct";

const NEW_ORIGIN_SETUP_MS = DNS_LOOKUP_MS + TCP_SETUP_MS + TLS_SETUP_MS;

type RedirectHopSpec = Omit<RedirectHop, "setupMs">;

// DNS only on a host change; TLS only when the new origin uses HTTPS.
export function originSetupMs(previousOrigin: string, origin: string): number {
	if (previousOrigin === origin) return 0;

	const previous = new URL(previousOrigin);
	const next = new URL(origin);
	const dnsMs = previous.hostname === next.hostname ? 0 : DNS_LOOKUP_MS;
	const tlsMs = next.protocol === "https:" ? TLS_SETUP_MS : 0;

	return dnsMs + TCP_SETUP_MS + tlsMs;
}

const REDIRECT_HOPS: RedirectHopSpec[] = [
	{
		id: "path-v2",
		url: "https://example.com/old-page",
		origin: "https://example.com",
		status: 301,
		location: "https://example.com/v2/old-page",
		note: "Old path to v2",
		costMs: RTT_MS,
	},
	{
		id: "host",
		url: "https://example.com/v2/old-page",
		origin: "https://example.com",
		status: 301,
		location: "https://www.example.com/v2/old-page",
		note: "Apex to www",
		costMs: RTT_MS,
		setupNote: "New host: DNS + connection + TLS",
	},
	{
		id: "path-new",
		url: "https://www.example.com/v2/old-page",
		origin: "https://www.example.com",
		status: 301,
		location: "https://www.example.com/new-page",
		note: "Old path to new page",
		costMs: RTT_MS,
	},
];

const FINAL_HOP: RedirectHopSpec = {
	id: "final",
	url: "https://www.example.com/new-page",
	origin: "https://www.example.com",
	status: 200,
	note: "Final HTML",
	costMs: REQUEST_SENT_MS + SERVER_PROCESSING_MS + FIRST_BYTE_MS,
};

function withOriginSetup(hops: RedirectHopSpec[]): RedirectHop[] {
	return hops.map((hop) => ({
		...hop,
		setupMs: hop.location
			? originSetupMs(hop.origin, new URL(hop.location).origin)
			: 0,
	}));
}

export function buildRedirectPlan(input: {
	target: RedirectTarget;
	connection: ConnectionState;
}): RedirectPlan {
	const hops = withOriginSetup(
		input.target === "chain" ? [...REDIRECT_HOPS, FINAL_HOP] : [FINAL_HOP],
	);
	const redirectHops = hops.slice(0, -1);
	const redirectMs = redirectHops.reduce((sum, hop) => sum + hop.costMs, 0);
	const hopSetupMs = hops.reduce((sum, hop) => sum + hop.setupMs, 0);
	// Reuse only covers the first origin; later origin changes still pay setup.
	const initialSetupMs = input.connection === "new" ? NEW_ORIGIN_SETUP_MS : 0;
	const setupMs = initialSetupMs + hopSetupMs;

	return {
		hops,
		redirectCount: redirectHops.length,
		redirectMs,
		setupMs,
		totalMs: setupMs + redirectMs + FINAL_HOP.costMs,
	};
}

export interface WaterfallSegment {
	id: "dns" | "tcp" | "tls" | "redirects" | "request" | "server" | "first-byte";
	label: string;
	startMs: number;
	durationMs: number;
}

export interface Waterfall {
	segments: WaterfallSegment[];
	totalMs: number;
	savedMs: number;
	skipped: Array<WaterfallSegment["id"]>;
}

const CHAIN_PLAN = buildRedirectPlan({ target: "chain", connection: "reused" });

const WATERFALL_STAGES: WaterfallSegment[] = [
	{
		id: "dns",
		label: "DNS lookup",
		startMs: 0,
		durationMs: DNS_LOOKUP_MS,
	},
	{
		id: "tcp",
		label: "TCP handshake",
		startMs: 0,
		durationMs: TCP_SETUP_MS,
	},
	{
		id: "tls",
		label: "TLS 1.3 handshake",
		startMs: 0,
		durationMs: TLS_SETUP_MS,
	},
	{
		id: "redirects",
		label: "Redirects",
		startMs: 0,
		durationMs: CHAIN_PLAN.redirectMs + CHAIN_PLAN.setupMs,
	},
	{
		id: "request",
		label: "Request sent",
		startMs: 0,
		durationMs: REQUEST_SENT_MS,
	},
	{
		id: "server",
		label: "Server processing",
		startMs: 0,
		durationMs: SERVER_PROCESSING_MS,
	},
	{
		id: "first-byte",
		label: "First byte back",
		startMs: 0,
		durationMs: FIRST_BYTE_MS,
	},
];

export const COLD_LOAD_MS = WATERFALL_STAGES.reduce(
	(sum, stage) => sum + stage.durationMs,
	0,
);

export function buildWaterfall(input: {
	cache: DnsCacheState;
	connection: ConnectionState;
}): Waterfall {
	const skipped: Waterfall["skipped"] = [];

	if (input.cache === "warm" || input.connection === "reused") {
		skipped.push("dns");
	}
	if (input.connection === "reused") {
		skipped.push("tcp", "tls");
	}

	let cursor = 0;
	const segments: WaterfallSegment[] = WATERFALL_STAGES.filter(
		(stage) => !skipped.includes(stage.id),
	).map((stage) => {
		const segment = { ...stage, startMs: cursor };
		cursor += stage.durationMs;
		return segment;
	});

	return {
		segments,
		totalMs: cursor,
		savedMs: COLD_LOAD_MS - cursor,
		skipped,
	};
}
