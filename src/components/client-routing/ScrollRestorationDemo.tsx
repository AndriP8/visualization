import { useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import {
	createScrollState,
	followLink,
	goBack,
	goForward,
	MAX_SCROLL,
	type ScrollDecision,
	type ScrollState,
	scrollPage,
	setScrollPolicy,
} from "./routerModel";
import {
	BrowserBar,
	ChoiceButton,
	DemoButton,
	Stat,
	Takeaway,
} from "./routerUi";

const PAGE_TITLES: Record<string, string> = {
	"/": "Home",
	"/guide": "The Guide",
	"/reference": "API Reference",
};

function decisionCopy(decision: ScrollDecision): string {
	return match(decision)
		.with("initial", () => "Initial load. Nothing to restore yet.")
		.with(
			"new-page",
			() => "A link created a new entry, so the page starts at 0.",
		)
		.with(
			"restored",
			() => "A return navigation restored the saved scroll position.",
		)
		.with(
			"reset-to-top",
			() =>
				"The always-top policy discarded the saved position on a return navigation.",
		)
		.exhaustive();
}

function PageContent({ title }: { title: string }) {
	return (
		<div className="space-y-5 p-5">
			<div>
				<p className="text-xs font-semibold uppercase tracking-wider text-indigo-300">
					Docs
				</p>
				<h4 className="mt-1 text-xl font-bold text-zinc-50">{title}</h4>
				<p className="mt-1 text-sm text-zinc-400">
					This fake article is tall enough to scroll. Move the slider to set the
					user's position.
				</p>
			</div>
			{[
				"Setup",
				"Configuration",
				"Routing",
				"Data loading",
				"Errors",
				"Deployment",
				"Performance",
				"Reference",
			].map((section, index) => (
				<div key={section} className="space-y-1">
					<h5 className="text-sm font-semibold text-zinc-200">
						{index + 1}. {section}
					</h5>
					<p className="text-xs leading-relaxed text-zinc-500">
						The reader stopped here because this section answered their
						question. Sending them back to the top throws away that context and
						forces them to find the same paragraph again.
					</p>
				</div>
			))}
		</div>
	);
}

export function ScrollRestorationDemo() {
	const [state, setState] = useState<ScrollState>(() => createScrollState("/"));
	const current = state.entries[state.index];
	const title = PAGE_TITLES[current?.url ?? "/"] ?? current?.url;
	const savedPosition = current?.scrollY ?? 0;
	const atStart = state.index === 0;
	const atEnd = state.index === state.entries.length - 1;

	const update = (next: ScrollState) => setState(next);

	return (
		<DemoSection
			title="Demo 6: Scroll restoration"
			description="A new page should start at the top. Back should return to where the reader was. The same navigation type decides both, which is why an always-scroll-to-top rule breaks only the return case."
		>
			<div className="space-y-6">
				<BrowserBar
					url={current?.url ?? "/"}
					label="Scroll demo current URL"
					status={`${state.position} px`}
				/>

				<div className="flex flex-wrap gap-2">
					<DemoButton
						tone="indigo"
						onClick={() => update(followLink(state, "/guide"))}
					>
						Read the guide
					</DemoButton>
					<DemoButton
						tone="indigo"
						onClick={() => update(followLink(state, "/reference"))}
					>
						Open reference
					</DemoButton>
					<DemoButton
						tone="sky"
						disabled={atStart}
						onClick={() => update(goBack(state))}
					>
						Back
					</DemoButton>
					<DemoButton
						tone="sky"
						disabled={atEnd}
						onClick={() => update(goForward(state))}
					>
						Forward
					</DemoButton>
					<DemoButton onClick={() => update(createScrollState("/"))}>
						Reset demo
					</DemoButton>
				</div>

				<fieldset className="m-0 min-w-0 border-0 p-0 space-y-2">
					<legend className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
						Scroll policy
					</legend>
					<div className="flex flex-wrap gap-2">
						<ChoiceButton
							active={state.policy === "restore"}
							onClick={() => update(setScrollPolicy(state, "restore"))}
						>
							Restore saved position
						</ChoiceButton>
						<ChoiceButton
							active={state.policy === "always-top"}
							onClick={() => update(setScrollPolicy(state, "always-top"))}
						>
							Always scroll to top (bug)
						</ChoiceButton>
					</div>
				</fieldset>

				<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h4 className="text-sm font-semibold text-zinc-300">
							Scroll the page
						</h4>
						<span className="font-mono text-xs text-zinc-500">
							{state.position} / {MAX_SCROLL} px
						</span>
					</div>
					<input
						type="range"
						min={0}
						max={MAX_SCROLL}
						step={10}
						value={state.position}
						aria-label="Page scroll position"
						onChange={(event) =>
							update(scrollPage(state, Number(event.target.value)))
						}
						className="mt-3 w-full accent-indigo-500"
					/>

					<div className="relative mt-3 h-52 overflow-hidden rounded-lg border border-zinc-700 bg-zinc-950">
						<div
							className="transition-transform duration-200"
							style={{
								transform: `translateY(-${state.position * 0.5}px)`,
							}}
						>
							<PageContent title={title} />
						</div>
						<div className="absolute bottom-3 right-2 top-3 w-1 rounded-full bg-zinc-700">
							<div
								className="absolute -left-1 h-3 w-3 rounded-full bg-indigo-400"
								style={{
									top: `${(state.position / MAX_SCROLL) * 90}%`,
								}}
							/>
						</div>
					</div>
				</div>

				<div className="grid gap-3 sm:grid-cols-3">
					<Stat
						label="Current scroll"
						value={`${state.position} px`}
						detail={decisionCopy(state.lastDecision)}
					/>
					<Stat
						label="Saved for this entry"
						value={`${savedPosition} px`}
						detail="Each history entry keeps its own position."
					/>
					<Stat
						label="Policy"
						value={
							state.policy === "restore" ? "Restore on Back" : "Always top"
						}
						detail={
							state.policy === "restore"
								? "New pages start at 0; returns restore saved px."
								: "New pages and returns both go to 0."
						}
					/>
				</div>

				<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h4 className="text-sm font-semibold text-zinc-300">
							History entries
						</h4>
						<span className="text-xs text-zinc-500">
							Scroll positions are saved per entry
						</span>
					</div>
					<ol className="mt-3 flex flex-wrap gap-2">
						{state.entries.map((entry, index) => (
							<li
								key={`${entry.url}-${index}`}
								className={`rounded-lg border px-3 py-2 ${
									index === state.index
										? "border-indigo-500/50 bg-indigo-500/10 text-indigo-200"
										: "border-zinc-700 bg-zinc-900 text-zinc-400"
								}`}
							>
								<p className="font-mono text-sm">{entry.url}</p>
								<p className="text-xs opacity-70">{entry.scrollY} px saved</p>
							</li>
						))}
					</ol>
				</div>

				{match(state.lastDecision)
					.with("initial", () => (
						<div className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-4 text-sm text-zinc-400">
							Scroll to 400 px, open the guide, then press Back. Compare
							restore-on-Back with always-scroll-to-top.
						</div>
					))
					.with("new-page", () => (
						<div className="rounded-lg border border-indigo-500/20 bg-indigo-500/5 p-4 text-sm text-zinc-300">
							<span className="font-semibold text-indigo-300">
								New navigation:{" "}
							</span>
							{title ?? "This page"} is a new history entry, so starting at 0 is
							correct.
						</div>
					))
					.with("restored", () => (
						<div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-200">
							<span className="font-semibold">Restored: </span>
							Back returned to an existing entry, so {state.position} px came
							back with it.
						</div>
					))
					.with("reset-to-top", () => (
						<div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
							<span className="font-semibold">Bug: </span>
							This entry saved {savedPosition} px, but the always-top policy
							sent the user to 0. They must find their place again.
						</div>
					))
					.exhaustive()}

				<Takeaway
					tone={state.lastDecision === "reset-to-top" ? "rose" : "indigo"}
				>
					Scroll restoration depends on the navigation type. A new page starts
					at the top. A return to an existing entry should restore its saved
					position. An unconditional scroll-to-top rule gets the first case
					right and the second case wrong.
				</Takeaway>
			</div>
		</DemoSection>
	);
}
