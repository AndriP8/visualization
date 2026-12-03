export type Strategy = "CSR" | "SSR" | "SSG" | "ISR" | "Streaming SSR";

export const STRATEGY_COLORS: Record<Strategy, string> = {
	CSR: "var(--color-red-400)", // red-400
	SSR: "var(--color-amber-400)", // amber-400
	SSG: "var(--color-green-400)", // green-400
	ISR: "var(--color-cyan-400)", // cyan-400
	"Streaming SSR": "var(--color-violet-400)", // violet-400
};

export const ALL_STRATEGIES: Strategy[] = [
	"CSR",
	"SSR",
	"SSG",
	"ISR",
	"Streaming SSR",
];
