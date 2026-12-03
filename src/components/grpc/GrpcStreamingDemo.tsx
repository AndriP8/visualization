import { useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import {
	buildStreamingPlan,
	STREAMING_MODES,
	type StreamingMode,
} from "./streaming";

const SERVICE_CODE = `service Pricing {
  // unary: one request, one response
  rpc GetPrice(PriceRequest) returns (Price);

  // server streaming: one request, many responses
  rpc WatchPrices(PriceRequest) returns (stream Price);

  // client streaming: many requests, one response
  rpc UploadTicks(stream Tick) returns (Summary);

  // bidirectional: both sides stream
  rpc Trade(stream Order) returns (stream Fill);
}`;

export function GrpcStreamingDemo() {
	const [mode, setMode] = useState<StreamingMode>("server");
	const [messageCount, setMessageCount] = useState(3);
	const [visibleCount, setVisibleCount] = useState(1);

	const plan = buildStreamingPlan(mode, messageCount);
	const shown = visibleCount;
	const atEnd = shown >= plan.steps.length;

	const selectMode = (next: StreamingMode) => {
		setMode(next);
		setVisibleCount(1);
	};

	const advance = () => {
		setVisibleCount(atEnd ? 1 : shown + 1);
	};

	return (
		<DemoSection
			title="Demo 3: The four streaming modes"
			description="gRPC calls move messages in one or both directions over a single HTTP/2 stream. Pick a mode and step through the message order."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap gap-2">
					{STREAMING_MODES.map((item) => (
						<button
							key={item.id}
							type="button"
							onClick={() => selectMode(item.id)}
							className={`rounded-lg border px-3 py-2 text-left text-sm font-semibold transition-colors ${
								mode === item.id
									? "border-teal-500/40 bg-teal-500/15 text-teal-200"
									: "border-zinc-700 bg-zinc-800 text-zinc-400 hover:border-zinc-600"
							}`}
						>
							<span className="block">{item.label}</span>
							<span className="block text-[11px] font-normal opacity-70">
								{item.shape}
							</span>
						</button>
					))}
				</div>

				<label className="block rounded-lg border border-zinc-800 bg-zinc-950/40 p-4 text-sm text-zinc-300">
					<span className="font-medium">
						{match(mode)
							.with("unary", () => "Unary is fixed at one message each way")
							.with("server", () => `Server messages: ${messageCount}`)
							.with("client", () => `Client messages: ${messageCount}`)
							.with("bidi", () => `Messages each way: ${messageCount}`)
							.exhaustive()}
					</span>
					<input
						type="range"
						min="1"
						max="5"
						value={messageCount}
						disabled={mode === "unary"}
						aria-label="Messages in the stream"
						onChange={(event) => {
							setMessageCount(Number(event.target.value));
							setVisibleCount(1);
						}}
						className="mt-3 w-full accent-teal-400 disabled:opacity-40"
					/>
					<span className="mt-1 block text-xs text-zinc-500">
						The count changes how many messages one side sends. It does not
						change the mode.
					</span>
				</label>

				<div className="grid gap-4 lg:grid-cols-3">
					<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
						<p className="text-xs uppercase tracking-wider text-zinc-500">
							Requests
						</p>
						<p className="mt-1 font-mono text-2xl text-teal-300">
							{plan.requestCount}
						</p>
						<p className="text-xs text-zinc-400">client → server</p>
					</div>
					<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
						<p className="text-xs uppercase tracking-wider text-zinc-500">
							Responses
						</p>
						<p className="mt-1 font-mono text-2xl text-sky-300">
							{plan.responseCount}
						</p>
						<p className="text-xs text-zinc-400">server → client</p>
					</div>
					<div className="rounded-xl border border-teal-500/30 bg-teal-500/5 p-4">
						<p className="text-xs uppercase tracking-wider text-teal-400">
							When it fits
						</p>
						<p className="mt-1 text-sm text-zinc-200">{plan.fit}</p>
					</div>
				</div>

				<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h4 className="text-sm font-semibold text-zinc-300">
							Message flow
						</h4>
						<button
							type="button"
							onClick={advance}
							className="rounded-lg bg-zinc-700 px-3 py-1.5 text-xs font-semibold text-zinc-50 transition-colors hover:bg-zinc-600"
						>
							{atEnd ? "Replay flow" : "Next message"}
						</button>
					</div>
					<ul className="mt-3 space-y-2" aria-label="Stream messages">
						{plan.steps.map((step, index) => {
							const revealed = index < shown;
							return (
								<li
									key={step.id}
									className={`flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-xs transition-opacity ${
										step.direction === "request"
											? "border-teal-500/30 bg-teal-500/5"
											: "border-sky-500/30 bg-sky-500/5"
									} ${revealed ? "opacity-100" : "opacity-30"}`}
								>
									<span
										className={`w-12 shrink-0 rounded px-1.5 py-0.5 text-center font-mono text-[10px] ${
											step.direction === "request"
												? "bg-teal-500/15 text-teal-300"
												: "bg-sky-500/15 text-sky-300"
										}`}
									>
										{step.direction === "request" ? "C → S" : "S → C"}
									</span>
									<span className="font-mono text-zinc-200">{step.label}</span>
									<span className="ml-auto text-[10px] uppercase tracking-wider text-zinc-500">
										{revealed ? "sent" : "waiting"}
									</span>
								</li>
							);
						})}
					</ul>
					{mode === "bidi" && (
						<p className="mt-2 text-xs text-zinc-500">
							One possible interleaving. Bidirectional streams do not take
							turns; either side can send at any time.
						</p>
					)}
				</div>

				<div className="grid gap-4 lg:grid-cols-2">
					<div className="min-w-0">
						<ShikiCode
							language="proto"
							code={SERVICE_CODE}
							showLineNumbers={false}
							className="text-[11px] sm:text-xs"
						/>
					</div>
					<div className="space-y-3">
						<div className="rounded-lg border border-zinc-800 bg-zinc-950/40 p-4">
							<h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
								The trade-off
							</h4>
							<p className="mt-2 text-sm text-zinc-300">{plan.tradeoff}</p>
						</div>
						<div className="rounded-lg border border-teal-500/20 bg-teal-500/5 p-4 text-sm text-zinc-300">
							<span className="font-semibold text-teal-300">
								What to notice:{" "}
							</span>
							Streaming is still one HTTP/2 request and one response, not a
							WebSocket. The direction of the arrows decides which side can send
							more than one message.
						</div>
					</div>
				</div>
			</div>
		</DemoSection>
	);
}
