import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { JoinStat, JoinTakeaway } from "./JoinTable";
import { EMPLOYEES, type JoinType, joinTypeRows, PROJECTS } from "./join";

const JOIN_TYPES: Array<{ id: JoinType; label: string; detail: string }> = [
	{ id: "inner", label: "INNER", detail: "Only matched pairs survive." },
	{
		id: "left",
		label: "LEFT",
		detail: "Every employee survives; a missing project is padded with NULL.",
	},
	{
		id: "right",
		label: "RIGHT",
		detail: "Every project survives; a missing employee is padded with NULL.",
	},
	{
		id: "full",
		label: "FULL OUTER",
		detail: "Every row from both sides survives; missing sides become NULL.",
	},
];

export function JoinTypesDemo() {
	const [type, setType] = useState<JoinType>("inner");
	const rows = joinTypeRows({ left: EMPLOYEES, right: PROJECTS, type });
	const leftById = new Map(EMPLOYEES.map((row) => [row.id, row]));
	const rightById = new Map(PROJECTS.map((row) => [row.id, row]));
	const selected =
		JOIN_TYPES.find((option) => option.id === type) ?? JOIN_TYPES[0];
	const matched = rows.filter(
		(row) => row.leftId !== null && row.rightId !== null,
	).length;
	const leftOnly = rows.filter((row) => row.rightId === null).length;
	const rightOnly = rows.filter((row) => row.leftId === null).length;

	return (
		<DemoSection
			title="Demo 4: Join Types"
			description="Run the same two tables through INNER, LEFT, RIGHT, and FULL OUTER joins. See which unmatched rows survive and where NULL padding appears."
		>
			<div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
				{JOIN_TYPES.map((option) => (
					<button
						key={option.id}
						type="button"
						aria-pressed={type === option.id}
						onClick={() => setType(option.id)}
						className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
							type === option.id
								? "border-emerald-500/40 bg-emerald-600/20 text-emerald-300"
								: "border-zinc-800 text-zinc-400 hover:text-zinc-200"
						}`}
					>
						{option.label}
					</button>
				))}
			</div>

			<p className="mb-4 text-xs text-zinc-400">{selected.detail}</p>

			<div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
				<JoinStat label="Result rows" value={rows.length} />
				<JoinStat label="Matched" value={matched} />
				<JoinStat label="Left-only" value={leftOnly} />
				<JoinStat label="Right-only" value={rightOnly} />
			</div>

			<div className="overflow-x-auto rounded-xl border border-zinc-800 bg-zinc-950/50">
				<table className="w-full text-left text-xs">
					<thead className="text-[10px] uppercase tracking-wide text-zinc-500">
						<tr>
							<th className="w-12 px-2 py-2 font-medium">dept</th>
							<th className="px-2 py-2 font-medium">employee</th>
							<th className="px-2 py-2 font-medium">project</th>
						</tr>
					</thead>
					<tbody>
						{rows.map((row) => (
							<tr
								key={`${row.key}-${row.leftId}-${row.rightId}`}
								className="border-t border-zinc-800/60"
							>
								<td className="px-2 py-1.5 font-mono text-[10px] text-zinc-500">
									{row.key}
								</td>
								<td
									className={`px-2 py-1.5 ${
										row.leftId === null
											? "italic text-amber-300/80"
											: "text-zinc-300"
									}`}
								>
									{row.leftId === null
										? "NULL"
										: (leftById.get(row.leftId)?.label ?? "?")}
								</td>
								<td
									className={`px-2 py-1.5 ${
										row.rightId === null
											? "italic text-amber-300/80"
											: "text-zinc-300"
									}`}
								>
									{row.rightId === null
										? "NULL"
										: (rightById.get(row.rightId)?.label ?? "?")}
								</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
			<p className="mt-2 text-[10px] text-zinc-500">
				NULL means the join kept an unmatched row and filled the missing side.
			</p>

			<JoinTakeaway>
				INNER keeps the 8 matched pairs. LEFT keeps every employee, so Di gets a
				NULL project. RIGHT keeps every project, so Echo gets a NULL employee.
				FULL keeps both. The join type decides which rows survive; nested loop,
				hash, and merge join decide how the matches are found.
			</JoinTakeaway>
		</DemoSection>
	);
}
