import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { compareOrigins, URL_PAIRS } from "./origin";

const activeButton =
	"bg-rose-500/20 text-rose-300 border-rose-500/60 hover:bg-rose-500/30";
const idleButton =
	"bg-zinc-800 text-zinc-300 border-zinc-700 hover:border-zinc-600";

export function OriginCheckDemo() {
	const [pairId, setPairId] = useState(URL_PAIRS[0].id);
	const pair = URL_PAIRS.find((item) => item.id === pairId) ?? URL_PAIRS[0];
	const comparison = compareOrigins(pair.left, pair.right);

	return (
		<DemoSection
			title="Demo 1: What counts as the same origin"
			description="An origin is a scheme, host, and port, so pick a URL pair and compare those three parts (the path never matters)."
		>
			<div className="space-y-5">
				<fieldset className="flex flex-wrap gap-2">
					<legend className="sr-only">URL pairs</legend>
					{URL_PAIRS.map((item) => (
						<button
							key={item.id}
							type="button"
							onClick={() => setPairId(item.id)}
							aria-pressed={item.id === pairId}
							className={`rounded border px-3 py-1.5 text-sm font-medium transition-colors ${
								item.id === pairId ? activeButton : idleButton
							}`}
						>
							{item.label}
						</button>
					))}
				</fieldset>

				<div className="grid gap-3 sm:grid-cols-2">
					<div className="min-w-0 rounded-lg border border-zinc-800 bg-zinc-950 p-3">
						<p className="text-xs uppercase tracking-wider text-zinc-500">
							Page URL
						</p>
						<p className="mt-1 break-all font-mono text-sm text-rose-300">
							{pair.left}
						</p>
					</div>
					<div className="min-w-0 rounded-lg border border-zinc-800 bg-zinc-950 p-3">
						<p className="text-xs uppercase tracking-wider text-zinc-500">
							Request URL
						</p>
						<p className="mt-1 break-all font-mono text-sm text-orange-300">
							{pair.right}
						</p>
					</div>
				</div>

				<div className="divide-y divide-zinc-800 rounded-lg border border-zinc-800">
					{comparison.rows.map((row) => (
						<div
							key={row.field}
							className="grid gap-2 p-3 sm:grid-cols-[90px_1fr_1fr_100px] sm:items-center"
						>
							<p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
								{row.field}
							</p>
							<div className="min-w-0">
								<p className="text-[10px] uppercase tracking-wider text-zinc-600 sm:hidden">
									Page
								</p>
								<p className="break-all font-mono text-xs text-zinc-200">
									{row.left}
								</p>
							</div>
							<div className="min-w-0">
								<p className="text-[10px] uppercase tracking-wider text-zinc-600 sm:hidden">
									Request
								</p>
								<p className="break-all font-mono text-xs text-zinc-200">
									{row.right}
								</p>
							</div>
							<p
								className={`text-xs font-medium ${
									row.matches ? "text-emerald-300" : "text-amber-300"
								}`}
							>
								{row.matches ? "✓ match" : "✕ differs"}
							</p>
						</div>
					))}
				</div>

				<div
					className={`rounded-lg border p-4 ${
						comparison.sameOrigin
							? "border-emerald-500/40 bg-emerald-500/10"
							: "border-amber-500/40 bg-amber-500/10"
					}`}
				>
					<p
						className={`text-sm font-semibold ${
							comparison.sameOrigin ? "text-emerald-300" : "text-amber-300"
						}`}
					>
						{comparison.sameOrigin ? "Same origin" : "Cross-origin"}
					</p>
					<p className="mt-1 text-sm text-zinc-300">
						{comparison.sameOrigin
							? "All three parts match, so the browser lets the page read the response without any CORS headers."
							: "At least one part differs. The browser blocks the page from reading the response unless the server allows this origin."}
					</p>
				</div>

				<p className="text-xs text-zinc-400">{pair.hint}</p>

				<div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm">
					<p className="font-semibold text-rose-300">What to notice</p>
					<p className="mt-1 text-zinc-300">
						A different path keeps the origin. A different scheme, host, or port
						creates a new one. An explicit default port, such as{" "}
						<span className="font-mono text-rose-200">:443</span> on HTTPS, does
						not.
					</p>
				</div>
			</div>
		</DemoSection>
	);
}
