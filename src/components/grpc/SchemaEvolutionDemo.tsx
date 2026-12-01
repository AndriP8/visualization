import { useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import {
	BASE_SCHEMA,
	evaluateSchemaChange,
	type SchemaChangeId,
} from "./protobuf";

const CHANGES: { id: SchemaChangeId; label: string }[] = [
	{ id: "add", label: "Add phone = 6" },
	{ id: "remove-reserved", label: "Remove email, reserve 3" },
	{ id: "reuse-tag", label: "Reuse tag 3 for phone" },
];

export function SchemaEvolutionDemo() {
	const [change, setChange] = useState<SchemaChangeId>("add");
	const result = evaluateSchemaChange(change);

	const verdict = match(result.verdict)
		.with("compatible", () => ({
			icon: "✅",
			label: "Compatible",
			className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
		}))
		.with("breaking", () => ({
			icon: "⛔",
			label: "Breaking",
			className: "border-rose-500/40 bg-rose-500/10 text-rose-200",
		}))
		.exhaustive();

	const schema = match(result.id)
		.with(
			"add",
			() => `message User {
  int64 id = 1;
  string name = 2;
  string email = 3;
  bool active = 4;
  string phone = 6;
}`,
		)
		.with(
			"remove-reserved",
			() => `message User {
  reserved 3;
  reserved "email";

  int64 id = 1;
  string name = 2;
  bool active = 4;
}`,
		)
		.with(
			"reuse-tag",
			() => `message User {
  int64 id = 1;
  string name = 2;
  string phone = 3;
  bool active = 4;
}`,
		)
		.exhaustive();

	return (
		<DemoSection
			title="Demo 2: Schema evolution"
			description="A field tag is the number that identifies a field on the wire. Add, remove, and reuse tags to see which changes old and new clients can survive."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap gap-2">
					{CHANGES.map((item) => (
						<button
							key={item.id}
							type="button"
							onClick={() => setChange(item.id)}
							className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
								change === item.id
									? "border-teal-500/40 bg-teal-500/15 text-teal-200"
									: "border-zinc-700 bg-zinc-800 text-zinc-400 hover:border-zinc-600"
							}`}
						>
							{item.label}
						</button>
					))}
				</div>

				<output
					className={`flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3 text-sm ${verdict.className}`}
				>
					<span className="text-base">{verdict.icon}</span>
					<span className="font-semibold">{verdict.label}</span>
					<span className="text-zinc-300">{result.summary}</span>
				</output>

				<div className="grid gap-4 lg:grid-cols-2">
					<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
						<div className="flex items-center justify-between gap-2">
							<h4 className="text-sm font-semibold text-zinc-300">
								Old schema (v1)
							</h4>
							<span className="text-xs text-zinc-500">deployed clients</span>
						</div>
						<div className="mt-3 flex flex-wrap gap-1.5">
							{BASE_SCHEMA.fields.map((field) => (
								<span
									key={field.tag}
									className="rounded-md border border-zinc-700 bg-zinc-800 px-2 py-1 font-mono text-xs text-zinc-300"
								>
									{field.tag} → {field.name}
								</span>
							))}
						</div>
					</div>

					<div className="rounded-xl border border-teal-500/30 bg-teal-500/5 p-4">
						<div className="flex items-center justify-between gap-2">
							<h4 className="text-sm font-semibold text-zinc-300">
								New schema (v2)
							</h4>
							<span className="text-xs text-teal-300">rolling deploy</span>
						</div>
						<div className="mt-3 flex flex-wrap gap-1.5">
							{result.nextSchema.fields.map((field) => (
								<span
									key={field.tag}
									className="rounded-md border border-teal-500/30 bg-zinc-900 px-2 py-1 font-mono text-xs text-teal-200"
								>
									{field.tag} → {field.name}
								</span>
							))}
							{result.nextSchema.reserved.map((tag) => (
								<span
									key={tag}
									className="rounded-md border border-amber-500/40 bg-amber-500/10 px-2 py-1 font-mono text-xs text-amber-200"
								>
									{tag} reserved
								</span>
							))}
						</div>
					</div>
				</div>

				<div className="grid gap-4 lg:grid-cols-2">
					<div className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-4">
						<h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
							Old client → new schema
						</h4>
						<p className="mt-2 text-sm text-zinc-300">{result.oldToNew}</p>
					</div>
					<div className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-4">
						<h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
							New client → old schema
						</h4>
						<p className="mt-2 text-sm text-zinc-300">{result.newToOld}</p>
					</div>
				</div>

				<div className="overflow-hidden rounded-xl border border-zinc-800">
					<div className="border-b border-zinc-800 bg-zinc-900 px-3 py-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
						Tag by tag
					</div>
					<div className="divide-y divide-zinc-800">
						{result.tagRows.map((row) => (
							<div
								key={row.tag}
								className={`flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2 text-xs ${match(
									row.tone,
								)
									.with("same", () => "bg-zinc-950/40 text-zinc-400")
									.with("ignored", () => "bg-amber-500/5 text-amber-100")
									.with("danger", () => "bg-rose-500/10 text-rose-100")
									.exhaustive()}`}
							>
								<span className="font-mono font-semibold">tag {row.tag}</span>
								<span className="font-mono">
									{row.oldName ?? "—"} → {row.newName ?? "—"}
								</span>
								<span className="text-zinc-400">{row.note}</span>
							</div>
						))}
					</div>
				</div>

				<div className="min-w-0">
					<ShikiCode
						language="proto"
						code={schema}
						showLineNumbers={false}
						className="text-[11px] sm:text-xs"
					/>
				</div>

				<div className="rounded-lg border border-teal-500/20 bg-teal-500/5 p-4 text-sm text-zinc-300">
					<span className="font-semibold text-teal-300">What to notice: </span>
					Unknown tags are skipped, so adding a field is safe. Removing a field
					is wire-compatible too; reserve its tag and name so a later field
					cannot reuse them. If the tag is reused, old bytes still parse but
					decode as the wrong thing.
				</div>
			</div>
		</DemoSection>
	);
}
