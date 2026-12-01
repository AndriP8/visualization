import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import { ROUTE_TABLE, resolveRoute } from "./routerModel";
import { BrowserBar, ChoiceButton, Stat, Takeaway } from "./routerUi";

const PATHS = [
	{ path: "/users/new", label: "Static /users/new" },
	{ path: "/users/42", label: "Dynamic /users/42" },
	{ path: "/users/42/edit", label: "Nested dynamic /users/42/edit" },
	{ path: "/users/42/settings", label: "Wildcard /users/42/settings" },
	{ path: "/docs/intro", label: "Ambiguous /docs/intro" },
	{ path: "/pricing", label: "No match /pricing" },
] as const;

function paramLabel(key: string): string {
	return key === "*" ? "wildcard rest" : key;
}

export function RouteMatchingDemo() {
	const [pathname, setPathname] = useState("/users/new");
	const resolution = resolveRoute(pathname);
	const chosen = resolution.chosen;

	return (
		<DemoSection
			title="Demo 3: Route matching and precedence"
			description="The router compares the URL against every route pattern, extracts parameters, and picks the most specific match. Equal scores prefer more static segments; identical shapes fall back to registration order, which is how ambiguous routes become bugs. This demo uses a simplified specificity score."
		>
			<div className="space-y-6">
				<BrowserBar
					url={pathname}
					label="Route demo current URL"
					status={
						chosen
							? `${resolution.ranked.length} matching patterns`
							: "no match"
					}
				/>

				<fieldset className="m-0 min-w-0 border-0 p-0 space-y-2">
					<legend className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
						Try a URL
					</legend>
					<div className="flex flex-wrap gap-2">
						{PATHS.map((item) => (
							<ChoiceButton
								key={item.path}
								active={pathname === item.path}
								onClick={() => setPathname(item.path)}
							>
								{item.label}
							</ChoiceButton>
						))}
					</div>
				</fieldset>

				<div className="grid gap-3 sm:grid-cols-3">
					<Stat
						label="Chosen route"
						value={chosen ? chosen.route.label : "Not found"}
						detail={chosen ? chosen.route.pattern : "Render the 404 route."}
					/>
					<Stat
						label="Parameters"
						value={
							chosen && Object.keys(chosen.params).length > 0
								? Object.entries(chosen.params)
										.map(([key, value]) => `${paramLabel(key)}=${value}`)
										.join(", ")
								: "none"
						}
						detail="Values are extracted from the URL path."
					/>
					<Stat
						label="Specificity"
						value={chosen ? `${chosen.staticCount} static` : "—"}
						detail={
							chosen
								? `${chosen.dynamicCount} params, ${chosen.wildcardCount} wildcards`
								: "No pattern fits this path."
						}
					/>
				</div>

				<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h4 className="text-sm font-semibold text-zinc-300">
							Routes checked
						</h4>
						<span className="text-xs text-zinc-500">
							Registration order is the final tie-breaker
						</span>
					</div>

					<ul className="mt-3 space-y-2">
						{ROUTE_TABLE.map((route) => {
							const rankIndex = resolution.ranked.findIndex(
								(match) => match.route.id === route.id,
							);
							const match =
								rankIndex >= 0 ? resolution.ranked[rankIndex] : null;
							const isChosen = chosen?.route.id === route.id;
							const isAmbiguous = resolution.ambiguousWith.some(
								(candidate) => candidate.route.id === route.id,
							);

							return (
								<li
									key={route.id}
									className={`rounded-lg border px-3 py-2 ${
										isChosen
											? "border-indigo-500/50 bg-indigo-500/10"
											: match
												? "border-zinc-700 bg-zinc-900"
												: "border-zinc-800 bg-zinc-950/40"
									}`}
								>
									<div className="flex flex-wrap items-center gap-2">
										<span className="font-mono text-sm text-zinc-200">
											{route.pattern}
										</span>
										{isChosen && (
											<span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-xs text-indigo-200">
												chosen
											</span>
										)}
										{isAmbiguous && (
											<span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-xs text-amber-200">
												equal specificity
											</span>
										)}
										<span className="ml-auto text-xs text-zinc-500">
											{match
												? `match #${rankIndex + 1} · score ${match.score}`
												: "no match"}
										</span>
									</div>
									<p className="mt-1 text-xs text-zinc-500">{route.label}</p>
									{match && Object.keys(match.params).length > 0 && (
										<p className="mt-1 font-mono text-xs text-emerald-300">
											{Object.entries(match.params)
												.map(([key, value]) => `${paramLabel(key)}=${value}`)
												.join(" · ")}
										</p>
									)}
								</li>
							);
						})}
					</ul>
				</div>

				{resolution.ambiguousWith.length > 0 && (
					<div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-100">
						<p className="font-semibold">Ambiguous match</p>
						<p className="mt-1 text-amber-200/90">
							{resolution.ambiguousWith
								.map((match) => match.route.pattern)
								.join(" and ")}{" "}
							fit this URL with the same specificity. The first registered
							pattern wins, so reordering the route table can silently change
							which page renders.
						</p>
					</div>
				)}

				<div className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-4 text-sm text-zinc-300">
					<h4 className="text-sm font-semibold text-zinc-300">Match order</h4>
					<ol className="mt-2 list-decimal space-y-1 pl-5 text-xs text-zinc-400">
						<li>A static segment scores 3.</li>
						<li>A dynamic parameter scores 2.</li>
						<li>A wildcard scores 1.</li>
						<li>Equal scores prefer more static segments.</li>
						<li>Identical shapes fall back to registration order.</li>
					</ol>
				</div>

				<ShikiCode
					language="javascript"
					code={`const routes = [
  "/users/new",     // static: exact
  "/users/:id",     // dynamic: id is a route parameter
  "/users/:id/edit",
  "/users/*",       // wildcard: catches everything else
];

// /users/42      -> /users/:id       { id: "42" }
// /users/42/edit -> /users/:id/edit  { id: "42" }
// /users/42/x    -> /users/*         { "*": "42/x" }`}
					showLineNumbers={false}
					className="text-xs"
				/>

				<Takeaway>
					Route matching is a precedence problem. Specific patterns beat general
					ones, parameters are extracted from the path, and two equally-specific
					patterns are a design bug, not a routing strategy.
				</Takeaway>
			</div>
		</DemoSection>
	);
}
