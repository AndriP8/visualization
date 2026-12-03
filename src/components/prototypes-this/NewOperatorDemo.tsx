import { motion } from "motion/react";
import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import { NEW_DOG_STEPS, newDogLayout } from "./prototypeLookup";

const LINK_STEP = NEW_DOG_STEPS.findIndex((step) => step.id === "link") + 1;
const BIND_STEP = NEW_DOG_STEPS.findIndex((step) => step.id === "bind") + 1;

const buttonBase =
	"rounded-lg border px-3 py-2 text-sm font-semibold transition-colors";

export function NewOperatorDemo() {
	const [revealed, setRevealed] = useState(0);
	const layout = newDogLayout("Rex");
	const finished = revealed === NEW_DOG_STEPS.length;

	function nextStep() {
		setRevealed((count) => Math.min(count + 1, NEW_DOG_STEPS.length));
	}

	return (
		<DemoSection
			title="Demo 2: What does new do?"
			description={
				'new Dog("Rex") is four steps: create an object, link it to Dog.prototype, run the constructor with this bound to it, then return it.'
			}
		>
			<div className="space-y-5">
				<ShikiCode
					language="javascript"
					showLineNumbers={false}
					code={`function Dog(name) {
  this.name = name;
}

Dog.prototype.bark = function () {
  return "woof";
};

const rex = new Dog("Rex");`}
				/>

				<div className="flex flex-wrap items-center gap-2">
					<button
						type="button"
						onClick={nextStep}
						disabled={finished}
						className={`${buttonBase} ${
							finished
								? "cursor-not-allowed border-zinc-800 bg-zinc-900 text-zinc-600"
								: "border-amber-500/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25"
						}`}
					>
						{revealed === 0 ? "Start step-through" : "Next step"}
					</button>
					<button
						type="button"
						onClick={() => setRevealed(0)}
						className={`${buttonBase} border-zinc-700 bg-zinc-800 text-zinc-300 hover:border-zinc-600`}
					>
						Reset
					</button>
					<span className="text-xs text-zinc-500">
						Step {revealed} of {NEW_DOG_STEPS.length}
					</span>
				</div>

				<div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
					<ol className="space-y-2">
						{NEW_DOG_STEPS.map((step, index) => {
							const done = index < revealed;
							const current = index === revealed - 1;
							return (
								<li
									key={step.id}
									aria-current={current ? "step" : undefined}
									className={`rounded-lg border p-3 transition-colors ${
										done
											? "border-amber-500/30 bg-amber-500/5"
											: current
												? "border-zinc-600 bg-zinc-800/70"
												: "border-zinc-800 bg-zinc-900/40"
									}`}
								>
									<div className="flex items-center gap-2">
										<span
											className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-semibold ${
												done
													? "border-amber-400 bg-amber-500 text-zinc-950"
													: "border-zinc-700 text-zinc-500"
											}`}
										>
											{done ? "✓" : index + 1}
										</span>
										<span
											className={`text-sm font-medium ${
												done ? "text-zinc-200" : "text-zinc-500"
											}`}
										>
											{step.title}
										</span>
									</div>
									{done && (
										<motion.p
											initial={{ opacity: 0, y: -3 }}
											animate={{ opacity: 1, y: 0 }}
											className="mt-1 pl-8 text-xs text-zinc-400"
										>
											{step.detail}
										</motion.p>
									)}
								</li>
							);
						})}
					</ol>

					<div className="space-y-3 rounded-lg border border-zinc-800 bg-zinc-900 p-4">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<p className="text-sm font-semibold text-zinc-50">rex</p>
							<span className="rounded border border-zinc-700 bg-zinc-800 px-2 py-0.5 text-[10px] uppercase tracking-wide text-zinc-400">
								{finished ? "returned by new" : "being built"}
							</span>
						</div>

						<div className="space-y-2 font-mono text-xs">
							<p className="text-zinc-500">
								actual prototype:{" "}
								<span
									className={
										revealed >= LINK_STEP ? "text-amber-300" : "text-zinc-600"
									}
								>
									{revealed >= LINK_STEP ? "Dog.prototype" : "not linked yet"}
								</span>
							</p>
							<div className="rounded border border-zinc-800 bg-zinc-950 p-2">
								<p className="mb-1 text-[10px] uppercase tracking-wide text-zinc-600">
									own properties
								</p>
								{revealed >= BIND_STEP ? (
									<span className="rounded border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-amber-200">
										name: "Rex"
									</span>
								) : (
									<span className="text-zinc-600">empty object</span>
								)}
							</div>
							<div className="rounded border border-zinc-800 bg-zinc-950 p-2">
								<p className="mb-1 text-[10px] uppercase tracking-wide text-zinc-600">
									inherited through the chain
								</p>
								<p
									className={
										revealed >= LINK_STEP ? "text-zinc-300" : "text-zinc-600"
									}
								>
									{revealed >= LINK_STEP
										? "bark() → Dog.prototype · toString() → Object.prototype"
										: "nothing is inherited before the link"}
								</p>
							</div>
						</div>

						{finished && (
							<motion.div
								initial={{ opacity: 0, y: 4 }}
								animate={{ opacity: 1, y: 0 }}
								className="space-y-2 border-t border-zinc-800 pt-3"
							>
								<p className="text-xs font-semibold text-zinc-200">
									Final layout
								</p>
								<div>
									<p className="text-[10px] uppercase tracking-wide text-zinc-500">
										Own (on rex)
									</p>
									<div className="mt-1 flex flex-wrap gap-1.5">
										{layout.own.map((property) => (
											<span
												key={property.key}
												className="rounded border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 font-mono text-[11px] text-amber-200"
											>
												{property.key}: "{property.value}"
											</span>
										))}
									</div>
								</div>
								<div>
									<p className="text-[10px] uppercase tracking-wide text-zinc-500">
										Inherited
									</p>
									<ul className="mt-1 space-y-1">
										{layout.inherited.map((property) => (
											<li
												key={property.key}
												className="font-mono text-[11px] text-zinc-400"
											>
												{property.key} ← {property.from}
											</li>
										))}
									</ul>
								</div>
							</motion.div>
						)}
					</div>
				</div>

				<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3">
					<p className="text-xs font-semibold text-zinc-200">What to notice</p>
					<ul className="mt-1 space-y-1 text-xs text-zinc-400">
						<li>
							<code>this</code> is the new object, so{" "}
							<code>this.name = name</code> writes an own property on rex.
						</li>
						<li>
							<code>bark()</code> is not copied onto rex. It is found later on{" "}
							<code>Dog.prototype</code>.
						</li>
						<li>
							<code>new</code> returns the object even though the constructor
							returns undefined. A constructor that returns another object
							replaces it.
						</li>
					</ul>
				</div>
			</div>
		</DemoSection>
	);
}
