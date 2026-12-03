import { useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import type { ImportStyle, ShakenExport } from "./bundleModel";
import { NAMED_IMPORTS, shakeLibrary } from "./bundleModel";

const DYNAMIC_SAMPLE = `import * as ui from "ui-kit";

const name = "Button";
ui[name](); // the bundler cannot tell which export this is`;

const NAMED_SAMPLE = `import {
  Button,
  Card,
  Toast,
} from "ui-kit";

Button();
Card();
Toast();`;

export function TreeShakingDemo() {
	const [importStyle, setImportStyle] = useState<ImportStyle>("named");
	const [sideEffects, setSideEffects] = useState(false);
	const result = shakeLibrary({ importStyle, sideEffects });
	const shippedPercent = (result.keptKb / result.totalKb) * 100;

	return (
		<DemoSection
			title="Demo 2: Tree shaking a library"
			description="A named import lets the bundler see exactly which exports the app uses. A dynamic namespace access hides the export name, so the whole library stays; a module-level side effect adds code that must run but does not stop unused exports from being removed."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap items-center gap-3">
					<fieldset className="flex min-w-0 flex-wrap gap-2 border-0 p-0">
						<legend className="sr-only">Import style</legend>
						<button
							type="button"
							onClick={() => setImportStyle("dynamic")}
							aria-pressed={importStyle === "dynamic"}
							className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-200 transition-colors hover:border-zinc-600 aria-pressed:border-indigo-500/50 aria-pressed:bg-indigo-500/15 aria-pressed:text-indigo-200"
						>
							Dynamic namespace access
						</button>
						<button
							type="button"
							onClick={() => setImportStyle("named")}
							aria-pressed={importStyle === "named"}
							className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-200 transition-colors hover:border-zinc-600 aria-pressed:border-indigo-500/50 aria-pressed:bg-indigo-500/15 aria-pressed:text-indigo-200"
						>
							Named imports
						</button>
					</fieldset>

					<label className="flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm text-zinc-300">
						<input
							type="checkbox"
							checked={sideEffects}
							onChange={(event) => setSideEffects(event.target.checked)}
							className="h-4 w-4 accent-indigo-500"
						/>
						Library registers icons on import
					</label>
				</div>

				<ShikiCode
					language="typescript"
					code={importStyle === "dynamic" ? DYNAMIC_SAMPLE : NAMED_SAMPLE}
					showLineNumbers={false}
				/>

				<div>
					<div className="flex flex-wrap items-center justify-between gap-2 text-sm">
						<span className="font-medium text-zinc-50">
							{result.keptKb} KB shipped of {result.totalKb} KB
						</span>
						<span className="text-zinc-400">
							{importStyle === "dynamic" ? "Dynamic access" : "Named imports"}
							{sideEffects
								? " · library has a side effect"
								: " · library is side-effect free"}
						</span>
					</div>
					<div className="mt-2 flex h-4 overflow-hidden rounded-full border border-zinc-700 bg-zinc-800">
						<div
							className="flex items-center justify-center bg-indigo-500 text-[10px] font-semibold text-on-accent transition-all duration-300"
							style={{ width: `${shippedPercent}%` }}
						>
							{shippedPercent > 18 ? `${result.keptKb} KB` : ""}
						</div>
						<div className="flex flex-1 items-center justify-center bg-amber-500/20 text-[10px] font-semibold text-amber-200">
							{result.removedKb > 0 ? `${result.removedKb} KB removed` : ""}
						</div>
					</div>
				</div>

				<ul className="grid gap-2 sm:grid-cols-2">
					{result.exports.map((item) => (
						<li
							key={item.name}
							className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 ${
								item.kept
									? "border-zinc-700 bg-zinc-900"
									: "border-amber-500/30 bg-amber-500/5"
							}`}
						>
							<span className="flex items-center gap-2">
								<span
									className={`font-mono text-sm ${
										item.kept ? "text-zinc-100" : "text-zinc-500 line-through"
									}`}
								>
									{item.name}
								</span>
								<span className="text-xs text-zinc-500">{item.sizeKb} KB</span>
							</span>
							<span className={`text-xs font-medium ${statusClass(item)}`}>
								{statusLabel(item)}
							</span>
						</li>
					))}
				</ul>

				<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3">
					<p className="text-xs font-semibold text-zinc-200">What to notice</p>
					<ul className="mt-1 space-y-1 text-xs text-zinc-400">
						<li>
							Named imports ship only the exports the app actually uses:{" "}
							{NAMED_IMPORTS.join(", ")}.
						</li>
						<li>
							Dynamic access such as <code>ui[name]()</code> hides the export
							name, so the bundler keeps the whole library.
						</li>
						<li>
							Icon registration adds 4 KB that must run, but the unused pure
							exports are still removed.
						</li>
					</ul>
				</div>
			</div>
		</DemoSection>
	);
}

function statusLabel(item: ShakenExport): string {
	return match(item)
		.with({ kept: false }, () => "Removed")
		.with({ reason: "used" }, () => "Kept: imported")
		.with({ reason: "side-effect" }, () => "Kept: side effect")
		.with({ reason: "dynamic-access" }, () => "Kept: dynamic access")
		.otherwise(() => "Kept");
}

function statusClass(item: ShakenExport): string {
	return match(item)
		.with({ kept: false }, () => "text-amber-300")
		.with({ reason: "side-effect" }, () => "text-violet-300")
		.with({ reason: "dynamic-access" }, () => "text-zinc-400")
		.otherwise(() => "text-emerald-300");
}
