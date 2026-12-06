export type NegotiationMode = "naive" | "perfect";

export type NegotiationPeerState =
	| "stable"
	| "have-local-offer"
	| "have-remote-offer";

export type NegotiationTone =
	| "offer"
	| "answer"
	| "warn"
	| "error"
	| "success"
	| "info";

export interface NegotiationEvent {
	actor: "A" | "B" | "signaling";
	text: string;
	tone: NegotiationTone;
}

export interface NegotiationStep {
	label: string;
	stateA: NegotiationPeerState;
	stateB: NegotiationPeerState;
	events: NegotiationEvent[];
	note: string;
}

export const NEGOTIATION_STEPS: Record<NegotiationMode, NegotiationStep[]> = {
	naive: [
		{
			label: "Both peers add a track",
			stateA: "stable",
			stateB: "stable",
			events: [
				{ actor: "A", text: "onnegotiationneeded fires", tone: "info" },
				{ actor: "B", text: "onnegotiationneeded fires", tone: "info" },
			],
			note: "Either side can start renegotiation. That is the setup for glare.",
		},
		{
			label: "Both create offers",
			stateA: "have-local-offer",
			stateB: "have-local-offer",
			events: [
				{
					actor: "A",
					text: "createOffer() → setLocalDescription()",
					tone: "offer",
				},
				{
					actor: "B",
					text: "createOffer() → setLocalDescription()",
					tone: "offer",
				},
			],
			note: "Two offers are now outstanding at the same time.",
		},
		{
			label: "Offers cross signaling",
			stateA: "have-local-offer",
			stateB: "have-local-offer",
			events: [
				{ actor: "signaling", text: "A's offer arrives at B", tone: "info" },
				{ actor: "signaling", text: "B's offer arrives at A", tone: "info" },
			],
			note: "Each peer receives an offer while it already has a local offer.",
		},
		{
			label: "Naive handler applies both",
			stateA: "have-remote-offer",
			stateB: "have-remote-offer",
			events: [
				{
					actor: "A",
					text: "setRemoteDescription(B's offer) — implicit rollback",
					tone: "warn",
				},
				{
					actor: "B",
					text: "setRemoteDescription(A's offer) — implicit rollback",
					tone: "warn",
				},
				{
					actor: "signaling",
					text: "both local offers were rolled back",
					tone: "warn",
				},
			],
			note: "Both local offers are discarded. Each peer now answers the other's offer instead of its own.",
		},
		{
			label: "Both send answers",
			stateA: "stable",
			stateB: "stable",
			events: [
				{
					actor: "A",
					text: "createAnswer() → setLocalDescription()",
					tone: "answer",
				},
				{
					actor: "B",
					text: "createAnswer() → setLocalDescription()",
					tone: "answer",
				},
				{
					actor: "signaling",
					text: "two answers cross in flight",
					tone: "info",
				},
			],
			note: "Both peers are stable again, but each has an answer in flight that the other cannot apply.",
		},
		{
			label: "Answers are rejected",
			stateA: "stable",
			stateB: "stable",
			events: [
				{
					actor: "A",
					text: "setRemoteDescription(B's answer) → InvalidStateError",
					tone: "error",
				},
				{
					actor: "B",
					text: "setRemoteDescription(A's answer) → InvalidStateError",
					tone: "error",
				},
				{
					actor: "signaling",
					text: "both answers rejected; the session is out of sync",
					tone: "warn",
				},
			],
			note: "The naive handler has no tie-break. Both crossed answers are invalid — you need a role.",
		},
	],
	perfect: [
		{
			label: "Both peers add a track",
			stateA: "stable",
			stateB: "stable",
			events: [
				{
					actor: "A",
					text: "impolite role assigned",
					tone: "info",
				},
				{
					actor: "B",
					text: "polite role assigned",
					tone: "info",
				},
				{ actor: "A", text: "onnegotiationneeded fires", tone: "info" },
				{ actor: "B", text: "onnegotiationneeded fires", tone: "info" },
			],
			note: "Both sides can initiate. The only extra rule is which peer yields during a collision.",
		},
		{
			label: "Both create offers",
			stateA: "have-local-offer",
			stateB: "have-local-offer",
			events: [
				{
					actor: "A",
					text: "createOffer() → setLocalDescription()",
					tone: "offer",
				},
				{
					actor: "B",
					text: "createOffer() → setLocalDescription()",
					tone: "offer",
				},
			],
			note: "Two offers are now outstanding at the same time.",
		},
		{
			label: "Offers cross signaling",
			stateA: "have-local-offer",
			stateB: "have-local-offer",
			events: [
				{ actor: "signaling", text: "A's offer arrives at B", tone: "info" },
				{ actor: "signaling", text: "B's offer arrives at A", tone: "info" },
			],
			note: "Each peer receives an offer while it already has a local offer.",
		},
		{
			label: "Break the tie",
			stateA: "have-local-offer",
			stateB: "have-remote-offer",
			events: [
				{
					actor: "A",
					text: "impolite: ignoreOffer = true",
					tone: "warn",
				},
				{
					actor: "B",
					text: "polite: implicit rollback in setRemoteDescription",
					tone: "success",
				},
				{
					actor: "B",
					text: "setRemoteDescription(A's offer)",
					tone: "answer",
				},
			],
			note: "A's offer wins. B discarded its own offer and accepted A's.",
		},
		{
			label: "Answer and converge",
			stateA: "stable",
			stateB: "stable",
			events: [
				{
					actor: "B",
					text: "createAnswer() → setLocalDescription()",
					tone: "answer",
				},
				{ actor: "signaling", text: "answer B → A", tone: "info" },
				{
					actor: "A",
					text: "setRemoteDescription(answer)",
					tone: "success",
				},
				{
					actor: "signaling",
					text: "both peers stable",
					tone: "success",
				},
			],
			note: "No deadlock. B's rolled-back track can trigger onnegotiationneeded again after stable.",
		},
	],
};
