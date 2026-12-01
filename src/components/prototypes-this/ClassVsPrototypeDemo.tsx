import { useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import { type DogStyle, dogLayout, type LayoutEntry } from "./prototypeLookup";

const CLASS_CODE = `class Animal {
  eat() {
    return "eating";
  }
}

class Dog extends Animal {
  constructor(name, breed) {
    super();
    this.name = name;
    this.breed = breed;
  }

  bark() {
    return "woof";
  }
}

const rex = new Dog("Rex", "Corgi");`;

const FUNCTION_CODE = `function Animal() {}

Animal.prototype.eat = function () {
  return "eating";
};

function Dog(name, breed) {
  this.name = name;
  this.breed = breed;
}

Dog.prototype = Object.create(Animal.prototype);
Dog.prototype.constructor = Dog;
Dog.prototype.bark = function () {
  return "woof";
};

const rex = new Dog("Rex", "Corgi");`;

const LOCATIONS: readonly LayoutEntry["location"][] = [
	"instance",
	"Dog.prototype",
	"Animal.prototype",
	"Object.prototype",
];

const buttonBase =
	"rounded-lg border px-3 py-2 text-sm font-semibold transition-colors";

export function ClassVsPrototypeDemo() {
	const [style, setStyle] = useState<DogStyle>("class");
	const view = dogLayout(style);
	const code = match(style)
		.with("class", () => CLASS_CODE)
		.with("constructor-function", () => FUNCTION_CODE)
		.exhaustive();

	return (
		<DemoSection
			title="Demo 3: class syntax over the same prototype model"
			description="The same Dog written with class and with a constructor function produces the same instance prototype chain and the same methods, because the instance-inheritance syntax changes."
		>
			<div className="space-y-5">
				<fieldset className="mx-0 min-w-0 border-0 p-0">
					<legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
						Choose the syntax
					</legend>
					<div className="flex flex-wrap gap-2">
						<button
							type="button"
							aria-pressed={style === "class"}
							onClick={() => setStyle("class")}
							className={`${buttonBase} ${
								style === "class"
									? "border-amber-500/60 bg-amber-500/15 text-amber-200"
									: "border-zinc-700 bg-zinc-800 text-zinc-300 hover:border-zinc-600"
							}`}
						>
							class extends
						</button>
						<button
							type="button"
							aria-pressed={style === "constructor-function"}
							onClick={() => setStyle("constructor-function")}
							className={`${buttonBase} ${
								style === "constructor-function"
									? "border-amber-500/60 bg-amber-500/15 text-amber-200"
									: "border-zinc-700 bg-zinc-800 text-zinc-300 hover:border-zinc-600"
							}`}
						>
							constructor function
						</button>
					</div>
				</fieldset>

				<ShikiCode language="javascript" code={code} showLineNumbers={false} />

				<div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm text-amber-100">
					{view.summary}
				</div>

				<div>
					<h4 className="mb-2 text-sm font-semibold text-zinc-200">
						Where each property lives
					</h4>
					<div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
						{LOCATIONS.map((location) => {
							const entries = view.entries.filter(
								(entry) => entry.location === location,
							);
							return (
								<div
									key={location}
									className={`rounded-lg border p-3 ${
										location === "instance"
											? "border-amber-500/40 bg-amber-500/5"
											: "border-zinc-800 bg-zinc-900"
									}`}
								>
									<p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">
										{location}
									</p>
									<ul className="mt-2 space-y-1.5">
										{entries.map((entry) => (
											<li
												key={entry.key}
												className="flex flex-wrap items-baseline gap-1.5"
											>
												<span className="font-mono text-xs text-zinc-200">
													{entry.key}
												</span>
												<span className="rounded border border-zinc-700 bg-zinc-800 px-1 py-0.5 text-[10px] text-zinc-400">
													{entry.kind}
												</span>
												<span className="font-mono text-[10px] text-zinc-500">
													{entry.value}
												</span>
											</li>
										))}
									</ul>
								</div>
							);
						})}
					</div>
				</div>

				<div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3">
					<p className="text-xs text-zinc-500">Actual chain for rex</p>
					<div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs">
						{view.chain.map((link, index) => (
							<span key={link} className="flex items-center gap-1.5">
								{index > 0 && <span className="text-zinc-600">→</span>}
								<span className="rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 font-mono text-zinc-300">
									{link}
								</span>
							</span>
						))}
					</div>
				</div>

				<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3">
					<p className="text-xs font-semibold text-zinc-200">What to notice</p>
					<ul className="mt-1 space-y-1 text-xs text-zinc-400">
						<li>
							Fields set with <code>this.name</code> live on each instance.{" "}
							<code>bark</code> lives once on <code>Dog.prototype</code>.
						</li>
						<li>
							<code>extends</code> wires <code>Dog.prototype</code> to{" "}
							<code>Animal.prototype</code>.{" "}
							<code>Object.create(Animal.prototype)</code> does the same job.
						</li>
						<li>
							For instances, a class is syntax over the same prototype chain.
							<code>extends</code> also links the constructors for static
							inheritance; the function version above does not.
						</li>
					</ul>
				</div>
			</div>
		</DemoSection>
	);
}
