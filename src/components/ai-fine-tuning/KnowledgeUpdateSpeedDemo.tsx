import { motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";

type Method = "rag" | "fine-tuning";
type UpdateState = "idle" | "processing" | "complete";

export function KnowledgeUpdateSpeedDemo() {
	const [method, setMethod] = useState<Method>("rag");
	const [status, setStatus] = useState<UpdateState>("idle");
	const [activeStep, setActiveStep] = useState(0);
	const timers = useRef<number[]>([]);

	useEffect(
		() => () => {
			timers.current.forEach(window.clearTimeout);
		},
		[],
	);

	const clearTimers = () => {
		timers.current.forEach(window.clearTimeout);
		timers.current = [];
	};

	const reset = (nextMethod: Method) => {
		clearTimers();
		setMethod(nextMethod);
		setStatus("idle");
		setActiveStep(0);
	};

	const update = () => {
		clearTimers();
		setStatus("processing");
		setActiveStep(0);
		const duration = method === "rag" ? 650 : 1800;
		timers.current.push(
			window.setTimeout(() => setActiveStep(1), duration / 3),
			window.setTimeout(() => setActiveStep(2), (duration * 2) / 3),
			window.setTimeout(() => setStatus("complete"), duration),
		);
	};

	const details = match({ method, status })
		.with({ method: "rag", status: "processing" }, () => [
			"Chunk document",
			"Embed new fact",
			"Upsert vector index",
		])
		.with({ method: "fine-tuning", status: "processing" }, () => [
			"Prepare examples",
			"Train adapter weights",
			"Publish model version",
		])
		.with({ status: "complete" }, () => [
			"Update finished",
			"Query the updated system",
			"Validate with a test query",
		])
		.otherwise(() => [
			"New fact is not indexed",
			"Existing model still answers",
			"Trigger an update to compare",
		]);

	return (
		<DemoSection
			title="Demo 1: Knowledge Update Speed"
			description="RAG changes the retrieval index at runtime; fine-tuning trains, evaluates, and rolls out a new model version. The time-to-update difference is the key trade-off for changing facts. Animation timings are compressed — the metrics below show realistic order-of-magnitude ranges."
		>
			<div className="space-y-5">
				<div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
					{(["rag", "fine-tuning"] as const).map((option) => (
						<button
							key={option}
							type="button"
							onClick={() => reset(option)}
							className={`rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${
								method === option
									? option === "rag"
										? "border-cyan-500/60 bg-cyan-500/10 text-cyan-200"
										: "border-amber-500/60 bg-amber-500/10 text-amber-200"
									: "border-zinc-700 text-zinc-400 hover:border-zinc-500"
							}`}
						>
							<div className="font-medium">
								{option === "rag" ? "Update via RAG" : "Update via fine-tuning"}
							</div>
							<div className="mt-0.5 text-[11px] text-zinc-500">
								{option === "rag"
									? "Change the index; keep weights fixed."
									: "Train and publish a new model version."}
							</div>
						</button>
					))}
				</div>

				<div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
					<div className="rounded-lg border border-zinc-800 bg-zinc-950 p-4">
						<div className="mb-3 text-[10px] uppercase tracking-wider text-zinc-500">
							New fact
						</div>
						<div className="rounded-lg border border-zinc-800 bg-zinc-900 p-3 font-mono text-sm text-zinc-200">
							The CEO of Acme is Jane Doe.
						</div>
						<button
							type="button"
							onClick={update}
							disabled={status !== "idle"}
							className="mt-4 w-full rounded-lg border border-violet-500/30 bg-violet-500/10 px-3 py-2 text-sm text-violet-300 transition-colors hover:bg-violet-500/20 disabled:opacity-50"
						>
							{status === "processing"
								? "Updating…"
								: status === "complete"
									? "Update complete"
									: "Trigger update"}
						</button>
						<div className="mt-4 space-y-2">
							{details.map((detail, index) => (
								<motion.div
									key={detail}
									initial={{ opacity: 0.35 }}
									animate={{
										opacity:
											status === "complete"
												? 1
												: status === "processing"
													? index <= activeStep
														? 1
														: 0.45
													: 0.45,
									}}
									className="flex items-center gap-2 text-xs text-zinc-400"
								>
									<span
										className={`h-1.5 w-1.5 rounded-full ${
											status === "complete"
												? "bg-emerald-400 text-on-accent"
												: status === "processing" && index === activeStep
													? "bg-cyan-400 animate-pulse text-on-accent"
													: "bg-zinc-700"
										}`}
									/>
									{detail}
								</motion.div>
							))}
						</div>
					</div>

					<div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
						<div className="mb-3 text-[10px] uppercase tracking-wider text-zinc-500">
							Query after update
						</div>
						<motion.div
							key={status}
							initial={{ opacity: 0, y: 8 }}
							animate={{ opacity: 1, y: 0 }}
							className={`min-h-28 rounded-lg border p-4 font-mono text-sm ${status === "complete" ? "border-emerald-500/20 bg-emerald-500/10 text-emerald-300" : "border-zinc-800 bg-zinc-950 text-zinc-500"}`}
						>
							{status === "complete"
								? "The CEO of Acme is Jane Doe."
								: "The system still returns the previous answer."}
						</motion.div>
					</div>
				</div>

				<div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
					<Metric
						label="Update path"
						value={method === "rag" ? "Index" : "Weights"}
					/>
					<Metric
						label="Freshness"
						value={status === "complete" ? "Current" : "Stale"}
					/>
					<Metric
						label="Typical update time"
						value={method === "rag" ? "Seconds–minutes" : "Hours–days"}
					/>
					<Metric
						label="Runtime context"
						value={method === "rag" ? "+1 chunk" : "None"}
					/>
				</div>

				<div className="rounded-lg border border-zinc-700/50 bg-zinc-800/30 p-3 text-xs text-zinc-400">
					<span className="font-medium text-cyan-300">Read the result:</span>{" "}
					RAG is naturally suited to facts that change. Fine-tuning is better
					suited to stable behavior, style, or task-specific patterns — and is
					not a reliable way to update a single fact, so the weights path above
					only illustrates the retraining pipeline. Real fine-tuning also needs
					evaluation and rollout.
				</div>
			</div>
		</DemoSection>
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
