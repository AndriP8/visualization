export const DEMO_ORIGIN = "https://app.example";

// Browser history
export type HistoryEvent =
	| "initial"
	| "pushState"
	| "replaceState"
	| "popstate";

export interface HistoryEntry {
	id: number;
	url: string;
}

export interface RouterHistory {
	entries: HistoryEntry[];
	index: number;
	nextId: number;
	lastEvent: HistoryEvent;
	truncated: number;
}

export type HistoryAction =
	| { type: "push"; url: string }
	| { type: "replace"; url: string }
	| { type: "back" }
	| { type: "forward" }
	| { type: "reset" };

export function createHistory(initialUrl = "/"): RouterHistory {
	return {
		entries: [{ id: 1, url: initialUrl }],
		index: 0,
		nextId: 2,
		lastEvent: "initial",
		truncated: 0,
	};
}

export function stepHistory(
	state: RouterHistory,
	action: HistoryAction,
): RouterHistory {
	switch (action.type) {
		case "push": {
			const kept = state.entries.slice(0, state.index + 1);
			const dropped = state.entries.length - kept.length;
			return {
				...state,
				entries: [...kept, { id: state.nextId, url: action.url }],
				index: kept.length,
				nextId: state.nextId + 1,
				lastEvent: "pushState",
				truncated: state.truncated + dropped,
			};
		}
		case "replace": {
			const entries = state.entries.map((entry, index) =>
				index === state.index ? { ...entry, url: action.url } : entry,
			);
			return { ...state, entries, lastEvent: "replaceState" };
		}
		case "back":
			return {
				...state,
				index: Math.max(0, state.index - 1),
				lastEvent: "popstate",
			};
		case "forward":
			return {
				...state,
				index: Math.min(state.entries.length - 1, state.index + 1),
				lastEvent: "popstate",
			};
		case "reset":
			return createHistory();
	}
}

export function currentUrl(state: RouterHistory): string {
	return state.entries[state.index]?.url ?? "/";
}

// Link interception
export type MouseButton = "left" | "middle" | "right";

export interface LinkClick {
	href: string;
	origin: string;
	button?: MouseButton;
	metaKey?: boolean;
	ctrlKey?: boolean;
	shiftKey?: boolean;
	altKey?: boolean;
	target?: string;
	download?: boolean;
}

export type LinkDecisionCode =
	| "client-navigation"
	| "modifier-key"
	| "middle-click"
	| "right-click"
	| "external-origin"
	| "download"
	| "new-tab-target"
	| "non-http"
	| "invalid-url";

export interface LinkDecision {
	intercept: boolean;
	code: LinkDecisionCode;
	reason: string;
	url: string;
}

export function decideLinkClick(click: LinkClick): LinkDecision {
	const button = click.button ?? "left";
	const target = click.target ?? "_self";

	if (click.download) {
		return {
			intercept: false,
			code: "download",
			reason:
				"The download attribute asks the browser to save a file, not render a route.",
			url: click.href,
		};
	}

	if (button === "middle") {
		return {
			intercept: false,
			code: "middle-click",
			reason: "A middle click opens a new tab, so the browser owns it.",
			url: click.href,
		};
	}

	if (button === "right") {
		return {
			intercept: false,
			code: "right-click",
			reason:
				"A right click opens the context menu and performs no navigation.",
			url: click.href,
		};
	}

	if (target !== "_self") {
		return {
			intercept: false,
			code: "new-tab-target",
			reason:
				"A target other than _self opens a different tab or window. Leave it to the browser.",
			url: click.href,
		};
	}

	const modifierReason = click.metaKey
		? "Meta (Cmd on macOS) opens the link in a new tab."
		: click.ctrlKey
			? "Ctrl opens a new tab on Windows and Linux; on macOS it opens the context menu."
			: click.shiftKey
				? "Shift opens the link in a new window."
				: click.altKey
					? "Alt (Option on macOS) downloads the target in Chrome and Firefox."
					: null;

	if (modifierReason) {
		return {
			intercept: false,
			code: "modifier-key",
			reason: `${modifierReason} A router must leave the click alone.`,
			url: click.href,
		};
	}

	let url: URL;
	try {
		url = new URL(click.href, click.origin);
	} catch {
		return {
			intercept: false,
			code: "invalid-url",
			reason: "The href cannot be parsed, so the browser keeps it.",
			url: click.href,
		};
	}

	if (url.protocol !== "http:" && url.protocol !== "https:") {
		return {
			intercept: false,
			code: "non-http",
			reason: `Only HTTP(S) URLs can be client routes. This link uses ${url.protocol}`,
			url: url.href,
		};
	}

	const currentOrigin = new URL(click.origin).origin;
	if (url.origin !== currentOrigin) {
		return {
			intercept: false,
			code: "external-origin",
			reason:
				"The href is on another origin. Only the browser can perform that navigation.",
			url: url.href,
		};
	}

	return {
		intercept: true,
		code: "client-navigation",
		reason:
			"Plain left click on a same-origin page link. The router can render this route in place.",
		url: url.href,
	};
}

// Route matching
export interface RouteDefinition {
	id: string;
	pattern: string;
	label: string;
}

export interface RouteMatch {
	route: RouteDefinition;
	params: Record<string, string>;
	staticCount: number;
	dynamicCount: number;
	wildcardCount: number;
	score: number;
}

export interface RouteResolution {
	pathname: string;
	ranked: RouteMatch[];
	chosen: RouteMatch | null;
	ambiguousWith: RouteMatch[];
}

export const ROUTE_TABLE: RouteDefinition[] = [
	{ id: "user-new", pattern: "/users/new", label: "New user" },
	{ id: "user-detail", pattern: "/users/:id", label: "User profile" },
	{ id: "user-edit", pattern: "/users/:id/edit", label: "Edit user" },
	{ id: "user-catchall", pattern: "/users/*", label: "Users fallback" },
	{ id: "docs-page", pattern: "/docs/:page", label: "Documentation page" },
	{ id: "section-intro", pattern: "/:section/intro", label: "Section intro" },
];

function pathSegments(value: string): string[] {
	return value.split("?")[0].split("#")[0].split("/").filter(Boolean);
}

function safeDecode(value: string): string {
	try {
		return decodeURIComponent(value);
	} catch {
		return value;
	}
}

function matchPattern(
	segments: string[],
	pattern: string,
): { params: Record<string, string>; shape: [number, number, number] } | null {
	const patternSegments = pathSegments(pattern);
	const params: Record<string, string> = {};
	let staticCount = 0;
	let dynamicCount = 0;
	let wildcardCount = 0;

	for (let index = 0; index < patternSegments.length; index++) {
		const patternSegment = patternSegments[index];
		const pathSegment = segments[index];

		if (patternSegment === "*") {
			wildcardCount = 1;
			params["*"] = segments.slice(index).map(safeDecode).join("/");
			return { params, shape: [staticCount, dynamicCount, wildcardCount] };
		}

		if (pathSegment === undefined) return null;

		if (patternSegment.startsWith(":")) {
			dynamicCount++;
			params[patternSegment.slice(1)] = safeDecode(pathSegment);
			continue;
		}

		if (patternSegment !== pathSegment) return null;
		staticCount++;
	}

	if (segments.length !== patternSegments.length) return null;
	return { params, shape: [staticCount, dynamicCount, wildcardCount] };
}

export function resolveRoute(
	pathname: string,
	routes: RouteDefinition[] = ROUTE_TABLE,
): RouteResolution {
	const segments = pathSegments(pathname);
	const matches: Array<RouteMatch & { order: number }> = [];

	routes.forEach((route, order) => {
		const result = matchPattern(segments, route.pattern);
		if (!result) return;
		const [staticCount, dynamicCount, wildcardCount] = result.shape;
		matches.push({
			route,
			params: result.params,
			staticCount,
			dynamicCount,
			wildcardCount,
			score: staticCount * 3 + dynamicCount * 2 + wildcardCount,
			order,
		});
	});

	matches.sort(
		(a, b) =>
			b.score - a.score ||
			b.staticCount - a.staticCount ||
			a.dynamicCount - b.dynamicCount ||
			a.order - b.order,
	);

	const ranked = matches.map((match) => ({
		route: match.route,
		params: match.params,
		staticCount: match.staticCount,
		dynamicCount: match.dynamicCount,
		wildcardCount: match.wildcardCount,
		score: match.score,
	}));
	const chosen = ranked[0] ?? null;
	const ambiguousWith = chosen
		? ranked
				.slice(1)
				.filter(
					(match) =>
						match.staticCount === chosen.staticCount &&
						match.dynamicCount === chosen.dynamicCount &&
						match.wildcardCount === chosen.wildcardCount,
				)
		: [];

	return {
		pathname,
		ranked,
		chosen,
		ambiguousWith,
	};
}

// Nested routes
export interface NestedRouteDefinition {
	path: string;
	layoutId: string;
	layoutLabel: string;
	childId: string;
	childLabel: string;
}

export const NESTED_ROUTES: NestedRouteDefinition[] = [
	{
		path: "/settings/profile",
		layoutId: "settings",
		layoutLabel: "Settings layout",
		childId: "profile",
		childLabel: "Profile",
	},
	{
		path: "/settings/billing",
		layoutId: "settings",
		layoutLabel: "Settings layout",
		childId: "billing",
		childLabel: "Billing",
	},
	{
		path: "/dashboard",
		layoutId: "dashboard",
		layoutLabel: "Dashboard layout",
		childId: "overview",
		childLabel: "Overview",
	},
];

export type NestedTransition =
	| "initial"
	| "same-route"
	| "layout-reused"
	| "layout-remounted";

export interface NestedState {
	path: string;
	layoutId: string;
	layoutLabel: string;
	childId: string;
	childLabel: string;
	layoutMounts: number;
	childMounts: number;
	lastTransition: NestedTransition;
}

export function createNestedState(path = "/settings/profile"): NestedState {
	const route =
		NESTED_ROUTES.find((candidate) => candidate.path === path) ??
		NESTED_ROUTES[0];
	return {
		path: route.path,
		layoutId: route.layoutId,
		layoutLabel: route.layoutLabel,
		childId: route.childId,
		childLabel: route.childLabel,
		layoutMounts: 1,
		childMounts: 1,
		lastTransition: "initial",
	};
}

function findNestedRoute(path: string): NestedRouteDefinition | undefined {
	return NESTED_ROUTES.find((candidate) => candidate.path === path);
}

export function navigateNested(state: NestedState, path: string): NestedState {
	const route = findNestedRoute(path);
	if (!route) return state;

	const sameLayout = route.layoutId === state.layoutId;
	const sameChild = route.childId === state.childId;

	if (sameLayout && sameChild) {
		return { ...state, lastTransition: "same-route" };
	}

	return {
		...state,
		path: route.path,
		layoutId: route.layoutId,
		layoutLabel: route.layoutLabel,
		childId: route.childId,
		childLabel: route.childLabel,
		layoutMounts: state.layoutMounts + (sameLayout ? 0 : 1),
		childMounts: state.childMounts + 1,
		lastTransition: sameLayout ? "layout-reused" : "layout-remounted",
	};
}

// Route guards
export interface GuardOptions {
	authenticated: boolean;
	guardLogin: boolean;
}

export type GuardDecision =
	| {
			action: "render";
			url: string;
			reason: "public" | "authenticated";
	  }
	| {
			action: "redirect";
			to: string;
			reason: "unauthenticated" | "login-guarded";
	  };

const PROTECTED_PATHS = ["/account", "/orders"];

function pathnameOf(url: string): string {
	return url.split("?")[0].split("#")[0];
}

export function isProtectedPath(url: string): boolean {
	const pathname = pathnameOf(url);
	return PROTECTED_PATHS.some(
		(path) => pathname === path || pathname.startsWith(`${path}/`),
	);
}

export function decideGuard(url: string, options: GuardOptions): GuardDecision {
	const pathname = pathnameOf(url);

	if (pathname === "/login") {
		if (options.guardLogin && !options.authenticated) {
			return { action: "redirect", to: "/login", reason: "login-guarded" };
		}
		return { action: "render", url, reason: "public" };
	}

	if (isProtectedPath(url) && !options.authenticated) {
		return {
			action: "redirect",
			to: `/login?next=${encodeURIComponent(url)}`,
			reason: "unauthenticated",
		};
	}

	return {
		action: "render",
		url,
		reason: isProtectedPath(url) ? "authenticated" : "public",
	};
}

export interface GuardRun {
	target: string;
	chain: string[];
	rendered: string | null;
	loop: boolean;
}

const MAX_GUARD_HOPS = 8;

export function runGuards(target: string, options: GuardOptions): GuardRun {
	const chain = [target];
	let current = target;

	for (let hop = 0; hop < MAX_GUARD_HOPS; hop++) {
		const decision = decideGuard(current, options);
		if (decision.action === "render") {
			return { target, chain, rendered: current, loop: false };
		}

		if (chain.includes(decision.to)) {
			chain.push(decision.to);
			return { target, chain, rendered: null, loop: true };
		}

		chain.push(decision.to);
		current = decision.to;
	}

	return { target, chain, rendered: null, loop: true };
}

export function getNextParam(url: string): string | null {
	const query = url.split("?")[1];
	if (!query) return null;
	return new URLSearchParams(query.split("#")[0]).get("next");
}

// Scroll restoration
export const MAX_SCROLL = 600;

export type ScrollPolicy = "restore" | "always-top";
export type ScrollDecision =
	| "initial"
	| "new-page"
	| "restored"
	| "reset-to-top";

export interface ScrollEntry {
	url: string;
	scrollY: number;
}

export interface ScrollState {
	entries: ScrollEntry[];
	index: number;
	policy: ScrollPolicy;
	position: number;
	lastDecision: ScrollDecision;
}

export function createScrollState(url = "/"): ScrollState {
	return {
		entries: [{ url, scrollY: 0 }],
		index: 0,
		policy: "restore",
		position: 0,
		lastDecision: "initial",
	};
}

function clampScroll(value: number): number {
	return Math.max(0, Math.min(MAX_SCROLL, Math.round(value)));
}

export function setScrollPolicy(
	state: ScrollState,
	policy: ScrollPolicy,
): ScrollState {
	return { ...state, policy };
}

export function scrollPage(state: ScrollState, position: number): ScrollState {
	const nextPosition = clampScroll(position);
	const entries = state.entries.map((entry, index) =>
		index === state.index ? { ...entry, scrollY: nextPosition } : entry,
	);
	return { ...state, entries, position: nextPosition };
}

export function followLink(state: ScrollState, url: string): ScrollState {
	const kept = state.entries.slice(0, state.index + 1);
	return {
		...state,
		entries: [...kept, { url, scrollY: 0 }],
		index: kept.length,
		position: 0,
		lastDecision: "new-page",
	};
}

function returnToEntry(state: ScrollState, index: number): ScrollState {
	const entries = state.entries.map((entry, entryIndex) =>
		entryIndex === state.index ? { ...entry, scrollY: state.position } : entry,
	);
	const saved = entries[index].scrollY;
	const restore = state.policy === "restore";
	return {
		...state,
		entries,
		index,
		position: restore ? saved : 0,
		lastDecision: restore ? "restored" : "reset-to-top",
	};
}

export function goBack(state: ScrollState): ScrollState {
	if (state.index === 0) return state;
	return returnToEntry(state, state.index - 1);
}

export function goForward(state: ScrollState): ScrollState {
	if (state.index === state.entries.length - 1) return state;
	return returnToEntry(state, state.index + 1);
}
