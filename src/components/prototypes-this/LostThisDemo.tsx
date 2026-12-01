import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import {
	LOST_THIS_CASES,
	type LostThisCaseId,
	runLostThisCase,
} from "./prototypes";

const buttonBase =
	"rounded-lg border px-3 py-2 text-sm font-semibold transition-colors";

export function LostThisDemo() {
	const [selected, setSelected] = useState<LostThisCaseId>("detached");
	const reading = runLostThisCase(selected);

	return (
		<DemoSection
			title="Demo 5: The lost this bug"
			description="Pick the broken callback or a fix to see whether the object before the dot is still there."
		>
			<div className="space-y-5">
				<fieldset className="mx-0 min-w-0 border-0 p-0">
					<legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
						Choose how greet is called
					</legend>
					<div className="flex flex-wrap gap-2">
						{LOST_THIS_CASES.map((item) => (
							<button
								key={item.id}
								type="button"
								aria-pressed={selected === item.id}
								onClick={() => setSelected(item.id)}
								className={`${buttonBase} ${
									selected === item.id
										? "border-amber-500/60 bg-amber-500/15 text-amber-200"
										: "border-zinc-700 bg-zinc-800 text-zinc-300 hover:border-zinc-600"
								}`}
							>
								{item.label}
							</button>
						))}
					</div>
				</fieldset>

				<div className="grid gap-3 lg:grid-cols-2">
					<div>
						<p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
							Callback
						</p>
						<ShikiCode
							language="javascript"
							code={reading.code}
							showLineNumbers={false}
						/>
					</div>

					<div className="space-y-3">
						<div className="grid gap-3 sm:grid-cols-2">
							<div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
								<p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
									this
								</p>
								<p
									data-testid="lost-this-value"
									className="mt-1 break-words text-lg font-semibold text-amber-200"
								>
									{reading.thisValue}
								</p>
							</div>
							<div
								className={`rounded-lg border p-3 ${
									reading.works
										? "border-emerald-500/40 bg-emerald-500/10"
										: "border-red-500/40 bg-red-500/10"
								}`}
							>
								<p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
									Result
								</p>
								<p
									className={`mt-1 text-lg font-semibold ${
										reading.works ? "text-emerald-300" : "text-red-300"
									}`}
								>
									{reading.works ? "✓ Works" : "✗ Throws"}
								</p>
							</div>
						</div>

						<div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
							<p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
								Output
							</p>
							<p className="mt-1 break-words font-mono text-xs text-zinc-300">
								{reading.output}
							</p>
						</div>

						<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3 text-sm text-zinc-300">
							{reading.diagnosis}
						</div>
					</div>
				</div>

				<p className="text-xs text-zinc-500">
					The demo invokes the detached function immediately. The bug is the
					missing receiver, not the timing.
				</p>

				<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3">
					<p className="text-xs font-semibold text-zinc-200">What to notice</p>
					<ul className="mt-1 space-y-1 text-xs text-zinc-400">
						<li>
							<code>user.greet</code> is only a function reference. The link to{" "}
							<code>user</code> comes from the call expression.
						</li>
						<li>
							<code>bind(user)</code> locks the receiver into a new function. An
							arrow wrapper calls <code>user.greet()</code> as a method.
						</li>
						<li>
							Passing a method directly is the common failure. Pass a bound
							function or a wrapper instead.
						</li>
					</ul>
				</div>
			</div>
		</DemoSection>
	);
}
