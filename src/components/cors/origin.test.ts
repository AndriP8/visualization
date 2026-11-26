import { describe, expect, it } from "vitest";
import { compareOrigins, parseOrigin, URL_PAIRS } from "./origin";

describe("parseOrigin", () => {
	it("normalizes an explicit default port to the default", () => {
		expect(parseOrigin("https://example.com:443/path")).toEqual({
			scheme: "https",
			host: "example.com",
			port: null,
		});
	});

	it("keeps a non-default port", () => {
		expect(parseOrigin("http://localhost:3000/app")).toEqual({
			scheme: "http",
			host: "localhost",
			port: 3000,
		});
	});
});

describe("compareOrigins", () => {
	it("treats a different path as the same origin", () => {
		const result = compareOrigins(
			"https://app.example.com/dashboard",
			"https://app.example.com/api/orders",
		);
		expect(result.sameOrigin).toBe(true);
	});

	it("treats a subdomain as cross-origin", () => {
		const result = compareOrigins(
			"https://example.com",
			"https://api.example.com",
		);
		expect(result.sameOrigin).toBe(false);
		expect(result.rows.find((row) => row.field === "Host")?.matches).toBe(
			false,
		);
	});

	it("treats a port difference as cross-origin", () => {
		const result = compareOrigins(
			"https://example.com",
			"https://example.com:8443",
		);
		expect(result.sameOrigin).toBe(false);
		expect(result.rows.find((row) => row.field === "Port")?.matches).toBe(
			false,
		);
	});

	it("treats a scheme difference as cross-origin", () => {
		const result = compareOrigins("http://example.com", "https://example.com");
		expect(result.sameOrigin).toBe(false);
		expect(result.rows.find((row) => row.field === "Scheme")?.matches).toBe(
			false,
		);
	});

	it("treats an explicit default port as the same origin", () => {
		const result = compareOrigins(
			"https://example.com",
			"https://example.com:443",
		);
		expect(result.sameOrigin).toBe(true);
	});
});

describe("URL_PAIRS", () => {
	it("includes a subdomain case and a port case", () => {
		const ids = URL_PAIRS.map((pair) => pair.id);
		expect(ids).toContain("subdomain");
		expect(ids).toContain("port");
	});
});
