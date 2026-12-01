import { useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import {
	createHistory,
	currentUrl,
	type HistoryAction,
	type HistoryEvent,
	type RouterHistory,
	stepHistory,
} from "./routerModel";
import { BrowserBar, DemoButton, Stat, Takeaway } from "./routerUi";

function eventLabel(event: HistoryEvent): string {
	return match(event)
		.with("initial", () => "Initial document load")
		.with("pushState", () => "pushState added an entry")
		.with("replaceState", () => "replaceState overwrote the current entry")
		.with("popstate", () => "popstate moved through existing entries")
		.exhaustive();
}

export function HistoryStackDemo() {
	const [history, setHistory] = useState<RouterHistory>(() => createHistory());

	const apply = (action: HistoryAction) => {
		setHistory((state) => stepHistory(state, action));
	};

	const url = currentUrl(history);
	const atStart = history.index === 0;
	const atEnd = history.index === history.entries.length - 1;

	return (
		<DemoSection
			title="Demo 1: The history stack"
			description="pushState adds an entry without a reload, replaceState overwrites the current one, and popstate fires when Back or Forward moves the pointer. Watch the URL change and the entry count grow while the document stays put."
		>
			<div className="space-y-6">
				<BrowserBar
					url={url}
					label="History current URL"
					status={`${history.entries.length} entries`}
				/>

				<div className="flex flex-wrap gap-2">
					<DemoButton
						tone="indigo"
						onClick={() => apply({ type: "push", url: "/docs" })}
					>
						Open /docs
					</DemoButton>
					<DemoButton
						tone="indigo"
						onClick={() => apply({ type: "push", url: "/pricing" })}
					>
						Open /pricing
					</DemoButton>
					<DemoButton
						onClick={() => apply({ type: "replace", url: "/docs/settings" })}
					>
						Replace with /docs/settings
					</DemoButton>
					<DemoButton
						tone="sky"
						disabled={atStart}
						onClick={() => apply({ type: "back" })}
					>
						Back
					</DemoButton>
					<DemoButton
						tone="sky"
						disabled={atEnd}
						onClick={() => apply({ type: "forward" })}
					>
						Forward
					</DemoButton>
					<DemoButton onClick={() => apply({ type: "reset" })}>
						Reset history
					</DemoButton>
				</div>

				<div className="grid gap-3 sm:grid-cols-3">
					<Stat
						label="Current URL"
						value={url}
						detail={eventLabel(history.lastEvent)}
					/>
					<Stat
						label="History entries"
						value={String(history.entries.length)}
						detail="Every push adds one; replace rewrites the current entry."
					/>
					<Stat
						label="Future entries discarded"
						value={String(history.truncated)}
						detail="A push from the middle drops the old forward path."
					/>
				</div>

				<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h4 className="text-sm font-semibold text-zinc-300">
							Session history
						</h4>
						<span className="text-xs text-zinc-500">
							The pointer is the current entry
						</span>
					</div>

					<ol className="mt-3 space-y-2">
						{history.entries.map((entry, index) => {
							const isCurrent = index === history.index;
							const isFuture = index > history.index;
							return (
								<li
									key={entry.id}
									className={`flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 font-mono text-sm ${
										isCurrent
											? "border-indigo-500/50 bg-indigo-500/10 text-indigo-200"
											: isFuture
												? "border-dashed border-zinc-700 bg-zinc-900/40 text-zinc-500"
												: "border-zinc-700 bg-zinc-900 text-zinc-300"
									}`}
								>
									<span className="w-5 text-xs text-zinc-500">{index + 1}</span>
									<span className="min-w-0 break-all">{entry.url}</span>
									<span className="ml-auto text-xs">
										{isCurrent
											? "← current →"
											: isFuture
												? "forward entry"
												: "back entry"}
									</span>
								</li>
							);
						})}
					</ol>

					<p className="mt-3 text-xs text-zinc-500">
						Back and Forward only move the pointer. A new push after going back
						truncates the forward entries, so that path no longer exists.
					</p>
				</div>

				<div className="grid gap-4 lg:grid-cols-2">
					<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4 text-sm text-zinc-300">
						<h4 className="text-sm font-semibold text-zinc-300">
							What each operation changes
						</h4>
						<ul className="mt-3 space-y-2 text-xs text-zinc-400">
							<li>
								<span className="font-mono text-indigo-300">pushState</span>{" "}
								appends an entry and moves the pointer to it.
							</li>
							<li>
								<span className="font-mono text-indigo-300">replaceState</span>{" "}
								changes the current entry but not the stack length.
							</li>
							<li>
								<span className="font-mono text-indigo-300">popstate</span>{" "}
								fires when the user moves through existing entries.
							</li>
						</ul>
					</div>

					<ShikiCode
						language="javascript"
						code={`// Add an entry, no document request
history.pushState({ page: "docs" }, "", "/docs");

// Change the current entry in place
history.replaceState({ page: "settings" }, "", "/docs/settings");

// Back and Forward reuse existing entries
window.addEventListener("popstate", () => {
  render(location.pathname);
});`}
						showLineNumbers={false}
						className="text-xs"
					/>
				</div>

				<Takeaway>
					pushState adds an entry, replaceState replaces the current one, and
					Back/Forward fire popstate against entries that already exist. None of
					these asks the server for a new document.
				</Takeaway>
			</div>
		</DemoSection>
	);
}
