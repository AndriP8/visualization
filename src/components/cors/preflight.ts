export type Method = "GET" | "HEAD" | "POST" | "PUT" | "DELETE";

export interface ContentTypeOption {
	value: string;
	simple: boolean;
}

export const CONTENT_TYPES: ContentTypeOption[] = [
	{ value: "text/plain", simple: true },
	{ value: "application/x-www-form-urlencoded", simple: true },
	{ value: "multipart/form-data", simple: true },
	{ value: "application/json", simple: false },
];

export interface RequestOptions {
	method: Method;
	contentType: string;
	customHeader: boolean;
	credentials: boolean;
}

export interface PreflightDecision {
	required: boolean;
	reasons: string[];
}

export interface HeaderLine {
	name: string;
	value: string;
}

export interface CorsPolicy {
	/** null means the server sends no Access-Control-Allow-Origin header. */
	allowOrigin: string | "*" | null;
	allowCredentials: boolean;
}

export interface CorsEvaluation {
	readable: boolean;
	headers: HeaderLine[];
	reason: string;
}

export const PAGE_ORIGIN = "https://app.example.com";
export const API_ORIGIN = "https://api.example.com";

const SIMPLE_METHODS: Method[] = ["GET", "HEAD", "POST"];
const SIMPLE_CONTENT_TYPES = CONTENT_TYPES.filter(
	(option) => option.simple,
).map((option) => option.value);

export function decidePreflight(options: RequestOptions): PreflightDecision {
	const reasons: string[] = [];

	if (!SIMPLE_METHODS.includes(options.method)) {
		reasons.push(
			`${options.method} is not a simple method. A simple request uses GET, HEAD, or POST.`,
		);
	}

	if (
		requestHasBody(options.method) &&
		!SIMPLE_CONTENT_TYPES.includes(options.contentType)
	) {
		reasons.push(
			`${options.contentType} is not a simple content type. A simple request uses text/plain, application/x-www-form-urlencoded, or multipart/form-data.`,
		);
	}

	if (options.customHeader) {
		reasons.push(
			"A custom request header is not on the browser's safe list, so the browser must ask permission first.",
		);
	}

	return { required: reasons.length > 0, reasons };
}

export function requestHasBody(method: Method): boolean {
	return method === "POST" || method === "PUT";
}

export function buildRequestHeaders(options: RequestOptions): HeaderLine[] {
	const headers: HeaderLine[] = [{ name: "Origin", value: PAGE_ORIGIN }];

	if (requestHasBody(options.method)) {
		headers.push({ name: "Content-Type", value: options.contentType });
	}
	if (options.customHeader) {
		headers.push({ name: "X-Demo-Header", value: "1" });
	}
	if (options.credentials) {
		headers.push({ name: "Cookie", value: "session=abc123" });
	}

	return headers;
}

function nonSimpleRequestHeaders(options: RequestOptions): string[] {
	const headers: string[] = [];

	if (
		requestHasBody(options.method) &&
		!SIMPLE_CONTENT_TYPES.includes(options.contentType)
	) {
		headers.push("content-type");
	}
	if (options.customHeader) {
		headers.push("x-demo-header");
	}

	return headers;
}

export function buildPreflightRequestHeaders(
	options: RequestOptions,
): HeaderLine[] {
	const headers: HeaderLine[] = [
		{ name: "Origin", value: PAGE_ORIGIN },
		{ name: "Access-Control-Request-Method", value: options.method },
	];
	const requestedHeaders = nonSimpleRequestHeaders(options);

	if (requestedHeaders.length > 0) {
		headers.push({
			name: "Access-Control-Request-Headers",
			value: requestedHeaders.join(", "),
		});
	}

	return headers;
}

export function buildPreflightResponseHeaders(
	options: RequestOptions,
	policy: CorsPolicy,
): HeaderLine[] {
	if (policy.allowOrigin === null) return [];

	const headers: HeaderLine[] = [
		{ name: "Access-Control-Allow-Origin", value: policy.allowOrigin },
		{ name: "Access-Control-Allow-Methods", value: options.method },
	];

	if (policy.allowCredentials) {
		headers.push({
			name: "Access-Control-Allow-Credentials",
			value: "true",
		});
	}

	const requestedHeaders = nonSimpleRequestHeaders(options);
	if (requestedHeaders.length > 0) {
		headers.push({
			name: "Access-Control-Allow-Headers",
			value: requestedHeaders.join(", "),
		});
	}

	headers.push({ name: "Access-Control-Max-Age", value: "600" });

	return headers;
}

function buildResponseHeaders(policy: CorsPolicy): HeaderLine[] {
	if (policy.allowOrigin === null) return [];

	const headers: HeaderLine[] = [
		{ name: "Access-Control-Allow-Origin", value: policy.allowOrigin },
	];

	if (policy.allowCredentials) {
		headers.push({
			name: "Access-Control-Allow-Credentials",
			value: "true",
		});
	}

	if (policy.allowOrigin !== "*") {
		headers.push({ name: "Vary", value: "Origin" });
	}

	return headers;
}

export function evaluateCorsResponse({
	requestOrigin,
	credentials,
	policy,
}: {
	requestOrigin: string;
	credentials: boolean;
	policy: CorsPolicy;
}): CorsEvaluation {
	const headers = buildResponseHeaders(policy);

	if (policy.allowOrigin === null) {
		return {
			readable: false,
			headers,
			reason:
				"The response has no Access-Control-Allow-Origin header, so the browser blocks the page from reading it.",
		};
	}

	if (policy.allowOrigin === "*" && credentials) {
		return {
			readable: false,
			headers,
			reason:
				"The server answered with * while the request included credentials. A wildcard cannot stand in for an exact origin on a credentialed request, so the browser blocks the page from reading the response.",
		};
	}

	if (credentials && !policy.allowCredentials) {
		return {
			readable: false,
			headers,
			reason:
				"The request included credentials, but the response did not send Access-Control-Allow-Credentials: true, so the browser blocks the page from reading it.",
		};
	}

	if (policy.allowOrigin !== "*" && policy.allowOrigin !== requestOrigin) {
		return {
			readable: false,
			headers,
			reason: `Access-Control-Allow-Origin names ${policy.allowOrigin}, which does not match this page's origin ${requestOrigin}.`,
		};
	}

	return {
		readable: true,
		headers,
		reason:
			"The response names an origin the browser accepts, so the page can read it.",
	};
}

export interface PreflightCacheEntry {
	approvedAtSeconds: number;
	maxAgeSeconds: number;
}

export interface PreflightCacheStatus {
	valid: boolean;
	expiresAtSeconds: number;
	secondsRemaining: number;
	reason: string;
}

export function evaluatePreflightCache(
	entry: PreflightCacheEntry | null,
	nowSeconds: number,
): PreflightCacheStatus {
	if (entry === null) {
		return {
			valid: false,
			expiresAtSeconds: 0,
			secondsRemaining: 0,
			reason:
				"No approval is cached yet, so the next request pays for a preflight.",
		};
	}

	const expiresAtSeconds = entry.approvedAtSeconds + entry.maxAgeSeconds;

	if (entry.maxAgeSeconds <= 0) {
		return {
			valid: false,
			expiresAtSeconds,
			secondsRemaining: 0,
			reason:
				"Access-Control-Max-Age is 0, so the approval expires immediately.",
		};
	}

	if (nowSeconds >= expiresAtSeconds) {
		return {
			valid: false,
			expiresAtSeconds,
			secondsRemaining: 0,
			reason:
				"The cached approval has expired, so the next request pays for a preflight again.",
		};
	}

	return {
		valid: true,
		expiresAtSeconds,
		secondsRemaining: expiresAtSeconds - nowSeconds,
		reason:
			"The cached approval is still valid, so the browser skips the preflight.",
	};
}

export interface CachedRequest {
	id: number;
	atSeconds: number;
	preflight: boolean;
}

export interface PreflightCacheRun {
	nowSeconds: number;
	cache: PreflightCacheEntry | null;
	requests: CachedRequest[];
}

const PREFLIGHT_STEP_SECONDS = 20;

export function createPreflightCacheRun(): PreflightCacheRun {
	return { nowSeconds: 0, cache: null, requests: [] };
}

export function sendCachedRequest(
	run: PreflightCacheRun,
	maxAgeSeconds: number,
): PreflightCacheRun {
	const status = evaluatePreflightCache(run.cache, run.nowSeconds);
	const preflight = !status.valid;
	const approval =
		maxAgeSeconds > 0
			? { approvedAtSeconds: run.nowSeconds, maxAgeSeconds }
			: null;

	return {
		nowSeconds: run.nowSeconds + PREFLIGHT_STEP_SECONDS,
		cache: preflight ? approval : run.cache,
		requests: [
			...run.requests,
			{
				id: run.requests.length + 1,
				atSeconds: run.nowSeconds,
				preflight,
			},
		],
	};
}

const SAFELISTED_RESPONSE_HEADERS = new Set([
	"cache-control",
	"content-language",
	"content-length",
	"content-type",
	"expires",
	"last-modified",
	"pragma",
]);

export interface ReadableHeaders {
	readable: HeaderLine[];
	hidden: HeaderLine[];
}

export function readableResponseHeaders(
	headers: HeaderLine[],
	exposeHeaders: string | null,
): ReadableHeaders {
	const exposed = new Set(
		(exposeHeaders ?? "")
			.split(",")
			.map((name) => name.trim().toLowerCase())
			.filter(Boolean),
	);

	const readable: HeaderLine[] = [];
	const hidden: HeaderLine[] = [];

	for (const header of headers) {
		const name = header.name.toLowerCase();
		if (SAFELISTED_RESPONSE_HEADERS.has(name) || exposed.has(name)) {
			readable.push(header);
		} else {
			hidden.push(header);
		}
	}

	return { readable, hidden };
}
