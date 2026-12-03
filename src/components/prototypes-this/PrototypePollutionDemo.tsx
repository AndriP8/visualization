import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import {
	POLLUTION_GUARDS,
	type PollutionGuard,
	type PollutionPayloadId,
	simulateMerge,
	UNTRUSTED_PAYLOADS,
} from "./prototypeLookup";

const buttonBase =
	"rounded-lg border px-3 py-2 text-sm font-semibold transition-colors";

export function PrototypePollutionDemo() {
	const [payloadId, setPayloadId] = useState<PollutionPayloadId>("proto-key");
	const [guard, setGuard] = useState<PollutionGuard>("none");

	const payload =
		UNTRUSTED_PAYLOADS.find((item) => item.id === payloadId) ??
		UNTRUSTED_PAYLOADS[0];
	const guardOption =
		POLLUTION_GUARDS.find((item) => item.id === guard) ?? POLLUTION_GUARDS[0];
	const result = simulateMerge(payload, guard);
	const polluted = result.victimIsAdmin !== null;

	return (
		<DemoSection
			title="Demo 6: Prototype pollution"
			description="An attacker sends JSON with a dangerous key, and a careless merge writes into the shared prototype so an unrelated object inherits isAdmin."
		>
			<div className="space-y-5">
				<div className="grid gap-4 lg:grid-cols-2">
					<fieldset className="m-0 min-w-0 border-0 p-0">
						<legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
							Untrusted JSON
						</legend>
						<div className="flex flex-wrap gap-2">
							{UNTRUSTED_PAYLOADS.map((item) => (
								<button
									key={item.id}
									type="button"
									aria-pressed={payloadId === item.id}
									onClick={() => setPayloadId(item.id)}
									className={`${buttonBase} ${
										payloadId === item.id
											? "border-amber-500/60 bg-amber-500/15 text-amber-200"
											: "border-zinc-700 bg-zinc-800 text-zinc-300 hover:border-zinc-600"
									}`}
								>
									{item.label}
								</button>
							))}
						</div>
					</fieldset>

					<fieldset className="m-0 min-w-0 border-0 p-0">
						<legend className="mb-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
							Merge guard
						</legend>
						<div className="flex flex-wrap gap-2">
							{POLLUTION_GUARDS.map((item) => (
								<button
									key={item.id}
									type="button"
									aria-pressed={guard === item.id}
									onClick={() => setGuard(item.id)}
									className={`${buttonBase} ${
										guard === item.id
											? "border-amber-500/60 bg-amber-500/15 text-amber-200"
											: "border-zinc-700 bg-zinc-800 text-zinc-300 hover:border-zinc-600"
									}`}
								>
									{item.label}
								</button>
							))}
						</div>
					</fieldset>
				</div>

				<ShikiCode
					language="json"
					code={payload.json}
					showLineNumbers={false}
				/>

				<p className="text-xs text-zinc-500">{guardOption.description}</p>

				<div className="grid gap-4 lg:grid-cols-2">
					<div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<p className="text-sm font-semibold text-zinc-50">
								Shared Object.prototype
							</p>
							<span className="rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-zinc-400">
								simulated
							</span>
						</div>
						<p className="mt-1 text-xs text-zinc-500">
							Every plain object inherits from this one shared object.
						</p>
						<div className="mt-3 flex flex-wrap gap-1.5">
							{Object.keys(result.sharedPrototype).length === 0 ? (
								<span className="text-xs text-zinc-600">
									No properties added.
								</span>
							) : (
								Object.entries(result.sharedPrototype).map(([key, value]) => (
									<span
										key={key}
										className="rounded border border-red-500/40 bg-red-500/10 px-1.5 py-0.5 font-mono text-[11px] text-red-200"
									>
										{key}: {value}
									</span>
								))
							)}
						</div>
					</div>

					<div className="rounded-lg border border-zinc-800 bg-zinc-900 p-4">
						<div className="flex flex-wrap items-center justify-between gap-2">
							<p className="text-sm font-semibold text-zinc-50">
								Unrelated object: victim = {"{}"}
							</p>
							<span className="rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 text-[10px] uppercase tracking-wide text-zinc-400">
								target: {result.targetPrototype}
							</span>
						</div>
						<p className="mt-1 text-xs text-zinc-500">
							victim is a separate object. It never received the attacker's
							payload directly.
						</p>

						<div className="mt-3 space-y-2">
							<div>
								<p className="text-[10px] uppercase tracking-wide text-zinc-500">
									Own properties
								</p>
								<div className="mt-1 flex flex-wrap gap-1.5">
									{Object.entries(result.victimOwn).length === 0 ? (
										<span className="text-xs text-zinc-600">none</span>
									) : (
										Object.entries(result.victimOwn).map(([key, value]) => (
											<span
												key={key}
												className="rounded border border-zinc-700 bg-zinc-800 px-1.5 py-0.5 font-mono text-[11px] text-zinc-300"
											>
												{key}: {value}
											</span>
										))
									)}
								</div>
							</div>
							<div>
								<p className="text-[10px] uppercase tracking-wide text-zinc-500">
									Inherited properties
								</p>
								<div className="mt-1 flex flex-wrap gap-1.5">
									{Object.entries(result.victimInherited).length === 0 ? (
										<span className="text-xs text-zinc-600">none</span>
									) : (
										Object.entries(result.victimInherited).map(
											([key, value]) => (
												<span
													key={key}
													className="rounded border border-red-500/40 bg-red-500/10 px-1.5 py-0.5 font-mono text-[11px] text-red-200"
												>
													{key}: {value}
													<span className="ml-1 text-[10px] uppercase text-red-300">
														inherited
													</span>
												</span>
											),
										)
									)}
								</div>
							</div>
							<p className="border-t border-zinc-800 pt-2 font-mono text-xs text-zinc-300">
								victim.isAdmin ={" "}
								<span
									className={
										polluted ? "font-semibold text-red-300" : "text-zinc-500"
									}
								>
									{result.victimIsAdmin ?? "undefined"}
								</span>
							</p>
						</div>
					</div>
				</div>

				{result.rejectedKeys.length > 0 && (
					<div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm text-emerald-200">
						Rejected dangerous keys:{" "}
						<span className="font-mono">{result.rejectedKeys.join(", ")}</span>
					</div>
				)}

				<output
					aria-live="polite"
					className={`block rounded-lg border p-3 text-sm ${
						polluted
							? "border-red-500/40 bg-red-500/10 text-red-200"
							: "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
					}`}
				>
					<span className="font-semibold">
						{polluted ? "Polluted. " : "Safe. "}
					</span>
					{result.verdict}
				</output>

				<p className="text-xs text-zinc-500">
					This demo simulates the merge. It never modifies the page's real{" "}
					<code>Object.prototype</code>.
				</p>

				<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3">
					<p className="text-xs font-semibold text-zinc-200">What to notice</p>
					<ul className="mt-1 space-y-1 text-xs text-zinc-400">
						<li>
							Prototype pollution is writing to a shared prototype so unrelated
							objects inherit attacker-controlled properties.
						</li>
						<li>
							<code>__proto__</code> and <code>constructor.prototype</code> are
							the usual paths into that shared object. Treat both as dangerous
							keys in untrusted input.
						</li>
						<li>
							Reject dangerous keys, and merge into{" "}
							<code>Object.create(null)</code> when the data does not need
							inherited methods.
						</li>
					</ul>
				</div>
			</div>
		</DemoSection>
	);
}
