import type { ButtonHTMLAttributes, ReactNode } from "react";

type Tone = "indigo" | "sky" | "rose" | "emerald" | "zinc";

const BUTTON_TONES: Record<Tone, string> = {
	indigo: "bg-indigo-600 text-on-accent hover:bg-indigo-500",
	sky: "bg-sky-600 text-on-accent hover:bg-sky-500",
	rose: "bg-rose-600 text-on-accent hover:bg-rose-500",
	emerald: "bg-emerald-600 text-on-accent hover:bg-emerald-500",
	zinc: "bg-zinc-700 text-zinc-50 hover:bg-zinc-600",
};

interface DemoButtonProps
	extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "className"> {
	tone?: Tone;
}

export function DemoButton({
	tone = "zinc",
	type = "button",
	...props
}: DemoButtonProps) {
	return (
		<button
			type={type}
			{...props}
			className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500 ${BUTTON_TONES[tone]}`}
		/>
	);
}

interface ChoiceButtonProps {
	active: boolean;
	onClick: () => void;
	children: ReactNode;
}

export function ChoiceButton({ active, onClick, children }: ChoiceButtonProps) {
	return (
		<button
			type="button"
			aria-pressed={active}
			onClick={onClick}
			className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
				active
					? "border-indigo-500/40 bg-indigo-500/15 text-indigo-200"
					: "border-zinc-700 bg-zinc-800 text-zinc-400 hover:text-zinc-200"
			}`}
		>
			{children}
		</button>
	);
}

interface TakeawayProps {
	children: ReactNode;
	tone?: "indigo" | "rose" | "emerald" | "sky";
}

const TAKEAWAY_TONES = {
	indigo: "border-indigo-500/20 bg-indigo-500/5 text-indigo-200",
	rose: "border-rose-500/30 bg-rose-500/10 text-rose-200",
	emerald: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
	sky: "border-sky-500/20 bg-sky-500/5 text-sky-200",
} as const;

export function Takeaway({ children, tone = "indigo" }: TakeawayProps) {
	return (
		<div
			className={`rounded-lg border p-4 text-sm text-zinc-300 ${TAKEAWAY_TONES[tone]}`}
		>
			<span className="font-semibold">What to notice: </span>
			{children}
		</div>
	);
}

interface StatProps {
	label: string;
	value: string;
	detail?: string;
}

export function Stat({ label, value, detail }: StatProps) {
	return (
		<div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-3">
			<p className="text-xs text-zinc-500">{label}</p>
			<p className="mt-1 break-words font-mono text-lg font-semibold text-zinc-50">
				{value}
			</p>
			{detail && <p className="mt-1 text-xs text-zinc-500">{detail}</p>}
		</div>
	);
}

interface BrowserBarProps {
	url: string;
	label: string;
	status?: string;
}

export function BrowserBar({ url, label, status }: BrowserBarProps) {
	return (
		<div className="rounded-xl border border-zinc-700 bg-zinc-950/70 p-3">
			<div className="flex items-center gap-1.5 border-b border-zinc-800 pb-2">
				<span className="h-2.5 w-2.5 rounded-full bg-rose-500/70" />
				<span className="h-2.5 w-2.5 rounded-full bg-amber-500/70" />
				<span className="h-2.5 w-2.5 rounded-full bg-emerald-500/70" />
				<span className="ml-2 text-xs text-zinc-500">app.example</span>
				{status && (
					<span className="ml-auto text-xs text-zinc-500">{status}</span>
				)}
			</div>
			<output
				aria-label={label}
				className="mt-2 block truncate rounded-md bg-zinc-900 px-3 py-2 font-mono text-sm text-indigo-200"
			>
				{url}
			</output>
		</div>
	);
}
