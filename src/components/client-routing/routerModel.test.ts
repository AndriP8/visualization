import { describe, expect, it } from "vitest";
import {
	createHistory,
	createNestedState,
	createScrollState,
	currentUrl,
	DEMO_ORIGIN,
	decideLinkClick,
	followLink,
	getNextParam,
	goBack,
	goForward,
	navigateNested,
	ROUTE_TABLE,
	resolveRoute,
	runGuards,
	scrollPage,
	setScrollPolicy,
	stepHistory,
} from "./routerModel";

describe("history stack", () => {
	it("pushes, goes back, and goes forward without reloading", () => {
		let history = createHistory("/");
		history = stepHistory(history, { type: "push", url: "/docs" });
		history = stepHistory(history, { type: "push", url: "/pricing" });

		expect(currentUrl(history)).toBe("/pricing");
		expect(history.entries).toHaveLength(3);

		history = stepHistory(history, { type: "back" });
		expect(currentUrl(history)).toBe("/docs");
		expect(history.lastEvent).toBe("popstate");

		history = stepHistory(history, { type: "forward" });
		expect(currentUrl(history)).toBe("/pricing");
	});

	it("replaces the current entry without changing the stack length", () => {
		let history = createHistory("/");
		history = stepHistory(history, { type: "push", url: "/docs" });
		history = stepHistory(history, { type: "push", url: "/pricing" });
		history = stepHistory(history, { type: "back" });

		history = stepHistory(history, {
			type: "replace",
			url: "/docs/settings",
		});

		expect(history.entries.map((entry) => entry.url)).toEqual([
			"/",
			"/docs/settings",
			"/pricing",
		]);
		expect(history.index).toBe(1);
		expect(history.lastEvent).toBe("replaceState");

		history = stepHistory(history, { type: "forward" });
		expect(currentUrl(history)).toBe("/pricing");
	});

	it("drops forward entries when pushing from the middle", () => {
		let history = createHistory("/");
		history = stepHistory(history, { type: "push", url: "/docs" });
		history = stepHistory(history, { type: "push", url: "/pricing" });
		history = stepHistory(history, { type: "back" });
		history = stepHistory(history, { type: "push", url: "/blog" });

		expect(history.entries.map((entry) => entry.url)).toEqual([
			"/",
			"/docs",
			"/blog",
		]);
		expect(history.truncated).toBe(1);
		expect(history.index).toBe(2);
	});
});

describe("link interception", () => {
	const base = { href: "/docs", origin: DEMO_ORIGIN };

	it("intercepts a plain same-origin click", () => {
		const decision = decideLinkClick(base);
		expect(decision.intercept).toBe(true);
		expect(decision.code).toBe("client-navigation");
		expect(decision.url).toBe(`${DEMO_ORIGIN}/docs`);
	});

	it.each([
		["metaKey", "Meta", "new tab"],
		["ctrlKey", "Ctrl", "context menu"],
		["shiftKey", "Shift", "new window"],
		["altKey", "Alt", "downloads"],
	] as const)("leaves %s clicks to the browser", (key, label, outcome) => {
		const decision = decideLinkClick({ ...base, [key]: true });
		expect(decision.intercept).toBe(false);
		expect(decision.code).toBe("modifier-key");
		expect(decision.reason).toContain(label);
		expect(decision.reason).toContain(outcome);
	});

	it("does not intercept external origins", () => {
		const decision = decideLinkClick({
			...base,
			href: "https://other.example/guide",
		});
		expect(decision.intercept).toBe(false);
		expect(decision.code).toBe("external-origin");
	});

	it("does not intercept downloads or another target", () => {
		expect(decideLinkClick({ ...base, download: true }).code).toBe("download");
		expect(decideLinkClick({ ...base, target: "_blank" }).code).toBe(
			"new-tab-target",
		);
	});

	it("does not intercept middle or right clicks", () => {
		expect(decideLinkClick({ ...base, button: "middle" }).code).toBe(
			"middle-click",
		);
		expect(decideLinkClick({ ...base, button: "right" }).code).toBe(
			"right-click",
		);
		expect(
			decideLinkClick({ ...base, href: "mailto:hello@example.com" }).code,
		).toBe("non-http");
	});
});

describe("route matching", () => {
	it("prefers a static route over a dynamic route", () => {
		const dynamicRoute = {
			id: "dynamic",
			pattern: "/users/:id",
			label: "Dynamic",
		};
		const staticRoute = {
			id: "static",
			pattern: "/users/new",
			label: "Static",
		};

		const resolution = resolveRoute("/users/new", [dynamicRoute, staticRoute]);

		expect(resolution.chosen?.route.id).toBe("static");
		expect(resolution.chosen?.params).toEqual({});
	});

	it("extracts parameters from a dynamic route", () => {
		const resolution = resolveRoute("/users/42", ROUTE_TABLE);
		expect(resolution.chosen?.route.id).toBe("user-detail");
		expect(resolution.chosen?.params).toEqual({ id: "42" });
	});

	it("prefers a nested dynamic route over the wildcard", () => {
		const resolution = resolveRoute("/users/42/edit", ROUTE_TABLE);
		expect(resolution.chosen?.route.id).toBe("user-edit");
		expect(resolution.chosen?.params).toEqual({ id: "42" });
	});

	it("falls back to the wildcard and captures the rest", () => {
		const resolution = resolveRoute("/users/42/settings", ROUTE_TABLE);
		expect(resolution.chosen?.route.id).toBe("user-catchall");
		expect(resolution.chosen?.params).toEqual({ "*": "42/settings" });
	});

	it("decodes a parameter once", () => {
		const resolution = resolveRoute("/users/a%2520b", ROUTE_TABLE);
		expect(resolution.chosen?.params).toEqual({ id: "a%20b" });
	});

	it("returns no match when nothing fits", () => {
		const resolution = resolveRoute("/pricing", ROUTE_TABLE);
		expect(resolution.chosen).toBeNull();
	});

	it("reports equal-specificity routes as ambiguous", () => {
		const resolution = resolveRoute("/docs/intro", ROUTE_TABLE);
		expect(resolution.chosen?.route.id).toBe("docs-page");
		expect(resolution.ambiguousWith.map((match) => match.route.id)).toEqual([
			"section-intro",
		]);
	});
});

describe("nested routes", () => {
	it("reuses the layout and remounts the child", () => {
		let state = createNestedState();
		state = navigateNested(state, "/settings/billing");

		expect(state.layoutMounts).toBe(1);
		expect(state.childMounts).toBe(2);
		expect(state.lastTransition).toBe("layout-reused");
	});

	it("keeps both instances when the same route is reopened", () => {
		let state = createNestedState();
		state = navigateNested(state, "/settings/profile");

		expect(state.layoutMounts).toBe(1);
		expect(state.childMounts).toBe(1);
		expect(state.lastTransition).toBe("same-route");
	});

	it("remounts both when the layout changes", () => {
		let state = createNestedState();
		state = navigateNested(state, "/settings/billing");
		state = navigateNested(state, "/dashboard");

		expect(state.layoutMounts).toBe(2);
		expect(state.childMounts).toBe(3);
		expect(state.lastTransition).toBe("layout-remounted");

		state = navigateNested(state, "/settings/profile");
		expect(state.layoutMounts).toBe(3);
		expect(state.childMounts).toBe(4);
	});
});

describe("route guards", () => {
	it("redirects an anonymous user and preserves the intended URL", () => {
		const run = runGuards("/account", {
			authenticated: false,
			guardLogin: false,
		});

		expect(run.chain).toEqual(["/account", "/login?next=%2Faccount"]);
		expect(run.loop).toBe(false);
		if (!run.rendered) throw new Error("expected the login route to render");
		expect(getNextParam(run.rendered)).toBe("/account");
	});

	it("renders the intended route after sign-in", () => {
		const run = runGuards("/account", {
			authenticated: true,
			guardLogin: false,
		});
		expect(run.rendered).toBe("/account");
		expect(run.loop).toBe(false);
	});

	it("lets public routes render", () => {
		const run = runGuards("/guide", {
			authenticated: false,
			guardLogin: false,
		});
		expect(run.rendered).toBe("/guide");
	});

	it("detects a redirect loop when the login route is guarded", () => {
		const run = runGuards("/account", {
			authenticated: false,
			guardLogin: true,
		});
		expect(run.loop).toBe(true);
		expect(run.rendered).toBeNull();
		expect(run.chain.filter((url) => url === "/login")).toHaveLength(2);
	});

	it("lets a signed-in user reach the login route when the bug is on", () => {
		const run = runGuards("/login", {
			authenticated: true,
			guardLogin: true,
		});
		expect(run.rendered).toBe("/login");
	});
});

describe("scroll restoration", () => {
	it("starts a new page at the top and restores the previous entry on Back", () => {
		let state = createScrollState("/");
		state = scrollPage(state, 400);
		state = followLink(state, "/guide");

		expect(state.position).toBe(0);
		expect(state.entries[0]?.scrollY).toBe(400);
		expect(state.lastDecision).toBe("new-page");

		state = scrollPage(state, 180);
		state = goBack(state);
		expect(state.position).toBe(400);
		expect(state.lastDecision).toBe("restored");

		state = goForward(state);
		expect(state.position).toBe(180);
		expect(state.lastDecision).toBe("restored");
	});

	it("loses the saved position on Back when the policy always scrolls to top", () => {
		let state = createScrollState("/");
		state = scrollPage(state, 400);
		state = followLink(state, "/guide");
		state = scrollPage(state, 180);
		state = setScrollPolicy(state, "always-top");
		state = goBack(state);

		expect(state.position).toBe(0);
		expect(state.entries[0]?.scrollY).toBe(400);
		expect(state.lastDecision).toBe("reset-to-top");
	});
});
