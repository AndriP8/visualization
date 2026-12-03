import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { completeHydration, createReplayState, recordEvent } from "./hydration";

export function EventReplayDemo() {
	const [replayEnabled, setReplayEnabled] = useState(true);
	const [state, setState] = useState(createReplayState);

	function chooseReplay(enabled: boolean) {
		setReplayEnabled(enabled);
		setState(createReplayState());
	}

	function handleClick() {
		setState((current) =>
			recordEvent(current, { event: "click", replayEnabled }),
		);
	}

	return (
		<DemoSection
			title="Demo 2: Event replay"
			description="A pre-hydration click can be lost. React 18+ may hydrate the containing boundary synchronously when a discrete event such as a click fires; if the boundary's code is not ready, React captures the event and replays it after hydration. This demo simulates the blocked case. Toggle replay off to see the click disappear instead."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap gap-2">
					<button
						type="button"
						aria-pressed={replayEnabled}
						onClick={() => chooseReplay(true)}
						className={`rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
							replayEnabled
								? "border-indigo-500/40 bg-indigo-500/15 text-indigo-200"
								: "border-zinc-700 bg-zinc-800 text-zinc-300 hover:border-zinc-600"
						}`}
					>
						Replay on
					</button>
					<button
						type="button"
						aria-pressed={!replayEnabled}
						onClick={() => chooseReplay(false)}
						className={`rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
							!replayEnabled
								? "border-indigo-500/40 bg-indigo-500/15 text-indigo-200"
								: "border-zinc-700 bg-zinc-800 text-zinc-300 hover:border-zinc-600"
						}`}
					>
						Replay off
					</button>
					<button
						type="button"
						onClick={handleClick}
						className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-200 transition-colors hover:border-zinc-600"
					>
						Click counter
					</button>
					<button
						type="button"
						onClick={() => setState((current) => completeHydration(current))}
						disabled={state.hydrated}
						className="rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-4 py-2 text-sm font-semibold text-indigo-200 transition-colors hover:border-indigo-400 disabled:cursor-not-allowed disabled:opacity-50"
					>
						Complete hydration
					</button>
					<button
						type="button"
						onClick={() => setState(createReplayState())}
						className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-200 transition-colors hover:border-zinc-600"
					>
						Reset demo
					</button>
				</div>

				<div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
					{[
						["Count", state.count],
						["Queued", state.queued.length],
						["Lost", state.lost],
						["Replayed", state.replayed],
					].map(([label, value]) => (
						<div
							key={label}
							className="rounded-lg border border-zinc-700 bg-zinc-900 p-3"
						>
							<p className="text-[10px] uppercase tracking-wider text-zinc-500">
								{label}
							</p>
							<p className="font-mono text-lg font-semibold text-zinc-50">
								{value}
							</p>
						</div>
					))}
				</div>

				<div className="rounded-xl border border-zinc-700 bg-zinc-900 p-4">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<p className="text-sm font-semibold text-zinc-50">
							{state.hydrated ? "Hydrated" : "Visible, not interactive"}
						</p>
						<span
							className={`rounded-full border px-2 py-1 text-xs font-medium ${
								state.hydrated
									? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
									: "border-amber-500/30 bg-amber-500/10 text-amber-300"
							}`}
						>
							{state.hydrated ? "Handlers attached" : "No handlers"}
						</span>
					</div>

					<div aria-live="polite" className="mt-3 space-y-2 text-xs">
						{state.queued.length > 0 && (
							<p className="text-indigo-300">
								Queued before hydration:{" "}
								<span className="font-mono">{state.queued.join(", ")}</span>
							</p>
						)}
						{state.replayed > 0 && (
							<p className="text-emerald-300">
								Replayed after hydration: {state.replayed} click
								{state.replayed === 1 ? "" : "s"} applied to state.
							</p>
						)}
						{state.lost > 0 && (
							<p className="text-rose-300">
								Discarded before hydration: {state.lost} click
								{state.lost === 1 ? "" : "s"}. They never reached a handler.
							</p>
						)}
						{!state.hydrated &&
							state.queued.length === 0 &&
							state.replayed === 0 &&
							state.lost === 0 && (
								<p className="text-zinc-500">
									Click the counter, then complete hydration.
								</p>
							)}
						{state.hydrated && state.replayed === 0 && state.lost === 0 && (
							<p className="text-emerald-300">
								Hydration is complete. Clicks now increment immediately.
							</p>
						)}
					</div>
				</div>

				<div className="rounded-lg border border-amber-500/20 bg-amber-500/5 p-3">
					<p className="text-xs font-semibold text-amber-200">
						Replay is a safety net, not a guarantee
					</p>
					<ul className="mt-1 space-y-1 text-xs text-zinc-400">
						<li>
							Only discrete events such as clicks are captured this way.
							Continuous events such as pointer movement and scrolling are not.
						</li>
						<li>
							Do not design a product flow that depends on a user clicking
							before hydration. Treat replay as damage control for an eager
							click.
						</li>
						<li>
							Replay only covers the event. It cannot undo a visible layout
							shift or a missing state update that the page needed before
							hydration.
						</li>
					</ul>
				</div>

				<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3">
					<p className="text-xs font-semibold text-zinc-200">What to notice</p>
					<ul className="mt-1 space-y-1 text-xs text-zinc-400">
						<li>
							With replay on, the click is held and applied after hydration, so
							the counter ends at 1.
						</li>
						<li>
							With replay off, the same click is discarded, so the counter stays
							at 0.
						</li>
						<li>
							Replay buys time for one early interaction. It does not make the
							page interactive earlier.
						</li>
						<li>
							If the boundary's code is already loaded, React hydrates it
							synchronously on the click instead of queueing it.
						</li>
					</ul>
				</div>
			</div>
		</DemoSection>
	);
}
