import { motion } from "motion/react";
import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import {
	LOOKUP_CHOICES,
	lookupProperty,
	PROTOTYPE_CHAIN,
	PROTOTYPE_IDENTITY,
} from "./prototypeLookup";

const CHAIN_CODE = `function Animal() {}
Animal.prototype.describe = "an animal";
Animal.prototype.eat = function () {
  return "eating";
};

function Dog(name) {
  this.name = name;
}
Dog.prototype = Object.create(Animal.prototype);
Dog.prototype.constructor = Dog;
Dog.prototype.describe = "a dog";
Dog.prototype.bark = function () {
  return "woof";
};

const dog = new Dog("Rex");
dog.describe = "Rex the corgi"; // own property shadows both prototypes`;

const buttonBase =
	"rounded-lg border px-3 py-2 text-sm font-semibold transition-colors";
const inactiveButton =
	"border-zinc-700 bg-zinc-800 text-zinc-300 hover:border-zinc-600";
const activeButton = "border-amber-500/60 bg-amber-500/15 text-amber-200";

export function PrototypeChainDemo() {
	const [property, setProperty] = useState("bark");
	const [revealed, setRevealed] = useState(0);

	const result = lookupProperty(property);
	const totalSteps = result.steps.length;
	const finished = revealed === totalSteps;
	const selectedChoice = LOOKUP_CHOICES.find(
		(choice) => choice.property === property,
	);

	function chooseProperty(next: string) {
		setProperty(next);
		setRevealed(0);
	}

	function nextStep() {
		setRevealed((count) => Math.min(count + 1, totalSteps));
	}

	return (
		<DemoSection
			title="Demo 1: Walk the prototype chain"
			description="Pick a property and walk the objects JavaScript checks, stopping at the first object with the key or at null."
		>
			<div className="space-y-6">
				<fieldset className="mx-0 min-w-0 border-0 p-0">
					<legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
						Choose a property
					</legend>
					<div className="flex flex-wrap gap-2">
						{LOOKUP_CHOICES.map((choice) => (
							<button
								key={choice.property}
								type="button"
								aria-pressed={property === choice.property}
								onClick={() => chooseProperty(choice.property)}
								className={`${buttonBase} ${
									property === choice.property ? activeButton : inactiveButton
								}`}
							>
								{choice.property}
							</button>
						))}
					</div>
					{selectedChoice && (
						<p className="mt-2 text-xs text-zinc-500">{selectedChoice.hint}</p>
					)}
				</fieldset>

				<ShikiCode
					language="javascript"
					code={CHAIN_CODE}
					showLineNumbers={false}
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
						{revealed === 0
							? "Start lookup"
							: finished
								? "Lookup complete"
								: "Next step"}
					</button>
					<button
						type="button"
						onClick={() => setRevealed(0)}
						className={`${buttonBase} ${inactiveButton}`}
					>
						Reset
					</button>
					<span className="text-xs text-zinc-500">
						Step {revealed} of {totalSteps}
					</span>
				</div>

				<ol className="space-y-2">
					{PROTOTYPE_CHAIN.map((node, index) => {
						const stepIndex = result.steps.findIndex(
							(step) => step.nodeId === node.id,
						);
						const step = stepIndex >= 0 ? result.steps[stepIndex] : null;
						const visited = stepIndex >= 0 && stepIndex < revealed;
						const current = stepIndex === revealed - 1;
						const found = visited && result.foundAtId === node.id;
						const shadowed = finished && result.shadowedAt.includes(node.label);

						return (
							<li key={node.id}>
								<div
									aria-current={current ? "step" : undefined}
									className={`rounded-lg border p-3 transition-colors ${
										found
											? "border-amber-500/50 bg-amber-500/10"
											: current
												? "border-zinc-600 bg-zinc-800/70"
												: visited
													? "border-amber-500/25 bg-amber-500/5"
													: "border-zinc-800 bg-zinc-900/40"
									}`}
								>
									<div className="flex flex-wrap items-center justify-between gap-2">
										<div className="flex min-w-0 flex-wrap items-center gap-2">
											<span
												className={`text-sm font-semibold ${
													visited ? "text-zinc-100" : "text-zinc-500"
												}`}
											>
												{node.label}
											</span>
											<span className="rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-zinc-400">
												{node.kind}
											</span>
										</div>
										{visited && (
											<span
												className={`text-xs font-semibold ${
													found ? "text-amber-300" : "text-zinc-500"
												}`}
											>
												{found ? "✓ found" : "✗ miss"}
											</span>
										)}
									</div>

									{node.kind === "end" ? (
										<p className="mt-1 text-xs text-zinc-500">
											End of the chain. There is nothing else to check.
										</p>
									) : (
										<div className="mt-2 flex flex-wrap gap-1.5">
											{Object.entries(node.properties).map(([key, value]) => {
												const isTarget = key === property;
												const isShadowedCopy = isTarget && shadowed;
												return (
													<span
														key={key}
														title={value}
														className={`rounded border px-1.5 py-0.5 font-mono text-[11px] ${
															found && isTarget
																? "border-amber-400/60 bg-amber-500/20 text-amber-200"
																: visited && isTarget
																	? "border-zinc-700 bg-zinc-800 text-zinc-400"
																	: "border-zinc-800 bg-zinc-900 text-zinc-500"
														}`}
													>
														{key}
														{isShadowedCopy && (
															<span className="ml-1 text-[10px] uppercase text-zinc-600">
																shadowed
															</span>
														)}
													</span>
												);
											})}
										</div>
									)}

									{visited && step && (
										<motion.p
											initial={{ opacity: 0, y: -3 }}
											animate={{ opacity: 1, y: 0 }}
											className="mt-2 text-xs text-zinc-400"
										>
											{step.note}
										</motion.p>
									)}
								</div>

								{index < PROTOTYPE_CHAIN.length - 1 && (
									<p className="py-1 pl-4 text-xs text-zinc-600">
										↓ prototype link
									</p>
								)}
							</li>
						);
					})}
				</ol>

				{finished && (
					<motion.output
						initial={{ opacity: 0, y: 4 }}
						animate={{ opacity: 1, y: 0 }}
						aria-live="polite"
						className={`block rounded-lg border p-3 text-sm ${
							result.foundAtId
								? "border-amber-500/40 bg-amber-500/10 text-amber-100"
								: "border-zinc-600 bg-zinc-800 text-zinc-300"
						}`}
					>
						{result.foundAtId
							? `Found on ${result.foundAtLabel}: ${result.value}. ${
									result.own
										? "This is an own property."
										: "This is an inherited property."
								}`
							: "Reached null without finding the key. The value is undefined."}
					</motion.output>
				)}

				<div className="grid gap-2 sm:grid-cols-2">
					<div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
						<p className="text-xs text-zinc-400">Own check</p>
						<code className="text-xs text-amber-200">
							dog.hasOwnProperty("{property}")
						</code>
						<p
							className={`mt-1 text-lg font-semibold ${
								result.own ? "text-emerald-300" : "text-zinc-300"
							}`}
						>
							{String(result.own)}
						</p>
						<p className="text-xs text-zinc-500">
							Checks only the dog object, not its prototypes.
						</p>
					</div>
					<div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3">
						<p className="text-xs text-zinc-400">Chain check</p>
						<code className="text-xs text-amber-200">"{property}" in dog</code>
						<p
							className={`mt-1 text-lg font-semibold ${
								result.inOperator ? "text-emerald-300" : "text-zinc-300"
							}`}
						>
							{String(result.inOperator)}
						</p>
						<p className="text-xs text-zinc-500">
							Checks the whole chain, inherited properties included.
						</p>
					</div>
				</div>

				<div className="space-y-2">
					<h4 className="text-sm font-semibold text-zinc-200">
						A function's prototype property is not its own prototype
					</h4>
					<div className="grid gap-2 md:grid-cols-3">
						{PROTOTYPE_IDENTITY.map((row) => (
							<div
								key={row.expression}
								className="rounded-lg border border-zinc-800 bg-zinc-900 p-3"
							>
								<code className="text-xs text-amber-200">{row.expression}</code>
								<p className="mt-1 text-sm text-zinc-200">{row.resolvesTo}</p>
								<p className="mt-1 text-xs text-zinc-500">{row.note}</p>
							</div>
						))}
					</div>
				</div>

				<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3">
					<p className="text-xs font-semibold text-zinc-200">What to notice</p>
					<ul className="mt-1 space-y-1 text-xs text-zinc-400">
						<li>
							The first object with the key wins. Copies lower in the chain are
							shadowed and never reached.
						</li>
						<li>
							<code>in</code> sees inherited keys. <code>hasOwnProperty</code>{" "}
							sees only the object's own keys.
						</li>
						<li>
							<code>Dog.prototype</code> is the object dogs inherit from.{" "}
							<code>Object.getPrototypeOf(Dog)</code> is{" "}
							<code>Function.prototype</code>.
						</li>
					</ul>
				</div>
			</div>
		</DemoSection>
	);
}
