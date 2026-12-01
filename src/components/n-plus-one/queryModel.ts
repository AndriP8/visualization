export const QUERY_LATENCY_MS = 1.2;

export interface Author {
	id: number;
	name: string;
	handle: string;
}

export interface Post {
	id: number;
	title: string;
	authorId: number;
}

export const AUTHORS: Author[] = [
	{ id: 1, name: "Maya Chen", handle: "mayacodes" },
	{ id: 2, name: "Devon Park", handle: "devonp" },
	{ id: 3, name: "Priya Shah", handle: "priyabuilds" },
	{ id: 4, name: "Luis Ortega", handle: "luisortega" },
	{ id: 5, name: "Nora Ahmed", handle: "noraahmed" },
];

export const POSTS: Post[] = [
	{ id: 1, title: "Rendering a list without waterfalls", authorId: 1 },
	{ id: 2, title: "The query that runs inside a loop", authorId: 2 },
	{ id: 3, title: "Why eager loading needs a key", authorId: 3 },
	{ id: 4, title: "Batching requests in one tick", authorId: 4 },
	{ id: 5, title: "What a custom batch delay costs", authorId: 5 },
	{ id: 6, title: "A join is not always cheaper", authorId: 1 },
	{ id: 7, title: "Caching per request, not per process", authorId: 2 },
	{ id: 8, title: "Reading a query log by shape", authorId: 3 },
	{ id: 9, title: "When one query becomes 101", authorId: 4 },
	{ id: 10, title: "The fix depends on the shape", authorId: 5 },
];

export function getAuthor(authorId: number): Author {
	const author = AUTHORS.find((item) => item.id === authorId);
	if (!author) throw new Error(`Unknown author: ${authorId}`);
	return author;
}

export type FlatLoadMode = "lazy" | "eager";

export interface QueryEntry {
	id: number;
	kind: "list" | "author";
	label: string;
	sql: string;
	durationMs: number;
}

export interface FlatLoadPlan {
	queries: QueryEntry[];
	queryCount: number;
	latencyMs: number;
}

export function flatLoadPlan(mode: FlatLoadMode): FlatLoadPlan {
	const queries: QueryEntry[] = [
		{
			id: 1,
			kind: "list",
			label: `List ${POSTS.length} posts`,
			sql: "SELECT id, title, author_id FROM posts ORDER BY published_at DESC LIMIT 10;",
			durationMs: QUERY_LATENCY_MS,
		},
	];

	if (mode === "eager") {
		const authorIds = [...new Set(POSTS.map((post) => post.authorId))];
		queries.push({
			id: 2,
			kind: "author",
			label: `Fetch ${authorIds.length} authors in one round trip`,
			sql: `SELECT * FROM authors WHERE id IN (${authorIds.join(", ")});`,
			durationMs: QUERY_LATENCY_MS,
		});
	} else {
		for (const post of POSTS) {
			queries.push({
				id: queries.length + 1,
				kind: "author",
				label: `Author for post #${post.id}`,
				sql: `SELECT * FROM authors WHERE id = ${post.authorId};`,
				durationMs: QUERY_LATENCY_MS,
			});
		}
	}

	return {
		queries,
		queryCount: queries.length,
		latencyMs: queries.length * QUERY_LATENCY_MS,
	};
}

export type NestedBatch = "none" | "authors" | "all";

export interface NestedLoadInput {
	postCount: number;
	avatarsPerAuthor: number;
	batch: NestedBatch;
}

export interface NestedLoadPlan {
	postQueries: number;
	authorQueries: number;
	avatarQueries: number;
	totalQueries: number;
	latencyMs: number;
}

export function nestedLoadPlan({
	postCount,
	avatarsPerAuthor,
	batch,
}: NestedLoadInput): NestedLoadPlan {
	const postQueries = 1;
	const authorQueries = batch === "none" ? postCount : 1;
	const avatarQueries = batch === "all" ? 1 : postCount * avatarsPerAuthor;
	const totalQueries = postQueries + authorQueries + avatarQueries;

	return {
		postQueries,
		authorQueries,
		avatarQueries,
		totalQueries,
		latencyMs: totalQueries * QUERY_LATENCY_MS,
	};
}

export interface AuthorRequest {
	postId: number;
	authorId: number;
	arrivalMs: number;
}

export function authorRequests(gapMs: number): AuthorRequest[] {
	return POSTS.map((post, index) => ({
		postId: post.id,
		authorId: post.authorId,
		arrivalMs: index * gapMs,
	}));
}

export interface LoaderBatch {
	startMs: number;
	endMs: number;
	requests: AuthorRequest[];
	newAuthorIds: number[];
	cacheHits: number;
	coalescedKeys: number;
	query: boolean;
}

export interface LoaderPlan {
	batches: LoaderBatch[];
	queryCount: number;
	cacheHits: number;
	coalescedKeys: number;
	uniqueAuthorCount: number;
	batchWindowMs: number;
}

export interface ScheduleLoadsInput {
	requests: AuthorRequest[];
	windowMs: number;
	cache: boolean;
}

export function scheduleLoads({
	requests,
	windowMs,
	cache,
}: ScheduleLoadsInput): LoaderPlan {
	const sorted = [...requests].sort((a, b) => a.arrivalMs - b.arrivalMs);
	const batches: LoaderBatch[] = [];
	const loaded = new Set<number>();
	let current: AuthorRequest[] = [];
	let startMs = sorted[0]?.arrivalMs ?? 0;

	const flush = () => {
		if (current.length === 0) return;

		const uniqueIds = cache
			? [...new Set(current.map((request) => request.authorId))]
			: current.map((request) => request.authorId);
		const alreadyLoaded = cache ? uniqueIds.filter((id) => loaded.has(id)) : [];
		const newAuthorIds = cache
			? uniqueIds.filter((id) => !loaded.has(id))
			: uniqueIds;
		const coalescedKeys = cache ? current.length - uniqueIds.length : 0;

		for (const id of newAuthorIds) loaded.add(id);

		batches.push({
			startMs,
			endMs: startMs + windowMs,
			requests: current,
			newAuthorIds,
			cacheHits: alreadyLoaded.length,
			coalescedKeys,
			query: newAuthorIds.length > 0,
		});
		current = [];
	};

	for (const request of sorted) {
		if (current.length === 0) {
			startMs = request.arrivalMs;
		} else if (request.arrivalMs >= startMs + windowMs) {
			flush();
			startMs = request.arrivalMs;
		}
		current.push(request);
	}
	flush();

	return {
		batches,
		queryCount: batches.filter((batch) => batch.query).length,
		cacheHits: batches.reduce((sum, batch) => sum + batch.cacheHits, 0),
		coalescedKeys: batches.reduce((sum, batch) => sum + batch.coalescedKeys, 0),
		uniqueAuthorCount: new Set(sorted.map((request) => request.authorId)).size,
		batchWindowMs: windowMs,
	};
}

export interface JoinBatchMetrics {
	queries: number;
	rows: number;
	bytes: number;
	latencyMs: number;
	cacheable: boolean;
}

export interface JoinVsBatchInput {
	postCount: number;
	commentsPerPost: number;
}

export interface JoinVsBatchResult {
	join: JoinBatchMetrics;
	batch: JoinBatchMetrics;
	commentCount: number;
	winner: "join" | "batch";
}

const JOIN_ROW_BYTES = 240;
const POST_ROW_BYTES = 120;
const COMMENT_ROW_BYTES = 100;
const ROUND_TRIP_MS = 2;
const TRANSFER_BYTES_PER_MS = 4000;

export function compareJoinVsBatch({
	postCount,
	commentsPerPost,
}: JoinVsBatchInput): JoinVsBatchResult {
	const commentCount = postCount * commentsPerPost;
	const joinBytes = commentCount * JOIN_ROW_BYTES;
	const batchBytes =
		postCount * POST_ROW_BYTES + commentCount * COMMENT_ROW_BYTES;
	const joinLatencyMs = ROUND_TRIP_MS + joinBytes / TRANSFER_BYTES_PER_MS;
	const batchLatencyMs = ROUND_TRIP_MS * 2 + batchBytes / TRANSFER_BYTES_PER_MS;

	return {
		join: {
			queries: 1,
			rows: commentCount,
			bytes: joinBytes,
			latencyMs: joinLatencyMs,
			cacheable: false,
		},
		batch: {
			queries: 2,
			rows: postCount + commentCount,
			bytes: batchBytes,
			latencyMs: batchLatencyMs,
			cacheable: true,
		},
		commentCount,
		winner: joinLatencyMs <= batchLatencyMs ? "join" : "batch",
	};
}

export interface QueryLogEntry {
	id: number;
	sql: string;
	durationMs: number;
}

const POSTS_QUERY: QueryLogEntry = {
	id: 1,
	sql: "SELECT id, title, author_id FROM posts ORDER BY published_at DESC LIMIT 10;",
	durationMs: 0.8,
};

export const N_PLUS_ONE_LOG: QueryLogEntry[] = [
	POSTS_QUERY,
	...POSTS.map((post, index) => ({
		id: index + 2,
		sql: `SELECT * FROM authors WHERE id = ${post.authorId};`,
		durationMs: 0.3,
	})),
	{
		id: 12,
		sql: "SELECT count(*) FROM comments WHERE post_id = 4;",
		durationMs: 0.4,
	},
];

export const FIXED_LOG: QueryLogEntry[] = [
	POSTS_QUERY,
	{
		id: 2,
		sql: "SELECT * FROM authors WHERE id IN (1, 2, 3, 4, 5);",
		durationMs: 0.6,
	},
	{
		id: 3,
		sql: "SELECT count(*) FROM comments WHERE post_id = 4;",
		durationMs: 0.4,
	},
];

export function normalizeQueryShape(sql: string): string {
	return sql
		.replace(/'[^']*'/g, "?")
		.replace(/\b\d+(?:\.\d+)?\b/g, "?")
		.replace(/\s+/g, " ")
		.trim()
		.toLowerCase()
		.replace(/;$/, "");
}

export interface QueryShapeGroup {
	shape: string;
	entries: QueryLogEntry[];
	count: number;
}

export interface QueryLogSummary {
	groups: QueryShapeGroup[];
	repeatedGroups: QueryShapeGroup[];
	duplicateCount: number;
	repeatedQueryCount: number;
	nPlusOne: boolean;
}

export function summarizeQueryLog(
	entries: QueryLogEntry[],
	minRepeats = 2,
): QueryLogSummary {
	const byShape = new Map<string, QueryLogEntry[]>();

	for (const entry of entries) {
		const shape = normalizeQueryShape(entry.sql);
		const group = byShape.get(shape) ?? [];
		group.push(entry);
		byShape.set(shape, group);
	}

	const groups = [...byShape.entries()]
		.map(([shape, groupEntries]) => ({
			shape,
			entries: groupEntries,
			count: groupEntries.length,
		}))
		.sort((a, b) => b.count - a.count);
	const repeatedGroups = groups.filter((group) => group.count > 1);

	return {
		groups,
		repeatedGroups,
		duplicateCount: repeatedGroups.reduce(
			(sum, group) => sum + group.count - 1,
			0,
		),
		repeatedQueryCount: repeatedGroups.reduce(
			(sum, group) => sum + group.count,
			0,
		),
		nPlusOne: repeatedGroups.some(
			(group) =>
				group.count >= minRepeats && / where .* = \?/.test(group.shape),
		),
	};
}
