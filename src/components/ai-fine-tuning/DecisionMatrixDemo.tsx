import { motion } from "motion/react";
import { useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";

export function DecisionMatrixDemo() {
	const [dataChanges, setDataChanges] = useState(false);
	const [privateData, setPrivateData] = useState(false);
	const [needsBehavior, setNeedsBehavior] = useState(false);
	const [costPressure, setCostPressure] = useState(false);

	const retrievalNeeded = dataChanges || privateData;
	const trainingCandidate = needsBehavior || costPressure;

	const recommendation = match({
		retrievalNeeded,
		needsBehavior,
		costPressure,
	})
		.with({ retrievalNeeded: true, needsBehavior: true }, () => ({
			name: "Hybrid",
			color: "text-emerald-300",
			reason:
				"Retrieve fresh or permissioned facts at runtime and adapt behavior around them.",
		}))
		.with({ retrievalNeeded: true, costPressure: true }, () => ({
			name: "Hybrid",
			color: "text-emerald-300",
			reason:
				"Keep facts and access control in retrieval; use fine-tuning or distillation for cost/latency.",
		}))
		.with({ retrievalNeeded: true }, () => ({
			name: "RAG",
			color: "text-cyan-300",
			reason:
				"Retrieve current, permissioned facts without retraining the model.",
		}))
		.with({ needsBehavior: true, costPressure: true }, () => ({
			name: "Fine-tuning",
			color: "text-violet-300",
			reason:
				"Teach stable behavior and reduce per-request cost or latency after evals justify it.",
		}))
		.with({ needsBehavior: true }, () => ({
			name: "Prompting first",
			color: "text-amber-300",
			reason:
				"Use prompting and structured outputs; fine-tune only if evals show a repeatable gap.",
		}))
		.with({ costPressure: true }, () => ({
			name: "Fine-tune or distill",
			color: "text-violet-300",
			reason:
				"Use distillation or fine-tuning to cut cost or latency only after evals show the gain.",
		}))
		.otherwise(() => ({
			name: "Base model",
			color: "text-zinc-200",
			reason:
				"Start with prompting; add complexity only when the evals show a gap.",
		}));

	return (
		<DemoSection
			title="Demo 3: Choose the Right Adaptation"
			description="Answer four product questions and see whether the problem is about changing knowledge, access control, learned behavior, or cost/latency."
		>
			<div className="space-y-5">
				<div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
					<ChoiceCard
						active={dataChanges}
						label="Does the knowledge change frequently?"
						detail="Live documentation, inventory, user records"
						onClick={() => setDataChanges((value) => !value)}
						accent="cyan"
					/>
					<ChoiceCard
						active={privateData}
						label="Is the data private or permission-scoped?"
						detail="Per-user records, access-controlled documents"
						onClick={() => setPrivateData((value) => !value)}
						accent="cyan"
					/>
					<ChoiceCard
						active={needsBehavior}
						label="Do you need stable style, format, or a specialized task?"
						detail="Brand voice, complex output shape, domain workflow"
						onClick={() => setNeedsBehavior((value) => !value)}
						accent="violet"
					/>
					<ChoiceCard
						active={costPressure}
						label="Are latency or token cost the bottleneck at high volume?"
						detail="High QPS, strict p95 latency, tight budget"
						onClick={() => setCostPressure((value) => !value)}
						accent="violet"
					/>
				</div>

				<motion.div
					key={recommendation.name}
					initial={{ opacity: 0, y: 8 }}
					animate={{ opacity: 1, y: 0 }}
					className="rounded-lg border border-zinc-800 bg-zinc-950 p-5 text-center"
				>
					<div className="text-[10px] uppercase tracking-wider text-zinc-500">
						Recommendation
					</div>
					<div
						className={`mt-2 font-mono text-2xl font-semibold ${recommendation.color}`}
					>
						{recommendation.name}
					</div>
					<p className="mx-auto mt-2 max-w-xl text-sm text-zinc-400">
						{recommendation.reason}
					</p>
				</motion.div>

				<div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
					<Metric label="Changing facts" value={dataChanges ? "Yes" : "No"} />
					<Metric label="Private / scoped" value={privateData ? "Yes" : "No"} />
					<Metric
						label="Stable behavior"
						value={needsBehavior ? "Yes" : "No"}
					/>
					<Metric
						label="Cost / latency pressure"
						value={costPressure ? "Yes" : "No"}
					/>
					<Metric label="Index needed" value={retrievalNeeded ? "Yes" : "No"} />
					<Metric
						label="Training needed"
						value={trainingCandidate ? "Maybe" : "No"}
					/>
				</div>

				<div className="rounded-lg border border-zinc-700/50 bg-zinc-800/30 p-3 text-xs text-zinc-400">
					<span className="font-medium text-emerald-300">Rule of thumb:</span>{" "}
					use RAG for fresh or access-controlled facts, fine-tuning for stable
					behavior where evals justify it, and both when the application needs
					both properties. For a JSON shape alone, try structured outputs or
					constrained decoding before fine-tuning.
				</div>
			</div>
		</DemoSection>
	);
}

function ChoiceCard({
	active,
	label,
	detail,
	onClick,
	accent,
}: {
	active: boolean;
	label: string;
	detail: string;
	onClick: () => void;
	accent: "cyan" | "violet";
}) {
	const classes = active
		? accent === "cyan"
			? "border-cyan-500/60 bg-cyan-500/10"
			: "border-violet-500/60 bg-violet-500/10"
		: "border-zinc-700 bg-zinc-900";
	return (
		<button
			type="button"
			onClick={onClick}
			className={`rounded-lg border p-4 text-left transition-colors hover:border-zinc-500 ${classes}`}
		>
			<div className="flex items-start justify-between gap-3">
				<div>
					<div className="text-sm font-medium text-zinc-200">{label}</div>
					<div className="mt-1 text-xs text-zinc-500">{detail}</div>
				</div>
				<span
					className={`mt-1 h-4 w-4 rounded border ${active ? (accent === "cyan" ? "border-cyan-400 bg-cyan-400 text-on-accent" : "border-violet-400 bg-violet-400 text-on-accent") : "border-zinc-600"} text-on-accent`}
				/>
			</div>
		</button>
	);
}

function Metric({ label, value }: { label: string; value: string }) {
	return (
		<div className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-2">
			<div className="text-[10px] uppercase tracking-wider text-zinc-500">
				{label}
			</div>
			<div className="font-mono text-lg font-semibold text-zinc-200">
				{value}
			</div>
		</div>
	);
}
