import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { ClassVsPrototypeDemo } from "../components/prototypes-this/ClassVsPrototypeDemo";
import { LostThisDemo } from "../components/prototypes-this/LostThisDemo";
import { NewOperatorDemo } from "../components/prototypes-this/NewOperatorDemo";
import { PrototypeChainDemo } from "../components/prototypes-this/PrototypeChainDemo";
import { PrototypePollutionDemo } from "../components/prototypes-this/PrototypePollutionDemo";
import { ThisBindingDemo } from "../components/prototypes-this/ThisBindingDemo";
import { PageHeader } from "../components/shared/PageHeader";

export const Route = createFileRoute("/prototypes-this")({
	component: PrototypesThisPage,
});

function PrototypesThisPage() {
	return (
		<div className="max-w-6xl mx-auto space-y-12 pb-20">
			<PageHeader
				topic={{ label: "JavaScript", color: "amber" }}
				title="Prototypes & this"
				subtitle="JavaScript objects inherit through a chain, and a function's this value depends on how it is called. Both rules explain most of the language's confusing behavior."
				gradient={{ from: "amber-400", to: "orange-400" }}
				explanation={{
					content: (
						<div className="space-y-2 text-sm text-zinc-300">
							<p>
								Objects need shared behavior without copying every method onto
								every instance. A method also needs a{" "}
								<span className="text-amber-300 font-medium">receiver</span>:
								the object the call operates on. JavaScript solves both with one
								lookup rule and one binding rule.
							</p>
							<p>
								Each object points at another object, its{" "}
								<span className="text-amber-300 font-medium">prototype</span> —
								the object it inherits from. JavaScript follows those links from
								object to object, forming a{" "}
								<span className="text-amber-300 font-medium">
									prototype chain
								</span>
								, and stops at the first match or at null. A key stored directly
								on an object is an{" "}
								<span className="font-mono text-amber-200">own property</span>.
								A key found lower in the chain is inherited. For an ordinary
								function, <code>this</code> is the receiver, and the{" "}
								<span className="text-amber-300 font-medium">call site</span>{" "}
								decides it: standalone, method, <code>call</code>/
								<code>apply</code>/<code>bind</code>, or <code>new</code>. A
								standalone call is <code>undefined</code> in strict or module
								code and the global object in sloppy mode. <code>bind</code>{" "}
								locks the receiver into a new function, and an arrow has no
								receiver of its own; it keeps the{" "}
								<span className="text-amber-300 font-medium">lexical this</span>{" "}
								of the scope where it was written. A class is syntax over the
								same instance prototype chain, not a separate inheritance
								system.
							</p>
							<p className="text-zinc-400">
								The demos cover lookup and shadowing, the <code>new</code>{" "}
								operator, class versus constructor functions, the call-site
								rules for <code>this</code>, losing <code>this</code> in a
								callback, and{" "}
								<span className="text-amber-300 font-medium">
									prototype pollution
								</span>{" "}
								— writing to a shared prototype so unrelated objects inherit
								attacker-controlled properties.
							</p>
						</div>
					),
				}}
			/>

			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				transition={{ delay: 0.2, duration: 0.4 }}
				className="space-y-12"
			>
				<PrototypeChainDemo />
				<NewOperatorDemo />
				<ClassVsPrototypeDemo />
				<ThisBindingDemo />
				<LostThisDemo />
				<PrototypePollutionDemo />
			</motion.div>
		</div>
	);
}
