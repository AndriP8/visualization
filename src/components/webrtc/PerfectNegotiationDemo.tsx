import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import {
	NEGOTIATION_STEPS,
	type NegotiationMode,
	type NegotiationPeerState,
	type NegotiationTone,
} from "./perfect-negotiation";

const TONE_CLASS: Record<NegotiationTone, string> = {
	offer: "text-sky-300",
	answer: "text-teal-300",
	warn: "text-amber-300",
	error: "text-rose-300",
	success: "text-emerald-300",
	info: "text-zinc-400",
};

function stateStyle(state: NegotiationPeerState) {
	return match(state)
		.with(
			"stable",
			() => "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
		)
		.with(
			"have-local-offer",
			() => "border-sky-500/40 bg-sky-500/10 text-sky-300",
		)
		.with(
			"have-remote-offer",
			() => "border-teal-500/40 bg-teal-500/10 text-teal-300",
		)
		.exhaustive();
}

export function PerfectNegotiationDemo() {
	const [mode, setMode] = useState<NegotiationMode>("naive");
	const [stepIndex, setStepIndex] = useState(0);
	const steps = NEGOTIATION_STEPS[mode];
	const step = steps[stepIndex];
	const isDone = stepIndex === steps.length - 1;
	const events = steps.slice(0, stepIndex + 1).flatMap((item) => item.events);
	const isNaiveFailure = mode === "naive" && stepIndex === steps.length - 1;
	const calloutTone =
		mode === "naive"
			? isNaiveFailure
				? "border-rose-500/30 bg-rose-500/5 text-rose-100"
				: "border-amber-500/30 bg-amber-500/5 text-amber-100"
			: "border-emerald-500/30 bg-emerald-500/5 text-emerald-100";

	const setNegotiationMode = (next: NegotiationMode) => {
		setMode(next);
		setStepIndex(0);
	};

	return (
		<DemoSection
			title="Demo 5: Glare & Perfect Negotiation"
			description="Both peers can start renegotiation at any time. Step through the same collision with a naive handler and with the polite/impolite pattern."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<div className="flex flex-wrap gap-2">
						{(["naive", "perfect"] as const).map((option) => (
							<button
								key={option}
								type="button"
								onClick={() => setNegotiationMode(option)}
								className={`px-3 py-2 rounded text-xs font-medium transition-colors ${
									mode === option
										? option === "naive"
											? "bg-rose-500/20 text-rose-200 border border-rose-500/40"
											: "bg-emerald-500/20 text-emerald-200 border border-emerald-500/40"
										: "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 border border-transparent"
								}`}
							>
								{option === "naive" ? "Naive handler" : "Perfect negotiation"}
							</button>
						))}
					</div>
					<div className="flex gap-2">
						<button
							type="button"
							onClick={() =>
								setStepIndex((current) =>
									Math.min(current + 1, steps.length - 1),
								)
							}
							disabled={isDone}
							className="px-4 py-2 bg-cyan-500 hover:bg-cyan-600 disabled:bg-zinc-700 disabled:text-zinc-500 rounded text-sm font-medium transition-colors text-on-accent"
						>
							Step →
						</button>
						<button
							type="button"
							onClick={() => setStepIndex(0)}
							className="px-4 py-2 bg-zinc-700 hover:bg-zinc-600 rounded text-sm font-medium transition-colors text-zinc-50"
						>
							Reset
						</button>
					</div>
				</div>

				<div className="flex flex-wrap items-center justify-between gap-2">
					<p className="text-sm text-zinc-300 font-medium">
						{stepIndex + 1}/{steps.length}. {step.label}
					</p>
					<p className="text-[11px] text-zinc-500">
						{mode === "naive"
							? "No collision handling"
							: "One polite peer, one impolite peer"}
					</p>
				</div>

				<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
					{(["A", "B"] as const).map((peer) => {
						const state = peer === "A" ? step.stateA : step.stateB;
						const role =
							mode === "perfect"
								? peer === "A"
									? "impolite"
									: "polite"
								: null;
						const palette =
							peer === "A"
								? {
										container: "border-sky-500/40",
										title: "text-sky-300",
										dot: "bg-sky-400 text-on-accent",
									}
								: {
										container: "border-teal-500/40",
										title: "text-teal-300",
										dot: "bg-teal-400 text-on-accent",
									};
						return (
							<motion.div
								key={`${mode}-${peer}`}
								animate={{ scale: isNaiveFailure ? 1.01 : 1 }}
								className={`bg-zinc-900 border ${palette.container} rounded-lg p-5`}
							>
								<div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-3">
									<div
										className={`w-3 h-3 rounded-full ${palette.dot} animate-pulse`}
									/>
									<h4 className={`text-base font-semibold ${palette.title}`}>
										Peer {peer}
									</h4>
									{role && (
										<span
											className={`ml-auto text-[10px] uppercase tracking-wide px-2 py-0.5 rounded border ${
												role === "polite"
													? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
													: "border-amber-500/30 bg-amber-500/10 text-amber-300"
											}`}
										>
											{role}
										</span>
									)}
									{!role && (
										<span className="ml-auto text-[10px] uppercase tracking-wide text-zinc-500">
											signalingState
										</span>
									)}
								</div>
								<code
									className={`block text-xs px-2 py-1 rounded border ${stateStyle(state)}`}
								>
									{state}
								</code>
							</motion.div>
						);
					})}
				</div>

				<div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
					<div className="bg-zinc-900 border border-zinc-800 rounded-lg p-4">
						<h5 className="text-xs font-semibold text-zinc-300 mb-3">
							Event log
						</h5>
						<div className="space-y-1 font-mono text-[11px] min-h-[120px]">
							<AnimatePresence initial={false}>
								{events.map((event) => (
									<motion.div
										key={`${mode}-${event.actor}-${event.tone}-${event.text}`}
										initial={{ opacity: 0, x: -4 }}
										animate={{ opacity: 1, x: 0 }}
										className="flex gap-2"
									>
										<span
											className={`w-14 shrink-0 ${
												event.actor === "A"
													? "text-sky-300"
													: event.actor === "B"
														? "text-teal-300"
														: "text-amber-300"
											}`}
										>
											{event.actor}
										</span>
										<span className={TONE_CLASS[event.tone]}>{event.text}</span>
									</motion.div>
								))}
							</AnimatePresence>
						</div>
					</div>

					<div
						className={`rounded-lg border p-4 text-xs leading-relaxed ${calloutTone}`}
					>
						<p>
							<strong
								className={
									mode === "naive"
										? isNaiveFailure
											? "text-rose-300"
											: "text-amber-300"
										: "text-emerald-300"
								}
							>
								{mode === "naive"
									? isNaiveFailure
										? "Failure:"
										: "Naive handler:"
									: "Rule:"}
							</strong>{" "}
							{step.note}
						</p>
						{mode === "perfect" && (
							<div className="mt-3 space-y-2 text-emerald-100/80">
								<p>
									<strong className="text-emerald-300">Polite peer:</strong>{" "}
									rolls back its local offer and accepts the remote offer.
								</p>
								<p>
									<strong className="text-emerald-300">Impolite peer:</strong>{" "}
									ignores the remote offer while its own offer is outstanding.
								</p>
							</div>
						)}
					</div>
				</div>

				<div className="bg-amber-500/5 border border-amber-500/30 rounded-lg p-4 text-xs text-amber-100">
					<strong className="text-amber-300">
						Why not one fixed initiator?
					</strong>{" "}
					That works for the first handshake, but later changes — screen share,
					camera switch, audio toggle — can start on either side. The peer that
					makes the change gets <code>onnegotiationneeded</code>; if both sides
					change at the same time, both create offers. Perfect negotiation makes
					that collision deterministic instead of hoping the timing never
					overlaps.
				</div>

				<ShikiCode
					language="javascript"
					code={`const polite = localId < remoteId; // exactly one side is true
let makingOffer = false;
let ignoreOffer = false;
let isSettingRemoteAnswerPending = false;

pc.onnegotiationneeded = async () => {
  try {
    makingOffer = true;
    await pc.setLocalDescription();
    signaling.send({ description: pc.localDescription });
  } finally {
    makingOffer = false;
  }
};

signaling.on("description", async (description) => {
  const readyForOffer =
    !makingOffer &&
    (pc.signalingState === "stable" || isSettingRemoteAnswerPending);
  const offerCollision =
    description.type === "offer" && !readyForOffer;

  ignoreOffer = !polite && offerCollision;
  if (ignoreOffer) return;

  isSettingRemoteAnswerPending = description.type === "answer";
  await pc.setRemoteDescription(description);
  isSettingRemoteAnswerPending = false;

  if (description.type === "offer") {
    await pc.setLocalDescription();
    signaling.send({ description: pc.localDescription });
  }
});`}
					className="text-xs"
				/>
			</div>
		</DemoSection>
	);
}
