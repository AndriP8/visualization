import { describe, expect, it } from "vitest";
import {
	advanceDnsTtl,
	buildDnsLookup,
	buildHandshake,
	buildRedirectPlan,
	buildWaterfall,
	COLD_LOAD_MS,
	DNS_TTL_SECONDS,
	DNS_TTL_STEP_SECONDS,
	originSetupMs,
	RTT_MS,
} from "./requestModel";

describe("buildDnsLookup", () => {
	it("walks the full chain on a typical cold lookup", () => {
		const lookup = buildDnsLookup("cold");

		expect(lookup.steps.map((step) => step.id)).toEqual([
			"browser-cache",
			"os-cache",
			"resolver",
			"root",
			"tld",
			"authoritative",
		]);
		expect(lookup.queryCount).toBe(4);
		expect(lookup.totalLatencyMs).toBe(120);
		expect(lookup.steps.at(-1)?.answer).toBe("203.0.113.10");
	});

	it("answers from the browser cache with no network queries when warm", () => {
		const lookup = buildDnsLookup("warm");

		expect(lookup.steps).toHaveLength(1);
		expect(lookup.steps[0].id).toBe("browser-cache");
		expect(lookup.steps[0].answer).toContain("203.0.113.10");
		expect(lookup.queryCount).toBe(0);
		expect(lookup.totalLatencyMs).toBe(0);
	});

	it("counts down the cache TTL and clamps at zero", () => {
		expect(advanceDnsTtl(DNS_TTL_SECONDS, DNS_TTL_STEP_SECONDS)).toBe(60);
		expect(advanceDnsTtl(60, DNS_TTL_STEP_SECONDS)).toBe(0);
		expect(advanceDnsTtl(30, DNS_TTL_STEP_SECONDS)).toBe(0);
	});

	it("falls back to a cold lookup once the TTL expires", () => {
		const lookup = buildDnsLookup("warm", 0);

		expect(lookup.steps).toHaveLength(6);
		expect(lookup.queryCount).toBe(4);
		expect(lookup.totalLatencyMs).toBe(120);
	});
});

describe("buildHandshake", () => {
	it("costs 2 RTTs for TCP plus TLS 1.3", () => {
		const handshake = buildHandshake({ tls: "1.3", connection: "new" });

		expect(handshake.totalRtt).toBe(2);
		expect(handshake.phases.map((phase) => phase.rtt)).toEqual([1, 1]);
	});

	it("adds one extra round trip for TLS 1.2", () => {
		const handshake = buildHandshake({ tls: "1.2", connection: "new" });

		expect(handshake.totalRtt).toBe(3);
	});

	it("costs 0 RTTs when the connection is reused", () => {
		expect(buildHandshake({ tls: "1.3", connection: "reused" }).totalRtt).toBe(
			0,
		);
		expect(
			buildHandshake({ tls: "1.2", connection: "reused" }).phases,
		).toHaveLength(0);
	});
});

describe("originSetupMs", () => {
	it("is free for the same origin", () => {
		expect(originSetupMs("https://example.com", "https://example.com")).toBe(0);
	});

	it("adds DNS for a new host", () => {
		expect(
			originSetupMs("https://example.com", "https://www.example.com"),
		).toBe(buildDnsLookup("cold").totalLatencyMs + 2 * RTT_MS);
	});

	it("adds TCP and TLS, but no DNS, for a same-host scheme change", () => {
		expect(originSetupMs("ftp://example.com", "https://example.com")).toBe(
			2 * RTT_MS,
		);
	});
});

describe("buildRedirectPlan", () => {
	const initialSetupMs = buildDnsLookup("cold").totalLatencyMs + 2 * RTT_MS;

	it("charges one full round trip per redirect", () => {
		const chain = buildRedirectPlan({ target: "chain", connection: "reused" });

		expect(chain.redirectCount).toBe(3);
		expect(chain.redirectMs).toBe(3 * RTT_MS);
		expect(chain.hops.map((hop) => hop.id)).toEqual([
			"path-v2",
			"host",
			"path-new",
			"final",
		]);
		expect(chain.hops.at(-1)?.status).toBe(200);
	});

	it("adds setup only when an origin changes", () => {
		const chain = buildRedirectPlan({ target: "chain", connection: "new" });

		expect(chain.hops.map((hop) => [hop.id, hop.setupMs])).toEqual([
			["path-v2", 0],
			["host", initialSetupMs],
			["path-new", 0],
			["final", 0],
		]);
		expect(chain.setupMs).toBe(2 * initialSetupMs);
	});

	it("reuses only the first origin", () => {
		const reused = buildRedirectPlan({
			target: "chain",
			connection: "reused",
		});

		expect(reused.setupMs).toBe(initialSetupMs);
	});

	it("charges the initial setup only when the connection is new", () => {
		const fresh = buildRedirectPlan({ target: "chain", connection: "new" });
		const reused = buildRedirectPlan({
			target: "chain",
			connection: "reused",
		});

		expect(fresh.setupMs - reused.setupMs).toBe(initialSetupMs);
		expect(fresh.totalMs - reused.totalMs).toBe(initialSetupMs);
		expect(reused.redirectMs).toBe(fresh.redirectMs);
	});

	it("removes all redirects for a direct URL", () => {
		const direct = buildRedirectPlan({
			target: "direct",
			connection: "reused",
		});
		const freshDirect = buildRedirectPlan({
			target: "direct",
			connection: "new",
		});

		expect(direct.redirectCount).toBe(0);
		expect(direct.setupMs).toBe(0);
		expect(direct.totalMs).toBe(80);
		expect(freshDirect.totalMs - direct.totalMs).toBe(initialSetupMs);
	});

	it.each([
		["chain", "new", 600],
		["chain", "reused", 400],
		["direct", "new", 280],
		["direct", "reused", 80],
	] as const)("%s with %s connection totals %i ms", (target, connection, total) => {
		expect(buildRedirectPlan({ target, connection }).totalMs).toBe(total);
	});
});

describe("buildWaterfall", () => {
	it("pays for every stage on a cold load with a new connection", () => {
		const waterfall = buildWaterfall({ cache: "cold", connection: "new" });

		expect(waterfall.segments.map((segment) => segment.id)).toEqual([
			"dns",
			"tcp",
			"tls",
			"redirects",
			"request",
			"server",
			"first-byte",
		]);
		expect(waterfall.totalMs).toBe(COLD_LOAD_MS);
		expect(
			waterfall.segments.find((segment) => segment.id === "redirects")
				?.durationMs,
		).toBe(320);
		expect(waterfall.savedMs).toBe(0);
	});

	it("removes DNS when the cache is warm", () => {
		const waterfall = buildWaterfall({ cache: "warm", connection: "new" });

		expect(waterfall.segments.map((segment) => segment.id)).not.toContain(
			"dns",
		);
		expect(waterfall.totalMs).toBe(480);
		expect(waterfall.savedMs).toBe(120);
	});

	it("removes DNS, TCP, and TLS when the connection is reused", () => {
		const waterfall = buildWaterfall({ cache: "cold", connection: "reused" });

		expect(waterfall.segments.map((segment) => segment.id)).toEqual([
			"redirects",
			"request",
			"server",
			"first-byte",
		]);
		expect(waterfall.skipped).toEqual(["dns", "tcp", "tls"]);
		expect(waterfall.totalMs).toBe(400);
		expect(waterfall.savedMs).toBe(200);
	});

	it("keeps the active stages contiguous", () => {
		const waterfall = buildWaterfall({ cache: "warm", connection: "new" });

		for (let index = 1; index < waterfall.segments.length; index++) {
			const previous = waterfall.segments[index - 1];
			const current = waterfall.segments[index];
			expect(current.startMs).toBe(previous.startMs + previous.durationMs);
		}
	});
});
