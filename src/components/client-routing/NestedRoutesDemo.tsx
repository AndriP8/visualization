import { type ReactNode, useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import {
	createNestedState,
	type NestedState,
	type NestedTransition,
	navigateNested,
} from "./routerModel";
import { BrowserBar, ChoiceButton, Stat, Takeaway } from "./routerUi";

const NAV_ITEMS = [
	{ path: "/settings/profile", label: "Open Profile" },
	{ path: "/settings/billing", label: "Open Billing" },
	{ path: "/dashboard", label: "Open Dashboard" },
] as const;

function transitionCopy(transition: NestedTransition): string {
	return match(transition)
		.with("initial", () => "Initial render: the layout and child mounted once.")
		.with("same-route", () => "Same route: nothing remounted.")
		.with(
			"layout-reused",
			() => "The layout instance stayed mounted; only the child changed.",
		)
		.with(
			"layout-remounted",
			() => "A different layout mounted, so the layout and child are fresh.",
		)
		.exhaustive();
}

interface LayoutPanelProps {
	label: string;
	mounts: number;
	path: string;
	children: ReactNode;
}

function LayoutPanel({ label, mounts, path, children }: LayoutPanelProps) {
	const [search, setSearch] = useState("");

	return (
		<div className="rounded-xl border border-indigo-500/40 bg-indigo-500/5 p-4">
			<div className="flex flex-wrap items-center gap-2">
				<h4 className="font-semibold text-zinc-50">{label}</h4>
				<span className="rounded-full bg-indigo-500/20 px-2 py-0.5 text-xs text-indigo-200">
					mounted {mounts}×
				</span>
				<span className="ml-auto font-mono text-xs text-zinc-500">{path}</span>
			</div>

			<label className="mt-3 block text-xs text-zinc-400">
				Layout search
				<input
					type="text"
					value={search}
					onChange={(event) => setSearch(event.target.value)}
					placeholder="Type something, then switch the child"
					className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-200 outline-none focus:border-indigo-500"
				/>
			</label>
			<p className="mt-1 text-xs text-zinc-500">
				This input is state inside the layout. It survives a child-only
				navigation.
			</p>

			<div className="mt-4 border-t border-indigo-500/20 pt-4">{children}</div>
		</div>
	);
}

interface ChildPanelProps {
	state: NestedState;
}

function ChildPanel({ state }: ChildPanelProps) {
	const [draft, setDraft] = useState("");

	return (
		<div className="rounded-xl border border-zinc-700 bg-zinc-900 p-4">
			<div className="flex flex-wrap items-center gap-2">
				<h5 className="font-semibold text-zinc-50">{state.childLabel}</h5>
				<span className="rounded-full bg-zinc-700/70 px-2 py-0.5 text-xs text-zinc-300">
					child · mounted {state.childMounts}×
				</span>
			</div>

			<label className="mt-3 block text-xs text-zinc-400">
				Unsaved child draft
				<input
					type="text"
					value={draft}
					onChange={(event) => setDraft(event.target.value)}
					placeholder="Type something, then change the child"
					className="mt-1 w-full rounded-md border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-200 outline-none focus:border-sky-500"
				/>
			</label>
			<p className="mt-1 text-xs text-zinc-500">
				The child owns this draft. A different child remounts this panel, so the
				draft resets.
			</p>
		</div>
	);
}

export function NestedRoutesDemo() {
	const [state, setState] = useState<NestedState>(() => createNestedState());

	const go = (path: string) => {
		setState((current) => navigateNested(current, path));
	};

	return (
		<DemoSection
			title="Demo 4: Nested layouts"
			description="The settings layout wraps both the profile and billing children. Change the child and the layout stays mounted; leave the settings section and both mount again."
		>
			<div className="space-y-6">
				<BrowserBar
					url={state.path}
					label="Nested demo current URL"
					status={`${state.layoutLabel} → ${state.childLabel}`}
				/>

				<div className="flex flex-wrap gap-2">
					{NAV_ITEMS.map((item) => (
						<ChoiceButton
							key={item.path}
							active={state.path === item.path}
							onClick={() => go(item.path)}
						>
							{item.label}
						</ChoiceButton>
					))}
				</div>

				<div className="grid gap-3 sm:grid-cols-3">
					<Stat
						label="Layout instance"
						value={state.layoutLabel}
						detail={`Mounted ${state.layoutMounts} time(s) this session.`}
					/>
					<Stat
						label="Child instance"
						value={state.childLabel}
						detail={`Mounted ${state.childMounts} time(s) this session.`}
					/>
					<Stat
						label="Last transition"
						value={match(state.lastTransition)
							.with("layout-reused", () => "Layout reused")
							.with("layout-remounted", () => "Layout remounted")
							.with("same-route", () => "Same route")
							.with("initial", () => "Initial mount")
							.exhaustive()}
						detail={transitionCopy(state.lastTransition)}
					/>
				</div>

				<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
					<h4 className="text-sm font-semibold text-zinc-300">Route tree</h4>
					<ul className="mt-3 space-y-1 font-mono text-xs">
						<li className="text-zinc-400">Root</li>
						<li
							className={
								state.layoutId === "settings"
									? "pl-4 text-indigo-300"
									: "pl-4 text-zinc-500"
							}
						>
							├─ Settings layout
						</li>
						<li
							className={
								state.childId === "profile"
									? "pl-8 text-sky-300"
									: "pl-8 text-zinc-500"
							}
						>
							│ ├─ Profile {state.childId === "profile" && "← current"}
						</li>
						<li
							className={
								state.childId === "billing"
									? "pl-8 text-sky-300"
									: "pl-8 text-zinc-500"
							}
						>
							│ └─ Billing {state.childId === "billing" && "← current"}
						</li>
						<li
							className={
								state.layoutId === "dashboard"
									? "pl-4 text-indigo-300"
									: "pl-4 text-zinc-500"
							}
						>
							└─ Dashboard layout
						</li>
						<li
							className={
								state.childId === "overview"
									? "pl-8 text-sky-300"
									: "pl-8 text-zinc-500"
							}
						>
							&nbsp;&nbsp;&nbsp;└─ Overview{" "}
							{state.childId === "overview" && "← current"}
						</li>
					</ul>
					<p className="mt-3 text-xs text-zinc-500">
						Nested routes are about preserving a layout, not about URL nesting
						alone. What matters is which component stays mounted.
					</p>
				</div>

				<LayoutPanel
					key={`${state.layoutId}-${state.layoutMounts}`}
					label={state.layoutLabel}
					mounts={state.layoutMounts}
					path={state.path}
				>
					<ChildPanel
						key={`${state.childId}-${state.childMounts}`}
						state={state}
					/>
				</LayoutPanel>

				<Takeaway>
					The layout input survives Profile → Billing because the layout
					instance is reused. The child draft resets because the child remounts.
					Leaving Settings discards both.
				</Takeaway>
			</div>
		</DemoSection>
	);
}
