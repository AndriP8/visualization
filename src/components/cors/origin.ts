export interface Origin {
	scheme: string;
	host: string;
	port: number | null;
}

export interface OriginRow {
	field: "Scheme" | "Host" | "Port";
	left: string;
	right: string;
	matches: boolean;
}

export interface OriginComparison {
	left: Origin;
	right: Origin;
	rows: OriginRow[];
	sameOrigin: boolean;
}

export interface UrlPair {
	id: string;
	label: string;
	left: string;
	right: string;
	hint: string;
}

const DEFAULT_PORTS: Record<string, number> = {
	http: 80,
	https: 443,
	ws: 80,
	wss: 443,
};

export function parseOrigin(url: string): Origin {
	const parsed = new URL(url);
	const scheme = parsed.protocol.replace(":", "");
	const port = parsed.port ? Number(parsed.port) : null;
	return {
		scheme,
		host: parsed.hostname,
		port: port === DEFAULT_PORTS[scheme] ? null : port,
	};
}

function effectivePort(origin: Origin): string {
	if (origin.port !== null) return String(origin.port);
	const fallback = DEFAULT_PORTS[origin.scheme];
	return fallback === undefined ? "default" : String(fallback);
}

export function compareOrigins(
	leftUrl: string,
	rightUrl: string,
): OriginComparison {
	const left = parseOrigin(leftUrl);
	const right = parseOrigin(rightUrl);
	const rows: OriginRow[] = [
		{
			field: "Scheme",
			left: left.scheme,
			right: right.scheme,
			matches: left.scheme === right.scheme,
		},
		{
			field: "Host",
			left: left.host,
			right: right.host,
			matches: left.host === right.host,
		},
		{
			field: "Port",
			left: effectivePort(left),
			right: effectivePort(right),
			matches: effectivePort(left) === effectivePort(right),
		},
	];
	return {
		left,
		right,
		rows,
		sameOrigin: rows.every((row) => row.matches),
	};
}

export const URL_PAIRS: UrlPair[] = [
	{
		id: "path",
		label: "Different path",
		left: "https://app.example.com/dashboard",
		right: "https://app.example.com/api/orders",
		hint: "The path never affects the origin.",
	},
	{
		id: "subdomain",
		label: "Subdomain",
		left: "https://example.com",
		right: "https://api.example.com",
		hint: "api.example.com is a different host from example.com.",
	},
	{
		id: "port",
		label: "Different port",
		left: "https://example.com",
		right: "https://example.com:8443",
		hint: "The scheme and host match, but 443 and 8443 are different ports.",
	},
	{
		id: "scheme",
		label: "Different scheme",
		left: "http://example.com",
		right: "https://example.com",
		hint: "HTTP and HTTPS are different origins even on the same host.",
	},
	{
		id: "default-port",
		label: "Explicit default port",
		left: "https://example.com",
		right: "https://example.com:443",
		hint: "443 is the default HTTPS port, so the browser treats this as the same origin.",
	},
];
