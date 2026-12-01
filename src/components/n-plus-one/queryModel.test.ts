import { describe, expect, it } from "vitest";
import {
	authorRequests,
	compareJoinVsBatch,
	FIXED_LOG,
	flatLoadPlan,
	N_PLUS_ONE_LOG,
	nestedLoadPlan,
	normalizeQueryShape,
	QUERY_LATENCY_MS,
	scheduleLoads,
	summarizeQueryLog,
} from "./queryModel";

describe("flatLoadPlan", () => {
	it("runs one list query plus one author query per post when lazy", () => {
		const plan = flatLoadPlan("lazy");

		expect(plan.queryCount).toBe(11);
		expect(plan.latencyMs).toBeCloseTo(11 * QUERY_LATENCY_MS);
		expect(
			plan.queries.filter((query) => query.kind === "author"),
		).toHaveLength(10);
	});

	it("fetches the list and all authors in two queries when eager", () => {
		const plan = flatLoadPlan("eager");

		expect(plan.queryCount).toBe(2);
		expect(plan.queries[1]?.sql).toContain("IN (1, 2, 3, 4, 5)");
	});
});

describe("nestedLoadPlan", () => {
	it("grows as 1 + N + N * M when each avatar row is a lookup", () => {
		const plan = nestedLoadPlan({
			postCount: 10,
			avatarsPerAuthor: 3,
			batch: "none",
		});

		expect(plan.totalQueries).toBe(41);
		expect(plan.authorQueries).toBe(10);
		expect(plan.avatarQueries).toBe(30);
	});

	it("removes the author level but keeps the avatar lookups", () => {
		const authorsOnly = nestedLoadPlan({
			postCount: 10,
			avatarsPerAuthor: 3,
			batch: "authors",
		});
		const bothLevels = nestedLoadPlan({
			postCount: 10,
			avatarsPerAuthor: 3,
			batch: "all",
		});

		expect(authorsOnly.totalQueries).toBe(32);
		expect(bothLevels.totalQueries).toBe(3);
	});
});

describe("scheduleLoads", () => {
	it("groups requests inside the same custom delay window", () => {
		const plan = scheduleLoads({
			requests: [
				{ postId: 1, authorId: 1, arrivalMs: 0 },
				{ postId: 2, authorId: 2, arrivalMs: 9 },
				{ postId: 3, authorId: 3, arrivalMs: 10 },
			],
			windowMs: 10,
			cache: false,
		});

		expect(plan.batches).toHaveLength(2);
		expect(plan.batches[0]?.requests).toHaveLength(2);
		expect(plan.batches[1]?.requests).toHaveLength(1);
	});

	it("sends more queries when the window is shorter", () => {
		const requests = authorRequests(1);
		const narrow = scheduleLoads({ requests, windowMs: 2, cache: false });
		const wide = scheduleLoads({ requests, windowMs: 12, cache: false });

		expect(narrow.batches).toHaveLength(5);
		expect(narrow.queryCount).toBe(5);
		expect(wide.batches).toHaveLength(1);
		expect(wide.queryCount).toBe(1);
	});

	it("uses the per-request cache for repeated author ids across batches", () => {
		const plan = scheduleLoads({
			requests: authorRequests(1),
			windowMs: 12,
			cache: true,
		});

		expect(plan.queryCount).toBe(1);
		expect(plan.cacheHits).toBe(0);
		expect(plan.coalescedKeys).toBe(5);
		expect(plan.uniqueAuthorCount).toBe(5);
	});

	it("counts cache hits only for keys loaded in an earlier batch", () => {
		const plan = scheduleLoads({
			requests: authorRequests(1),
			windowMs: 2,
			cache: true,
		});

		expect(plan.batches).toHaveLength(5);
		expect(plan.queryCount).toBe(3);
		expect(plan.cacheHits).toBe(5);
		expect(plan.coalescedKeys).toBe(0);
		expect(plan.batches[3]?.query).toBe(false);
	});

	it("sends duplicate keys when caching is off", () => {
		const plan = scheduleLoads({
			requests: authorRequests(1),
			windowMs: 12,
			cache: false,
		});

		expect(plan.queryCount).toBe(1);
		expect(plan.cacheHits).toBe(0);
		expect(plan.coalescedKeys).toBe(0);
		expect(plan.batches[0]?.newAuthorIds).toEqual([
			1, 2, 3, 4, 5, 1, 2, 3, 4, 5,
		]);
	});
});

describe("compareJoinVsBatch", () => {
	it("multiplies joined rows and keeps batched result sets separate", () => {
		const result = compareJoinVsBatch({
			postCount: 10,
			commentsPerPost: 3,
		});

		expect(result.commentCount).toBe(30);
		expect(result.join.rows).toBe(30);
		expect(result.batch.rows).toBe(40);
		expect(result.join.cacheable).toBe(false);
		expect(result.batch.cacheable).toBe(true);
	});

	it("switches the modeled winner as the one-to-many set grows", () => {
		const small = compareJoinVsBatch({ postCount: 10, commentsPerPost: 1 });
		const large = compareJoinVsBatch({ postCount: 10, commentsPerPost: 8 });

		expect(small.winner).toBe("join");
		expect(large.winner).toBe("batch");
	});
});

describe("query log detector", () => {
	it("normalizes literal values into one shape", () => {
		expect(normalizeQueryShape("SELECT * FROM authors WHERE id = 42;")).toBe(
			normalizeQueryShape("SELECT * FROM authors WHERE id = 7;"),
		);
	});

	it("finds repeated author lookups in the N+1 log", () => {
		const summary = summarizeQueryLog(N_PLUS_ONE_LOG);

		expect(summary.nPlusOne).toBe(true);
		expect(summary.repeatedGroups[0]?.count).toBe(10);
		expect(summary.duplicateCount).toBe(9);
		expect(summary.repeatedQueryCount).toBe(10);
	});

	it("reports no duplicate shape for the fixed log", () => {
		const summary = summarizeQueryLog(FIXED_LOG);

		expect(summary.nPlusOne).toBe(false);
		expect(summary.repeatedGroups).toHaveLength(0);
		expect(summary.duplicateCount).toBe(0);
	});

	it("flags a two-repeat equality lookup", () => {
		const summary = summarizeQueryLog([
			{
				id: 1,
				sql: "SELECT * FROM authors WHERE id = 1;",
				durationMs: 0.3,
			},
			{
				id: 2,
				sql: "SELECT * FROM authors WHERE id = 2;",
				durationMs: 0.3,
			},
		]);

		expect(summary.nPlusOne).toBe(true);
		expect(summary.duplicateCount).toBe(1);
	});
});
