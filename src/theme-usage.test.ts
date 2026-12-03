import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

function collectTsx(dir: string): string[] {
	return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
		const file = path.join(dir, entry.name);
		if (entry.isDirectory()) return collectTsx(file);
		return entry.name.endsWith(".tsx") ? [file] : [];
	});
}

describe("theme color usage", () => {
	it("does not use raw text-white", () => {
		const offenders = collectTsx("src").filter((file) =>
			/(?<![\w-])text-white(?![\w-])/.test(fs.readFileSync(file, "utf8")),
		);

		expect(
			offenders,
			"Use text-zinc-50 on neutral surfaces or text-on-accent on solid accent backgrounds",
		).toEqual([]);
	});
});
