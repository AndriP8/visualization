import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { test } from "@playwright/test";

const routeTree = fs.readFileSync(
	new URL("../src/routeTree.gen.ts", import.meta.url),
	"utf8",
);
const routes = [
	...new Set([...routeTree.matchAll(/fullPath: '([^']+)'/g)].map((m) => m[1])),
];

test("@baseline records current dark-mode contrast debt", async ({ page }) => {
	test.skip(
		!process.env.AXE_BASELINE,
		"Set AXE_BASELINE=1 to record the dark-mode baseline",
	);
	test.setTimeout(300_000);

	await page.addInitScript(() => {
		localStorage.setItem("theme", "dark");
	});

	const report: Record<string, unknown> = {};

	for (const route of routes) {
		await page.goto(route);
		await page.locator("main h1, main h2").first().waitFor();
		await page.waitForTimeout(1500);

		const results = await new AxeBuilder({ page })
			.withRules(["color-contrast"])
			.exclude(".shiki-wrapper")
			.exclude("[disabled]")
			.exclude('[aria-disabled="true"]')
			.analyze();

		const nodes = results.violations.flatMap((violation) =>
			violation.nodes.map((node) => {
				const data = node.any?.[0]?.data as
					| { fgColor?: string; bgColor?: string; contrastRatio?: number }
					| undefined;
				return `${data?.fgColor ?? "?"} on ${data?.bgColor ?? "?"} (${data?.contrastRatio ?? "?"}:1)`;
			}),
		);

		report[route] = {
			count: nodes.length,
			pairs: [...new Set(nodes)],
		};
	}

	const outDir = path.join("e2e", "baselines");
	fs.mkdirSync(outDir, { recursive: true });
	fs.writeFileSync(
		path.join(outDir, "dark-axe.json"),
		`${JSON.stringify(report, null, 2)}\n`,
	);
});
