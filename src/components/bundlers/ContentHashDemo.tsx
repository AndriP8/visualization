import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { buildManifest } from "./bundleModel";

export function ContentHashDemo() {
	const [settingsEdited, setSettingsEdited] = useState(false);
	const manifest = buildManifest({ settingsEdited });
	const cachedPercent = (manifest.cachedKb / manifest.totalKb) * 100;

	return (
		<DemoSection
			title="Demo 4: Content hashes and caching"
			description="A content hash in the filename changes when the file changes. Edit one module and watch its chunk get a new URL while index.html revalidates and every other hashed asset stays cached."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap items-center gap-3">
					<button
						type="button"
						onClick={() => setSettingsEdited((current) => !current)}
						aria-pressed={settingsEdited}
						className="rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-4 py-2 text-sm font-semibold text-indigo-200 transition-colors hover:border-indigo-400"
					>
						{settingsEdited
							? "Revert the settings module"
							: "Edit the settings module"}
					</button>
					<span aria-live="polite" className="text-sm text-zinc-400">
						{settingsEdited
							? "Deployed a change to settings.js"
							: "No deploy yet"}
					</span>
				</div>

				<div className="grid gap-3 sm:grid-cols-3">
					<div className="rounded-lg border border-zinc-700 bg-zinc-900 p-3">
						<p className="text-xl font-bold text-amber-300">
							{manifest.changedKb} KB
						</p>
						<p className="text-xs text-zinc-400">downloaded again</p>
					</div>
					<div className="rounded-lg border border-zinc-700 bg-zinc-900 p-3">
						<p className="text-xl font-bold text-indigo-300">
							{manifest.cachedKb} KB
						</p>
						<p className="text-xs text-zinc-400">served from cache</p>
					</div>
					<div className="rounded-lg border border-zinc-700 bg-zinc-900 p-3">
						<p className="text-xl font-bold text-zinc-50">
							{manifest.totalKb} KB
						</p>
						<p className="text-xs text-zinc-400">total JavaScript</p>
					</div>
				</div>

				<div>
					<div className="flex flex-wrap justify-between gap-2 text-xs text-zinc-400">
						<span>{manifest.cachedKb} KB still cached</span>
						<span>{manifest.changedKb} KB re-downloaded</span>
					</div>
					<div className="mt-2 flex h-4 overflow-hidden rounded-full border border-zinc-700 bg-zinc-800">
						<div
							className="flex items-center justify-center bg-indigo-500 text-[10px] font-semibold text-on-accent transition-all duration-300"
							style={{ width: `${cachedPercent}%` }}
						>
							{cachedPercent > 30 ? "cached" : ""}
						</div>
						{manifest.changedKb > 0 && (
							<div className="flex flex-1 items-center justify-center bg-amber-500/30 text-[10px] font-semibold text-amber-100">
								new
							</div>
						)}
					</div>
				</div>

				<p className="text-xs text-zinc-500">
					The cache figures assume this build was loaded once already; a first
					visit downloads all {manifest.totalKb} KB.
				</p>

				<ul className="space-y-2">
					{manifest.chunks.map((chunk) => (
						<li
							key={chunk.id}
							className={`rounded-lg border px-3 py-2 ${
								chunk.changed
									? "border-amber-500/40 bg-amber-500/5"
									: "border-zinc-700 bg-zinc-900"
							}`}
						>
							<div className="flex flex-wrap items-center justify-between gap-2">
								<p className="min-w-0 break-all font-mono text-xs text-zinc-100">
									{chunk.fileName}
								</p>
								<div className="flex items-center gap-2">
									<span className="text-xs text-zinc-500">
										{chunk.sizeKb} KB
									</span>
									<span
										className={`whitespace-nowrap rounded-full border px-2 py-0.5 text-xs font-medium ${
											chunk.changed
												? "border-amber-500/40 bg-amber-500/10 text-amber-300"
												: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300"
										}`}
									>
										{chunk.changed
											? "New hash · fetch it"
											: "Same URL · cached"}
									</span>
								</div>
							</div>
						</li>
					))}
				</ul>

				<div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2">
					<div className="min-w-0">
						<p className="font-mono text-xs text-zinc-100">index.html</p>
						<p className="text-xs text-zinc-400">
							Not hashed; points at the current chunk filenames.
						</p>
					</div>
					<div className="flex items-center gap-2">
						<span className="text-xs text-zinc-500">no cache hash</span>
						<span className="whitespace-nowrap rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-300">
							{settingsEdited ? "Revalidate · new hashes" : "Revalidate"}
						</span>
					</div>
				</div>

				<div className="rounded-lg border border-indigo-500/30 bg-indigo-500/5 p-3 text-xs text-indigo-200">
					<p className="font-semibold">Why this makes long-term caching safe</p>
					<p className="mt-1 text-indigo-100/80">
						The hash comes from the file content, so a new build keeps the same
						filename for unchanged hashed assets and creates new URLs for
						changed ones. Hashed JavaScript can be cached forever; the HTML
						entry is not hashed and must revalidate so it points at the new
						filenames. Keep the old hashed files deployed until clients expire.
					</p>
				</div>

				<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3">
					<p className="text-xs font-semibold text-zinc-200">What to notice</p>
					<ul className="mt-1 space-y-1 text-xs text-zinc-400">
						<li>
							Editing settings.js changes settings.<em>hash</em>.js and the HTML
							entry that references it. runtime.js, vendor.js, home.js, and
							dashboard.js keep their hashes, so users reuse {manifest.cachedKb}{" "}
							KB of {manifest.totalKb} KB of JavaScript; the HTML revalidates
							separately.
						</li>
						<li>
							Cache busting is a filename change, not a cache purge. The old
							settings file can stay cached; the new HTML points at the new URL.
						</li>
						<li>
							If an unchanged file got a new hash on every deploy, every user
							would re-download it for no reason.
						</li>
					</ul>
				</div>
			</div>
		</DemoSection>
	);
}
