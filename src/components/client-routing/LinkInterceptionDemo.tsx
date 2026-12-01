import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { DEMO_ORIGIN, decideLinkClick, type LinkClick } from "./routerModel";
import { BrowserBar, ChoiceButton, Stat, Takeaway } from "./routerUi";

const DESTINATIONS = [
	{
		id: "internal",
		label: "Internal /docs",
		href: "/docs",
		external: false,
		download: false,
	},
	{
		id: "external",
		label: "External other.example",
		href: "https://other.example/guide",
		external: true,
		download: false,
	},
	{
		id: "download",
		label: "Download /report.pdf",
		href: "/report.pdf",
		external: false,
		download: true,
	},
] as const;

const MODIFIERS = [
	{ id: "none", label: "None" },
	{ id: "meta", label: "⌘ Meta" },
	{ id: "ctrl", label: "Ctrl" },
	{ id: "shift", label: "Shift" },
	{ id: "alt", label: "Alt" },
] as const;

const TARGETS = [
	{ id: "_self", label: "This tab" },
	{ id: "_blank", label: "New tab" },
] as const;

type DestinationId = (typeof DESTINATIONS)[number]["id"];
type ModifierId = (typeof MODIFIERS)[number]["id"];
type TargetId = (typeof TARGETS)[number]["id"];
type Mode = "plain" | "client";

type OutcomeKind =
	| "router"
	| "new-tab"
	| "download"
	| "document"
	| "context-menu";

interface Outcome {
	kind: OutcomeKind;
	title: string;
	detail: string;
}

const OUTCOME_STYLES: Record<OutcomeKind, string> = {
	router: "border-emerald-500/30 bg-emerald-500/10 text-emerald-100",
	"new-tab": "border-sky-500/30 bg-sky-500/10 text-sky-100",
	download: "border-amber-500/30 bg-amber-500/10 text-amber-100",
	document: "border-rose-500/30 bg-rose-500/10 text-rose-100",
	"context-menu": "border-zinc-500/30 bg-zinc-500/10 text-zinc-100",
};

const OUTCOME_ICONS: Record<OutcomeKind, string> = {
	router: "⚡",
	"new-tab": "🗂️",
	download: "⬇️",
	document: "🔄",
	"context-menu": "🖱️",
};

export function LinkInterceptionDemo() {
	const [mode, setMode] = useState<Mode>("client");
	const [destinationId, setDestinationId] = useState<DestinationId>("internal");
	const [modifier, setModifier] = useState<ModifierId>("none");
	const [target, setTarget] = useState<TargetId>("_self");
	const [prefetch, setPrefetch] = useState(true);
	const [prefetched, setPrefetched] = useState(false);
	const [currentUrl, setCurrentUrl] = useState("/dashboard");
	const [clicks, setClicks] = useState(0);
	const [documentLoads, setDocumentLoads] = useState(0);
	const [routerNavigations, setRouterNavigations] = useState(0);
	const [outcome, setOutcome] = useState<Outcome | null>(null);

	const destination =
		DESTINATIONS.find((item) => item.id === destinationId) ?? DESTINATIONS[0];
	const absoluteHref = destination.external
		? destination.href
		: `${DEMO_ORIGIN}${destination.href}`;

	const chooseMode = (next: Mode) => {
		setMode(next);
		setPrefetched(false);
		setOutcome(null);
	};

	const chooseDestination = (next: DestinationId) => {
		setDestinationId(next);
		setPrefetched(false);
		setOutcome(null);
	};

	const chooseModifier = (next: ModifierId) => {
		setModifier(next);
		setOutcome(null);
	};

	const chooseTarget = (next: TargetId) => {
		setTarget(next);
		setOutcome(null);
	};

	const prefetchRoute = () => {
		if (
			mode === "client" &&
			prefetch &&
			destination.id === "internal" &&
			!destination.download
		) {
			setPrefetched(true);
		}
	};

	const recordDocumentLoad = () => {
		setDocumentLoads((count) => count + 1);
		setCurrentUrl(destination.href);
	};

	const handleClick = (event: React.MouseEvent<HTMLAnchorElement>): void => {
		event.preventDefault();
		setClicks((count) => count + 1);

		const metaKey = modifier === "meta" || event.metaKey;
		const ctrlKey = modifier === "ctrl" || event.ctrlKey;
		const shiftKey = modifier === "shift" || event.shiftKey;
		const altKey = modifier === "alt" || event.altKey;
		const hasModifier = metaKey || ctrlKey || shiftKey || altKey;

		if (mode === "plain") {
			if (destination.download) {
				setOutcome({
					kind: "download",
					title: "Browser downloads the file",
					detail:
						"A plain anchor with download hands the file to the browser. The current document stays open.",
				});
				return;
			}
			if (target === "_blank" || hasModifier) {
				setOutcome({
					kind: "new-tab",
					title: "Browser handles the click",
					detail:
						"A target or modifier key opens a new tab, a new window, or a download, depending on the modifier. The current document is untouched.",
				});
				return;
			}
			recordDocumentLoad();
			setOutcome({
				kind: "document",
				title: "Browser loads a new document",
				detail:
					"A plain link asks the server for the next page. JavaScript state, scroll position, and in-flight work are discarded.",
			});
			return;
		}

		const click: LinkClick = {
			href: destination.href,
			origin: DEMO_ORIGIN,
			target,
			download: destination.download,
			metaKey,
			ctrlKey,
			shiftKey,
			altKey,
		};
		const decision = decideLinkClick(click);

		if (decision.intercept) {
			setRouterNavigations((count) => count + 1);
			setCurrentUrl(destination.href);
			setOutcome({
				kind: "router",
				title: "Router renders the next route in place",
				detail: `${decision.reason}${
					prefetched ? " The /docs chunk was already prefetched." : ""
				}`,
			});
			return;
		}

		if (decision.code === "download") {
			setOutcome({
				kind: "download",
				title: "Browser downloads the file",
				detail: `${decision.reason} The current document stays open.`,
			});
			return;
		}

		if (
			decision.code === "new-tab-target" ||
			decision.code === "modifier-key"
		) {
			setOutcome({
				kind: modifier === "alt" ? "download" : "new-tab",
				title: "Browser handles the click",
				detail: `${decision.reason} The current document is untouched.`,
			});
			return;
		}

		recordDocumentLoad();
		setOutcome({
			kind: "document",
			title: "Browser leaves the app",
			detail: `${decision.reason} This becomes a full document load.`,
		});
	};

	const handleAuxClick = (event: React.MouseEvent<HTMLAnchorElement>): void => {
		const button =
			event.button === 1 ? "middle" : event.button === 2 ? "right" : null;
		if (!button) return;
		if (button === "middle") event.preventDefault();
		setClicks((count) => count + 1);

		const decision = decideLinkClick({
			href: destination.href,
			origin: DEMO_ORIGIN,
			button,
			target,
			download: destination.download,
		});

		setOutcome(
			button === "middle"
				? {
						kind: "new-tab",
						title: "Browser opens a new tab",
						detail: `${decision.reason} The router must not intercept it.`,
					}
				: {
						kind: "context-menu",
						title: "Browser opens the context menu",
						detail: `${decision.reason} The router must not intercept it.`,
					},
		);
	};

	return (
		<DemoSection
			title="Demo 2: When to intercept a link"
			description="A client link is still an anchor. The router takes over only the clicks it can safely render itself; every other click belongs to the browser."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap items-end gap-6">
					<fieldset className="m-0 min-w-0 border-0 p-0 space-y-2">
						<legend className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
							Link type
						</legend>
						<div className="flex flex-wrap gap-2">
							<ChoiceButton
								active={mode === "plain"}
								onClick={() => chooseMode("plain")}
							>
								Plain &lt;a&gt;
							</ChoiceButton>
							<ChoiceButton
								active={mode === "client"}
								onClick={() => chooseMode("client")}
							>
								Client &lt;Link&gt;
							</ChoiceButton>
						</div>
					</fieldset>

					<fieldset className="m-0 min-w-0 border-0 p-0 space-y-2">
						<legend className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
							Destination
						</legend>
						<div className="flex flex-wrap gap-2">
							{DESTINATIONS.map((item) => (
								<ChoiceButton
									key={item.id}
									active={destinationId === item.id}
									onClick={() => chooseDestination(item.id)}
								>
									{item.label}
								</ChoiceButton>
							))}
						</div>
					</fieldset>
				</div>

				<div className="grid gap-6 lg:grid-cols-2">
					<fieldset className="m-0 min-w-0 border-0 p-0 space-y-2">
						<legend className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
							Modifier held
						</legend>
						<div className="flex flex-wrap gap-2">
							{MODIFIERS.map((item) => (
								<ChoiceButton
									key={item.id}
									active={modifier === item.id}
									onClick={() => chooseModifier(item.id)}
								>
									{item.label}
								</ChoiceButton>
							))}
						</div>
					</fieldset>

					<fieldset className="m-0 min-w-0 border-0 p-0 space-y-2">
						<legend className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
							Opens in
						</legend>
						<div className="flex flex-wrap gap-2">
							{TARGETS.map((item) => (
								<ChoiceButton
									key={item.id}
									active={target === item.id}
									onClick={() => chooseTarget(item.id)}
								>
									{item.label}
								</ChoiceButton>
							))}
						</div>
					</fieldset>
				</div>

				<BrowserBar
					url={currentUrl}
					label="Link demo current URL"
					status={mode === "client" ? "client router" : "plain document"}
				/>

				<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div className="min-w-0">
							<p className="text-xs text-zinc-500">Simulated link</p>
							<p className="mt-1 break-all font-mono text-sm text-zinc-300">
								{absoluteHref}
							</p>
						</div>
						<label className="flex items-center gap-2 text-xs text-zinc-400">
							<input
								type="checkbox"
								checked={prefetch}
								onChange={(event) => {
									setPrefetch(event.target.checked);
									if (!event.target.checked) setPrefetched(false);
								}}
								className="h-4 w-4 accent-indigo-500"
							/>
							Prefetch on hover
						</label>
					</div>

					<div className="mt-4 flex flex-wrap items-center gap-3">
						<a
							href={absoluteHref}
							target={target}
							rel={target === "_blank" ? "noreferrer" : undefined}
							download={destination.download ? "" : undefined}
							onClick={handleClick}
							onAuxClick={handleAuxClick}
							onMouseEnter={prefetchRoute}
							onFocus={prefetchRoute}
							className="inline-flex items-center gap-2 rounded-lg border border-indigo-500/40 bg-indigo-500/10 px-4 py-2 text-sm font-semibold text-indigo-200 underline decoration-indigo-400/40 underline-offset-4 hover:bg-indigo-500/20"
						>
							{destination.label}
						</a>
						<span className="text-xs text-zinc-500">
							Click it, or focus it with the keyboard to prefetch.
						</span>
					</div>

					<p className="mt-3 text-xs text-zinc-500" aria-live="polite">
						{prefetched
							? "Prefetched: the /docs route chunk is already in memory."
							: mode === "client" && prefetch && destination.id === "internal"
								? "Hover or focus the link to prefetch its route chunk."
								: "Prefetching only helps for a route this app can render."}
					</p>
				</div>

				<div className="grid gap-3 sm:grid-cols-3">
					<Stat label="Clicks" value={String(clicks)} />
					<Stat
						label="Router navigations"
						value={String(routerNavigations)}
						detail="Rendered without a new document."
					/>
					<Stat
						label="Document loads"
						value={String(documentLoads)}
						detail="The app state was rebuilt from scratch."
					/>
				</div>

				<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
					<h4 className="text-sm font-semibold text-zinc-300">
						Clicks the router must leave alone
					</h4>
					<ul className="mt-3 grid gap-2 text-xs text-zinc-400 sm:grid-cols-2">
						<li>• Modifier key held (Meta, Ctrl, Shift, Alt)</li>
						<li>• External origin</li>
						<li>• A link with download</li>
						<li>• A target other than _self</li>
					</ul>
					<p className="mt-3 text-xs text-zinc-500">
						Middle clicks also open a new tab. A right click opens the context
						menu. Neither should become a client navigation.
					</p>
				</div>

				{outcome && (
					<div
						className={`rounded-xl border p-4 ${OUTCOME_STYLES[outcome.kind]}`}
						aria-live="polite"
					>
						<p className="font-semibold">
							{OUTCOME_ICONS[outcome.kind]} {outcome.title}
						</p>
						<p className="mt-1 text-sm opacity-90">{outcome.detail}</p>
					</div>
				)}

				{!outcome && (
					<p className="text-xs text-zinc-500">
						No click yet. Pick a destination, modifier, and target, then click
						the simulated link. The result card explains who handled it.
					</p>
				)}

				<Takeaway>
					The router owns only plain left clicks on same-origin, non-download
					links that stay in this tab. Modifier keys, other origins, downloads,
					and other targets belong to the browser.
				</Takeaway>
			</div>
		</DemoSection>
	);
}
