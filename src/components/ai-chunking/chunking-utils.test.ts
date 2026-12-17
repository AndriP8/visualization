import { describe, expect, it } from "vitest";
import { SAMPLE_DOC, semanticChunks } from "./chunking-utils";

describe("semanticChunks", () => {
	it("groups the sample document by topic at the default threshold", () => {
		const chunks = semanticChunks(SAMPLE_DOC, 0.06);
		expect(chunks).toHaveLength(3);
		expect(chunks[0].text).toContain("B-Trees");
		expect(chunks[1].text).toContain("HTTP caching");
		expect(chunks[2].text).toContain("OAuth 2.0");
	});

	it("fragments into sentences at high thresholds", () => {
		const chunks = semanticChunks(SAMPLE_DOC, 0.5);
		expect(chunks).toHaveLength(12);
	});
});
