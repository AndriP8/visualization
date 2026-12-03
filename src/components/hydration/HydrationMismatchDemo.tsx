import { motion } from "motion/react";
import { useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import { buildMismatch, type MismatchScenario } from "./hydration";

const SCENARIOS: Array<{ value: MismatchScenario; label: string }> = [
	{ value: "deterministic", label: "Matching value" },
	{ value: "clock", label: "Date.now()" },
	{ value: "random", label: "Math.random()" },
];

const FIX_EXAMPLE = `// serverTime is serialized from the server
const [now, setNow] = useState(serverTime); // matches server HTML

useEffect(() => {
  setNow(formatTime(Date.now())); // update after mount
}, []);`;

export function HydrationMismatchDemo() {
	const [scenario, setScenario] = useState<MismatchScenario>("clock");
	const [fixed, setFixed] = useState(false);

	const result = buildMismatch({ scenario, fixed });

	function chooseScenario(next: MismatchScenario) {
		setScenario(next);
		setFixed(false);
	}

	const verdict = match({
		divergent: result.divergent,
		fixed: result.fixed,
	})
		.with({ divergent: false }, () => ({
			label: "Match",
			className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300",
		}))
		.with({ fixed: true }, () => ({
			label: "Mismatch avoided",
			className: "border-sky-500/30 bg-sky-500/10 text-sky-300",
		}))
		.otherwise(() => ({
			label: "Mismatch",
			className: "border-rose-500/30 bg-rose-500/10 text-rose-300",
		}));

	return (
		<DemoSection
			title="Demo 3: Hydration mismatch"
			description="The server renders one value. The client's first render must produce the same markup. A clock or random value breaks that agreement, so React reports a hydration error and recovers by client-rendering the mismatched content."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap gap-2">
					{SCENARIOS.map((option) => (
						<button
							key={option.value}
							type="button"
							aria-pressed={scenario === option.value}
							onClick={() => chooseScenario(option.value)}
							className={`rounded-lg border px-4 py-2 text-sm font-semibold transition-colors ${
								scenario === option.value
									? "border-indigo-500/40 bg-indigo-500/15 text-indigo-200"
									: "border-zinc-700 bg-zinc-800 text-zinc-300 hover:border-zinc-600"
							}`}
						>
							{option.label}
						</button>
					))}
					{result.divergent && (
						<button
							type="button"
							onClick={() => setFixed((current) => !current)}
							className="rounded-lg border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm font-semibold text-zinc-200 transition-colors hover:border-zinc-600"
						>
							{result.fixed ? "Remove the fix" : "Apply the fix"}
						</button>
					)}
				</div>

				<div className="grid gap-3 sm:grid-cols-2">
					<div className="rounded-xl border border-zinc-700 bg-zinc-900 p-4">
						<p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
							Server HTML
						</p>
						<p className="mt-2 font-mono text-2xl font-semibold text-zinc-50">
							{result.serverValue}
						</p>
						<p className="mt-1 text-xs text-zinc-400">
							Rendered once on the server and sent in the HTML.
						</p>
					</div>

					<div className="relative overflow-hidden rounded-xl border border-zinc-700 bg-zinc-900 p-4">
						<div className="flex items-center justify-between gap-2">
							<p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
								Client first render
							</p>
							<span
								className={`rounded-full border px-2 py-1 text-[10px] font-medium ${
									result.divergent && !result.fixed
										? "border-rose-500/30 bg-rose-500/10 text-rose-300"
										: "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
								}`}
							>
								{result.divergent && !result.fixed ? "Differs" : "Matches"}
							</span>
						</div>
						<p className="mt-2 font-mono text-2xl font-semibold text-zinc-50">
							{result.clientFirstRender}
						</p>
						<p className="mt-1 text-xs text-zinc-400">
							This value is compared with the server HTML before hydration.
						</p>

						{result.fixed && result.divergent && (
							<p className="mt-2 border-t border-zinc-800 pt-2 text-xs text-emerald-300">
								After mount:{" "}
								<span className="font-mono">{result.clientAfterMount}</span>
							</p>
						)}

						{result.flash && (
							<motion.div
								key={`${scenario}-flash`}
								initial={{ opacity: 0.55 }}
								animate={{ opacity: 0 }}
								transition={{ duration: 1 }}
								className="pointer-events-none absolute inset-0 bg-amber-400/30"
							/>
						)}
					</div>
				</div>

				<div className="rounded-xl border border-zinc-700 bg-zinc-900 p-4">
					<div className="flex flex-wrap items-center gap-2">
						<p className="text-sm font-semibold text-zinc-50">Verdict</p>
						<span
							className={`rounded-full border px-2 py-1 text-xs font-medium ${verdict.className}`}
						>
							{verdict.label}
						</span>
					</div>

					{result.warning && (
						<div
							role="alert"
							className="mt-3 rounded-lg border border-rose-500/30 bg-rose-500/5 p-3"
						>
							<p className="text-xs font-semibold text-rose-200">
								React hydration error (development)
							</p>
							<p className="mt-1 break-words font-mono text-xs text-rose-300">
								Hydration failed because the initial UI does not match what was
								rendered on the server.
							</p>
							<p className="mt-2 text-xs text-zinc-400">
								React recovers by client-rendering the mismatched content. The
								user may see the value flash from {result.serverValue} to{" "}
								{result.clientFirstRender}.
							</p>
						</div>
					)}

					{!result.divergent && (
						<p className="mt-2 text-xs text-zinc-400">
							Both renders produced {result.serverValue}. React has nothing to
							recover from.
						</p>
					)}

					{result.fixed && result.divergent && (
						<p className="mt-2 text-xs text-emerald-300">
							The first client render uses the server value, so React finds no
							difference. An effect updates the clock after mount.
						</p>
					)}
				</div>

				<div>
					<p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
						The fix: match first, update after mount
					</p>
					<ShikiCode
						language="javascript"
						code={FIX_EXAMPLE}
						className="text-xs"
					/>
				</div>

				<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3">
					<p className="text-xs font-semibold text-zinc-200">What to notice</p>
					<ul className="mt-1 space-y-1 text-xs text-zinc-400">
						<li>
							<code className="font-mono text-indigo-300">Date.now()</code> and{" "}
							<code className="font-mono text-indigo-300">Math.random()</code>{" "}
							can produce one value on the server and another in the browser, so
							the first render disagrees.
						</li>
						<li>
							React compares the first client render with the server HTML. When
							they differ, it warns in development and recovers by
							client-rendering the mismatched content, which can cause a visible
							flash.
						</li>
						<li>
							The fix keeps the first render deterministic, then updates the
							value in an effect after hydration. Do not hide the warning; make
							the renders agree.
						</li>
					</ul>
				</div>
			</div>
		</DemoSection>
	);
}
