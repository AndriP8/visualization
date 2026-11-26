import { motion } from "motion/react";
import type { ReactNode } from "react";
import type { JoinMatch, JoinRow } from "./join";

export type RowVisual = "idle" | "active" | "matched" | "done" | "dimmed";

const ROW_STYLES: Record<RowVisual, string> = {
	idle: "border-zinc-800 bg-zinc-900/60 text-zinc-300",
	active: "border-amber-500/60 bg-amber-500/10 text-amber-200",
	matched: "border-emerald-500/50 bg-emerald-500/10 text-emerald-200",
	done: "border-teal-500/30 bg-teal-500/5 text-teal-200/80",
	dimmed: "border-zinc-800/60 bg-zinc-950/40 text-zinc-600",
};

const ROW_LABELS: Record<RowVisual, string> = {
	idle: "",
	active: "now",
	matched: "match",
	done: "read",
	dimmed: "",
};

interface JoinTableProps {
	title: string;
	rows: readonly JoinRow[];
	states?: readonly RowVisual[];
	markers?: readonly (string | null | undefined)[];
	caption?: string;
}

export function JoinTable({
	title,
	rows,
	states,
	markers,
	caption,
}: JoinTableProps) {
	return (
		<div className="min-w-0 rounded-xl border border-zinc-800 bg-zinc-950/50 p-3">
			<div className="flex items-baseline justify-between gap-2 mb-2">
				<h4 className="text-sm font-semibold text-zinc-200">{title}</h4>
				<span className="text-[10px] font-mono text-zinc-500">
					{rows.length} rows
				</span>
			</div>
			<div className="space-y-1">
				{rows.map((row, index) => {
					const visual = states?.[index] ?? "idle";
					const marker = markers?.[index];
					return (
						<motion.div
							layout
							key={row.id}
							className={`flex min-w-0 items-center gap-2 rounded-md border px-2 py-1.5 text-xs transition-colors ${ROW_STYLES[visual]}`}
						>
							<span className="w-7 shrink-0 font-mono text-[10px] text-zinc-500">
								{row.key}
							</span>
							<span className="shrink-0 font-medium">{row.label}</span>
							<span className="min-w-0 flex-1 truncate text-[10px] text-zinc-500">
								{row.detail}
							</span>
							{marker && (
								<span className="shrink-0 rounded border border-amber-500/40 bg-amber-500/10 px-1 font-mono text-[9px] text-amber-300">
									{marker}
								</span>
							)}
							<span className="w-8 shrink-0 text-right text-[9px] uppercase tracking-wide opacity-80">
								{ROW_LABELS[visual]}
							</span>
						</motion.div>
					);
				})}
			</div>
			{caption && <p className="mt-2 text-[10px] text-zinc-500">{caption}</p>}
		</div>
	);
}

interface JoinResultListProps {
	matches: readonly JoinMatch[];
	left: readonly JoinRow[];
	right: readonly JoinRow[];
}

export function JoinResultList({ matches, left, right }: JoinResultListProps) {
	const leftById = new Map(left.map((row) => [row.id, row]));
	const rightById = new Map(right.map((row) => [row.id, row]));
	const ordered = [...matches].sort(
		(a, b) => a.leftId - b.leftId || a.rightId - b.rightId,
	);

	return (
		<div className="min-w-0 rounded-xl border border-zinc-800 bg-zinc-950/50 p-3">
			<div className="flex items-center justify-between gap-2 mb-2">
				<h4 className="text-sm font-semibold text-zinc-200">Result rows</h4>
				<span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-300">
					{matches.length} {matches.length === 1 ? "row" : "rows"}
				</span>
			</div>
			{matches.length === 0 ? (
				<p className="text-xs text-zinc-500">No matched rows yet.</p>
			) : (
				<div className="flex flex-wrap gap-1.5">
					{ordered.map((match) => (
						<motion.span
							layout
							key={`${match.leftId}-${match.rightId}`}
							className="inline-flex items-center gap-1 rounded-md border border-zinc-700/60 bg-zinc-800/60 px-1.5 py-1 text-[10px] text-zinc-300"
						>
							<span className="font-mono text-emerald-400/80">{match.key}</span>
							{leftById.get(match.leftId)?.label ?? "?"}
							<span className="text-zinc-600">↔</span>
							{rightById.get(match.rightId)?.label ?? "?"}
						</motion.span>
					))}
				</div>
			)}
		</div>
	);
}

export function JoinStat({
	label,
	value,
	hint,
}: {
	label: string;
	value: string | number;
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

export function JoinTakeaway({ children }: { children: ReactNode }) {
	return (
		<div className="mt-4 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs leading-relaxed text-zinc-300">
			<span className="font-semibold text-emerald-300">What to notice: </span>
			{children}
		</div>
	);
}

export const formatRows = (value: number) => value.toLocaleString("en-US");
