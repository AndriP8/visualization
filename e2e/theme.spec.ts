import fs from "node:fs";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const routeTree = fs.readFileSync(
	new URL("../src/routeTree.gen.ts", import.meta.url),
	"utf8",
);
const routes = [
	...new Set([...routeTree.matchAll(/fullPath: '([^']+)'/g)].map((m) => m[1])),
];

function luminance(color: string) {
	const channels = color
		.match(/\d+/g)
		?.slice(0, 3)
		.map(Number)
		.map((value) => {
			const channel = value / 255;
			return channel <= 0.03928
				? channel / 12.92
				: ((channel + 0.055) / 1.055) ** 2.4;
		});

	if (!channels || channels.length < 3) return 0;

	return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

for (const theme of ["light", "dark"] as const) {
	test.describe(`${theme} theme`, () => {
		for (const route of routes) {
			test(`${route} renders cleanly`, async ({ page }) => {
				await page.addInitScript((value) => {
					localStorage.setItem("theme", value);
				}, theme);
				const errors: Error[] = [];
				page.on("pageerror", (error) => errors.push(error));

				await page.goto(route);
				const heading = page.locator("main h1, main h2").first();
				await expect(heading).toBeVisible();
				await expect(heading).not.toHaveText("");

				if (theme === "light") {
					await expect(page.locator("html")).toHaveClass(/light/);
				} else {
					await expect(page.locator("html")).not.toHaveClass(/light/);
				}

				const background = await page.evaluate(() => {
					const surface = document.querySelector("#root > div");
					return surface ? getComputedStyle(surface).backgroundColor : "";
				});
				const value = luminance(background);
				expect(
					theme === "light" ? value > 0.7 : value < 0.2,
					`${route} background ${background} in ${theme} mode`,
				).toBe(true);

				// Let entrance animations settle before auditing colors.
				await page.waitForTimeout(1500);
				expect(errors, `${route} page errors`).toEqual([]);

				if (theme === "light") {
					// Inactive/future states are de-emphasized with low opacity. Test their
					// underlying colors at full strength instead of failing on intentional dimming.
					await page.addStyleTag({
						content:
							"*,*::before,*::after{transition:none!important;animation:none!important}",
					});
					await page.evaluate(() => {
						for (const element of document.querySelectorAll<HTMLElement>("*")) {
							const opacity = Number.parseFloat(
								getComputedStyle(element).opacity,
							);
							if (opacity === 0) {
								element.style.display = "none";
							} else if (opacity < 0.75) {
								element.style.opacity = "1";
							}
						}
					});

					const results = await new AxeBuilder({ page })
						.withRules(["color-contrast"])
						.exclude(".shiki-wrapper")
						.exclude("[disabled]")
						.exclude('[aria-disabled="true"]')
						.analyze();

					const violations = [
						...new Map(
							results.violations.flatMap((violation) =>
								violation.nodes.map((node) => {
									const data = node.any?.[0]?.data as
										| {
												fgColor?: string;
												bgColor?: string;
												contrastRatio?: number;
										  }
										| undefined;
									const key = `${data?.fgColor}|${data?.bgColor}`;
									return [
										key,
										`${data?.fgColor ?? "?"} on ${data?.bgColor ?? "?"} (${data?.contrastRatio ?? "?"}:1), e.g. ${node.target.join(" ")}`,
									] as const;
								}),
							),
						).values(),
					];
					expect(violations, `${route} contrast violations`).toEqual([]);
				}
			});
		}
	});
}

test.describe("theme switching", () => {
	test("follows the system preference on first visit", async ({ page }) => {
		await page.emulateMedia({ colorScheme: "light" });
		await page.goto("/");
		await expect(page.locator("html")).toHaveClass(/light/);
	});

	test("toggle persists across reloads", async ({ page }) => {
		await page.emulateMedia({ colorScheme: "dark" });
		await page.goto("/");
		await expect(page.locator("html")).not.toHaveClass(/light/);

		await page
			.getByRole("button", { name: "Switch to light theme" })
			.first()
			.click();
		await expect(page.locator("html")).toHaveClass(/light/);
		expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe(
			"light",
		);

		await page.reload();
		await expect(page.locator("html")).toHaveClass(/light/);
		await page
			.getByRole("button", { name: "Switch to dark theme" })
			.first()
			.click();
		await expect(page.locator("html")).not.toHaveClass(/light/);
		expect(await page.evaluate(() => localStorage.getItem("theme"))).toBe(
			"dark",
		);
	});
});

test.describe("mobile", () => {
	test.use({ viewport: { width: 390, height: 844 } });

	test("header toggle switches the theme", async ({ page }) => {
		await page.emulateMedia({ colorScheme: "dark" });
		await page.goto("/");
		await page
			.getByRole("banner")
			.getByRole("button", { name: "Switch to light theme" })
			.click();
		await expect(page.locator("html")).toHaveClass(/light/);
	});
});
