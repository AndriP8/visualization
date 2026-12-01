import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import { runThisCase, THIS_CASES, type ThisCaseId } from "./prototypes";

const buttonBase =
	"rounded-lg border px-3 py-2 text-sm font-semibold transition-colors";

export function ThisBindingDemo() {
	const [selected, setSelected] = useState<ThisCaseId>("standalone");
	const reading = runThisCase(selected);

	return (
		<DemoSection
			title="Demo 4: The call site decides this"
			description="Pick a call style and watch the receiver change while the function body stays the same."
		>
			<div className="space-y-5">
				<fieldset className="mx-0 min-w-0 border-0 p-0">
					<legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
						Choose a call site
					</legend>
					<div className="flex flex-wrap gap-2">
						{THIS_CASES.map((item) => (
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

				<div className="grid gap-3 sm:grid-cols-2">
					<div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-4">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<p className="text-xs font-semibold uppercase tracking-wider text-amber-300/80">
								this
							</p>
							{reading.id === "standalone" && (
								<span className="rounded border border-amber-500/30 bg-zinc-950/40 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-amber-200">
									strict mode
								</span>
							)}
						</div>
						<p
							data-testid="this-value"
							className="mt-1 break-words text-2xl font-semibold text-amber-200"
						>
							{reading.thisValue}
						</p>
						<p className="mt-2 text-xs text-zinc-400">{reading.note}</p>
					</div>

					<div className="rounded-lg border border-zinc-700 bg-zinc-900 p-4">
						<p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
							Deciding rule
						</p>
						<p className="mt-1 text-sm font-medium text-zinc-100">
							{reading.rule}
						</p>
					</div>
				</div>

				<div className="grid gap-3 lg:grid-cols-2">
					<div>
						<p className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
							Code
						</p>
						<ShikiCode
							language="javascript"
							code={reading.code}
							showLineNumbers={false}
							className="h-full"
						/>
					</div>
					<div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
						<p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
							Call result
						</p>
						<p className="mt-1 text-sm text-zinc-300">{reading.output}</p>
						<p className="mt-3 text-xs text-zinc-500">
							Read the receiver from the call expression, not from where the
							function was written. Arrow functions are the exception: they keep
							the this of the scope that created them.
						</p>
					</div>
				</div>

				<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3">
					<p className="text-xs font-semibold text-zinc-200">What to notice</p>
					<ul className="mt-1 space-y-1 text-xs text-zinc-400">
						<li>
							A method call looks at the object before the dot. A standalone
							call in a module has no receiver.
						</li>
						<li>
							<code>call</code>, <code>apply</code>, and <code>bind</code> let
							the caller pass the receiver explicitly.
						</li>
						<li>
							<code>new</code> ignores any receiver you might expect and uses
							the object it created. An arrow has no receiver to give.
						</li>
					</ul>
				</div>
			</div>
		</DemoSection>
	);
}
