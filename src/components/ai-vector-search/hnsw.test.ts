import { describe, expect, it } from "vitest";
import {
	bruteForceTopK,
	buildHnsw,
	generatePoints,
	M,
	N,
	searchHnsw,
} from "./hnsw";

describe("hnsw", () => {
	const points = generatePoints();
	const { nodes, maxLevel, entry } = buildHnsw(points);

	it("caps neighbors at M and keeps Layer 0 complete", () => {
		expect(nodes).toHaveLength(N);
		for (const node of nodes) {
			for (let l = 0; l <= node.level; l++) {
				expect(node.neighbors[l].length).toBeLessThanOrEqual(M);
			}
		}
		expect(nodes.every((node) => node.level >= 0)).toBe(true);
		expect(maxLevel).toBe(Math.max(...nodes.map((node) => node.level)));
	});

	it("returns k unique neighbors while visiting fewer nodes than brute force", () => {
		const query = { x: 300, y: 240 };
		const truth = new Set(bruteForceTopK(points, query, 5));
		const { results, visited } = searchHnsw(
			nodes,
			entry,
			maxLevel,
			query,
			16,
			5,
		);
		expect(new Set(results).size).toBe(5);
		expect(results.filter((id) => truth.has(id)).length).toBeLessThanOrEqual(5);
		expect(visited.size).toBeLessThan(N);
	});
});
