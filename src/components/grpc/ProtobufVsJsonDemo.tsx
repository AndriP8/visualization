import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import {
	compareWireSizes,
	DEMO_FIELDS,
	fieldRows,
	JSON_PARSE_STEPS,
	PROTOBUF_PARSE_STEPS,
	ROLES_FIELD,
	toJsonPayload,
	toProtoSchema,
} from "./protobuf";

export function ProtobufVsJsonDemo() {
	const [includeRoles, setIncludeRoles] = useState(true);
	const fields = includeRoles ? [...DEMO_FIELDS, ROLES_FIELD] : DEMO_FIELDS;
	const comparison = compareWireSizes(fields);
	const rows = fieldRows(fields);
	const json = JSON.stringify(JSON.parse(toJsonPayload(fields)), null, 2);
	const proto = toProtoSchema(fields);
	const jsonBarWidth = 100;
	const protoBarWidth = Math.max(
		4,
		Math.round((comparison.protobufBytes / comparison.jsonBytes) * 100),
	);

	return (
		<DemoSection
			title="Demo 1: JSON vs Protobuf on the wire"
			description="The same User message in both formats. JSON sends field names as text; Protobuf sends a tag per field and uses the shared schema to recover the name."
		>
			<div className="space-y-6">
				<label className="flex cursor-pointer items-start gap-3 rounded-lg border border-zinc-800 bg-zinc-950/40 p-4 text-sm text-zinc-300">
					<input
						type="checkbox"
						checked={includeRoles}
						onChange={(event) => setIncludeRoles(event.target.checked)}
						className="mt-0.5 h-4 w-4 accent-teal-400"
					/>
					<span>
						<span className="font-medium">
							Include the repeated roles field (2 values)
						</span>
						<span className="mt-1 block text-xs text-zinc-500">
							A repeated string field sends the tag once per element in
							Protobuf. JSON sends one key and a quoted string per element.
						</span>
					</span>
				</label>

				<div className="grid items-start gap-4 lg:grid-cols-2">
					<div className="min-w-0 rounded-xl border border-zinc-700 bg-zinc-950/40 p-4">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<h4 className="text-sm font-semibold text-zinc-200">
								JSON — UTF-8 text
							</h4>
							<span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-mono text-amber-300">
								{comparison.jsonBytes} bytes
							</span>
						</div>
						<div className="mt-3">
							<ShikiCode
								language="json"
								code={json}
								showLineNumbers={false}
								className="text-[11px] sm:text-xs"
							/>
						</div>
						<p className="mt-3 text-xs text-zinc-400">
							Names such as <code className="text-amber-300">"email"</code>{" "}
							appear in the message, along with quotes, braces, and commas.
						</p>
						<div className="mt-4">
							<p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
								Parse steps
							</p>
							<ol className="mt-2 space-y-2">
								{JSON_PARSE_STEPS.map((step, index) => (
									<li key={step.label} className="flex gap-2 text-xs">
										<span className="font-mono text-amber-400">
											{index + 1}
										</span>
										<span className="text-zinc-400">
											<span className="font-medium text-zinc-300">
												{step.label}.
											</span>{" "}
											{step.detail}
										</span>
									</li>
								))}
							</ol>
						</div>
					</div>

					<div className="min-w-0 rounded-xl border border-teal-500/30 bg-teal-500/5 p-4">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<h4 className="text-sm font-semibold text-zinc-200">
								Protobuf — schema + tags
							</h4>
							<span className="rounded-full bg-teal-500/15 px-2.5 py-0.5 text-xs font-mono text-teal-300">
								{comparison.protobufBytes} bytes
							</span>
						</div>
						<div className="mt-3">
							<ShikiCode
								language="proto"
								code={proto}
								showLineNumbers={false}
								className="text-[11px] sm:text-xs"
							/>
						</div>
						<div className="mt-3">
							<p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
								Schema maps tags to names
							</p>
							<div className="mt-2 flex flex-wrap gap-1.5">
								{fields.map((field) => (
									<span
										key={field.tag}
										className="rounded-md border border-teal-500/30 bg-zinc-900 px-2 py-1 font-mono text-xs text-teal-200"
									>
										tag {field.tag} → {field.name}
									</span>
								))}
							</div>
							<p className="mt-2 text-xs text-zinc-400">
								Only the tag and value are sent. The field name lives in the
								schema and in generated code.
							</p>
						</div>
						<div className="mt-4">
							<p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
								Parse steps
							</p>
							<ol className="mt-2 space-y-2">
								{PROTOBUF_PARSE_STEPS.map((step, index) => (
									<li key={step.label} className="flex gap-2 text-xs">
										<span className="font-mono text-teal-400">{index + 1}</span>
										<span className="text-zinc-400">
											<span className="font-medium text-zinc-300">
												{step.label}.
											</span>{" "}
											{step.detail}
										</span>
									</li>
								))}
							</ol>
						</div>
					</div>
				</div>

				<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h4 className="text-sm font-semibold text-zinc-300">
							Bytes on the wire
						</h4>
						<span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs text-emerald-300">
							{comparison.percentSmaller}% smaller with Protobuf
						</span>
					</div>
					<div className="mt-4 space-y-3">
						<div>
							<div className="flex justify-between text-xs">
								<span className="text-amber-300">JSON</span>
								<span className="font-mono text-zinc-400">
									{comparison.jsonBytes} B
								</span>
							</div>
							<div className="mt-1 h-3 rounded-full bg-zinc-800">
								<div
									className="h-full rounded-full bg-amber-400/80"
									style={{ width: `${jsonBarWidth}%` }}
								/>
							</div>
						</div>
						<div>
							<div className="flex justify-between text-xs">
								<span className="text-teal-300">Protobuf</span>
								<span className="font-mono text-zinc-400">
									{comparison.protobufBytes} B
								</span>
							</div>
							<div className="mt-1 h-3 rounded-full bg-zinc-800">
								<div
									className="h-full rounded-full bg-teal-400/80"
									style={{ width: `${protoBarWidth}%` }}
								/>
							</div>
						</div>
					</div>
				</div>

				<div className="overflow-x-auto rounded-xl border border-zinc-800">
					<table className="w-full text-left text-xs">
						<thead className="bg-zinc-900 text-zinc-400">
							<tr>
								<th className="px-3 py-2 font-medium">Field</th>
								<th className="px-3 py-2 font-medium">JSON sends</th>
								<th className="px-3 py-2 font-medium">Protobuf sends</th>
								<th className="px-3 py-2 text-right font-medium">
									Proto bytes
								</th>
							</tr>
						</thead>
						<tbody className="divide-y divide-zinc-800 text-zinc-300">
							{rows.map((row) => (
								<tr key={row.tag}>
									<td className="px-3 py-2 font-mono">{row.name}</td>
									<td className="px-3 py-2 font-mono text-amber-200/80">
										{row.jsonOnWire}
									</td>
									<td className="px-3 py-2 font-mono text-teal-200">
										tag {row.tag}
									</td>
									<td className="px-3 py-2 text-right font-mono text-zinc-400">
										{row.protobufBytes}
									</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>

				<div className="rounded-lg border border-teal-500/20 bg-teal-500/5 p-4 text-sm text-zinc-300">
					<span className="font-semibold text-teal-300">What to notice: </span>
					JSON repeats names and syntax on every message. Protobuf sends tag 3,
					a one-byte length, and 15 value bytes for email (17 total); the schema
					maps tag 3 back to <code className="text-teal-200">email</code>. The
					trade-off is that a reader without the schema cannot interpret the
					bytes.
				</div>
			</div>
		</DemoSection>
	);
}
