import { describe, expect, it } from "vitest";
import {
	buildPreflightRequestHeaders,
	createPreflightCacheRun,
	decidePreflight,
	evaluateCorsResponse,
	evaluatePreflightCache,
	PAGE_ORIGIN,
	type RequestOptions,
	readableResponseHeaders,
	sendCachedRequest,
} from "./preflight";

const SIMPLE_GET: RequestOptions = {
	method: "GET",
	contentType: "text/plain",
	customHeader: false,
	credentials: false,
};

describe("decidePreflight", () => {
	it("skips the preflight for a simple GET", () => {
		expect(decidePreflight(SIMPLE_GET)).toEqual({
			required: false,
			reasons: [],
		});
	});

	it("skips the preflight for a form-encoded POST", () => {
		const decision = decidePreflight({
			...SIMPLE_GET,
			method: "POST",
			contentType: "application/x-www-form-urlencoded",
		});
		expect(decision.required).toBe(false);
	});

	it("skips the preflight for HEAD", () => {
		const decision = decidePreflight({ ...SIMPLE_GET, method: "HEAD" });
		expect(decision.required).toBe(false);
	});

	it("requires a preflight for a JSON POST", () => {
		const decision = decidePreflight({
			...SIMPLE_GET,
			method: "POST",
			contentType: "application/json",
		});
		expect(decision.required).toBe(true);
		expect(decision.reasons.join(" ")).toContain("application/json");
	});

	it("requires a preflight for PUT", () => {
		const decision = decidePreflight({ ...SIMPLE_GET, method: "PUT" });
		expect(decision.required).toBe(true);
		expect(decision.reasons.join(" ")).toContain("PUT");
	});

	it("requires a preflight for a custom header", () => {
		const decision = decidePreflight({ ...SIMPLE_GET, customHeader: true });
		expect(decision.required).toBe(true);
	});

	it("does not treat credentials alone as a reason for a preflight", () => {
		const decision = decidePreflight({ ...SIMPLE_GET, credentials: true });
		expect(decision.required).toBe(false);
	});

	it("ignores the content type when the method has no body", () => {
		const decision = decidePreflight({
			...SIMPLE_GET,
			method: "GET",
			contentType: "application/json",
		});
		expect(decision.required).toBe(false);
	});
});

describe("buildPreflightRequestHeaders", () => {
	it("combines requested headers into one line and never sends cookies", () => {
		const headers = buildPreflightRequestHeaders({
			...SIMPLE_GET,
			method: "POST",
			contentType: "application/json",
			customHeader: true,
			credentials: true,
		});
		expect(headers).toContainEqual({
			name: "Access-Control-Request-Headers",
			value: "content-type, x-demo-header",
		});
		expect(headers.some((header) => header.name === "Cookie")).toBe(false);
	});
});

describe("evaluateCorsResponse", () => {
	it("allows a wildcard when the request has no credentials", () => {
		const result = evaluateCorsResponse({
			requestOrigin: PAGE_ORIGIN,
			credentials: false,
			policy: { allowOrigin: "*", allowCredentials: false },
		});
		expect(result.readable).toBe(true);
	});

	it("blocks a wildcard when the request has credentials", () => {
		const result = evaluateCorsResponse({
			requestOrigin: PAGE_ORIGIN,
			credentials: true,
			policy: { allowOrigin: "*", allowCredentials: true },
		});
		expect(result.readable).toBe(false);
		expect(result.reason).toContain("wildcard");
	});

	it("allows an exact origin with credentials", () => {
		const result = evaluateCorsResponse({
			requestOrigin: PAGE_ORIGIN,
			credentials: true,
			policy: { allowOrigin: PAGE_ORIGIN, allowCredentials: true },
		});
		expect(result.readable).toBe(true);
		expect(result.headers).toContainEqual({
			name: "Access-Control-Allow-Credentials",
			value: "true",
		});
		expect(result.headers).toContainEqual({ name: "Vary", value: "Origin" });
	});

	it("blocks a credentialed request when the response does not allow credentials", () => {
		const result = evaluateCorsResponse({
			requestOrigin: PAGE_ORIGIN,
			credentials: true,
			policy: { allowOrigin: PAGE_ORIGIN, allowCredentials: false },
		});
		expect(result.readable).toBe(false);
		expect(result.reason).toContain("Access-Control-Allow-Credentials");
	});

	it("blocks a response with no Access-Control-Allow-Origin header", () => {
		const result = evaluateCorsResponse({
			requestOrigin: PAGE_ORIGIN,
			credentials: false,
			policy: { allowOrigin: null, allowCredentials: false },
		});
		expect(result.readable).toBe(false);
	});

	it("blocks an exact origin that does not match the page", () => {
		const result = evaluateCorsResponse({
			requestOrigin: PAGE_ORIGIN,
			credentials: false,
			policy: {
				allowOrigin: "https://other.example.com",
				allowCredentials: false,
			},
		});
		expect(result.readable).toBe(false);
	});
});

describe("evaluatePreflightCache", () => {
	it("has no valid approval before the first preflight", () => {
		expect(evaluatePreflightCache(null, 0).valid).toBe(false);
	});

	it("stays valid until the max-age boundary", () => {
		const status = evaluatePreflightCache(
			{ approvedAtSeconds: 0, maxAgeSeconds: 60 },
			59,
		);
		expect(status.valid).toBe(true);
		expect(status.secondsRemaining).toBe(1);
	});

	it("expires at exactly max-age", () => {
		const status = evaluatePreflightCache(
			{ approvedAtSeconds: 0, maxAgeSeconds: 60 },
			60,
		);
		expect(status.valid).toBe(false);
		expect(status.expiresAtSeconds).toBe(60);
	});

	it("treats max-age 0 as immediately expired", () => {
		const status = evaluatePreflightCache(
			{ approvedAtSeconds: 10, maxAgeSeconds: 0 },
			10,
		);
		expect(status.valid).toBe(false);
	});
});

describe("sendCachedRequest", () => {
	it("pays for a preflight once and then reuses it", () => {
		let run = createPreflightCacheRun();
		run = sendCachedRequest(run, 60);
		run = sendCachedRequest(run, 60);
		run = sendCachedRequest(run, 60);

		expect(run.requests.map((request) => request.preflight)).toEqual([
			true,
			false,
			false,
		]);
	});

	it("sends a new preflight after the cache expires", () => {
		let run = createPreflightCacheRun();
		run = sendCachedRequest(run, 60);
		run = sendCachedRequest(run, 60);
		run = sendCachedRequest(run, 60);
		run = sendCachedRequest(run, 60);

		expect(run.requests[3]).toMatchObject({
			atSeconds: 60,
			preflight: true,
		});
	});

	it("never caches when max-age is zero", () => {
		let run = createPreflightCacheRun();
		run = sendCachedRequest(run, 0);
		run = sendCachedRequest(run, 0);

		expect(run.requests.every((request) => request.preflight)).toBe(true);
		expect(run.cache).toBeNull();
	});
});

describe("readableResponseHeaders", () => {
	const headers = [
		{ name: "Content-Type", value: "application/json" },
		{ name: "X-Request-Id", value: "req_8f2c" },
		{ name: "ETag", value: "v42" },
	];

	it("reads only safelisted headers without an expose list", () => {
		const result = readableResponseHeaders(headers, null);
		expect(result.readable.map((header) => header.name)).toEqual([
			"Content-Type",
		]);
		expect(result.hidden.map((header) => header.name)).toEqual([
			"X-Request-Id",
			"ETag",
		]);
	});

	it("reads listed custom headers, case-insensitively", () => {
		const result = readableResponseHeaders(headers, "x-request-id, etag");
		expect(result.readable.map((header) => header.name)).toEqual([
			"Content-Type",
			"X-Request-Id",
			"ETag",
		]);
		expect(result.hidden).toEqual([]);
	});

	it("does not treat an unlisted custom header as readable", () => {
		const result = readableResponseHeaders(headers, "X-Other");
		expect(result.readable.map((header) => header.name)).toEqual([
			"Content-Type",
		]);
	});
});
