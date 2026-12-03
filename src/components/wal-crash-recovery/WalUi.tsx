import type { ReactNode } from "react";
import type { WalRecord } from "./wal";

export type ChipTone = "normal" | "buffered" | "durable" | "lost" | "discarded";

const KIND_STYLES: Record<WalRecord["kind"], string> = {
	begin: "border-zinc-700 bg-zinc-800/70 text-zinc-300",
	update: "border-cyan-500/30 bg-cyan-500/10 text-cyan-200",
	commit: "border-emerald-500/40 bg-emerald-500/10 text-emerald-200",
};

const TONE_STYLES: Record<Exclude<ChipTone, "normal">, string> = {
	buffered: "border-amber-500/40 bg-amber-500/10 text-amber-200",
	durable: "border-emerald-500/40 bg-emerald-500/10 text-emerald-200",
	lost: "border-rose-500/30 bg-rose-500/5 text-rose-300/70 line-through",
	discarded: "border-rose-500/40 bg-rose-500/10 text-rose-200 line-through",
};

interface WalRecordChipProps {
	record: WalRecord;
	tone?: ChipTone;
	note?: string;
}

export function WalRecordChip({
	record,
	tone = "normal",
	note,
}: WalRecordChipProps) {
	return (
		<span
			className={`inline-flex max-w-full flex-wrap items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] ${
				tone === "normal" ? KIND_STYLES[record.kind] : TONE_STYLES[tone]
			}`}
		>
			<span className="font-mono opacity-60">LSN {record.lsn}</span>
			<span className="font-semibold">{record.kind}</span>
			{record.kind === "update" && (
				<span className="min-w-0 truncate font-mono">
					{record.key} = {record.value}
				</span>
			)}
			<span className="font-mono opacity-60">tx {record.txId}</span>
			{note && (
				<span className="rounded border border-zinc-600/60 bg-black/20 px-1 text-[9px] uppercase tracking-wide">
					{note}
				</span>
			)}
		</span>
	);
}

interface DemoButtonProps {
	children: ReactNode;
	onClick: () => void;
	disabled?: boolean;
	tone?: "neutral" | "primary" | "danger" | "selected";
	pressed?: boolean;
}

const BUTTON_STYLES: Record<NonNullable<DemoButtonProps["tone"]>, string> = {
	neutral: "bg-zinc-800 text-zinc-200 hover:bg-zinc-700",
	primary: "bg-emerald-600 text-on-accent hover:bg-emerald-500",
	danger: "bg-rose-600/80 text-on-accent hover:bg-rose-500",
	selected: "bg-cyan-600 text-on-accent ring-1 ring-cyan-300/40",
};

export function DemoButton({
	children,
	onClick,
	disabled,
	tone = "neutral",
	pressed,
}: DemoButtonProps) {
	return (
		<button
			type="button"
			onClick={onClick}
			disabled={disabled}
			aria-pressed={pressed}
			className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${BUTTON_STYLES[tone]}`}
		>
			{children}
		</button>
	);
}

export function Stat({
	label,
	value,
	hint,
}: {
	label: string;
	value: ReactNode;
	hint?: string;
}) {
	return (
		<div className="rounded-lg border border-zinc-800 bg-zinc-950/50 px-3 py-2">
			<p className="text-[10px] uppercase tracking-wide text-zinc-500">
				{label}
			</p>
			<p className="text-lg font-semibold text-zinc-100">{value}</p>
			{hint && <p className="text-[10px] text-zinc-500">{hint}</p>}
		</div>
	);
}

export function Takeaway({ children }: { children: ReactNode }) {
	return (
		<div className="mt-4 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs leading-relaxed text-zinc-300">
			<span className="font-semibold text-emerald-300">What to notice: </span>
			{children}
		</div>
	);
}
