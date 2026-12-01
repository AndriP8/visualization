import { useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import {
	buildGrpcFrames,
	type GrpcFrame,
	type GrpcStatus,
	type GrpcTransport,
} from "./streaming";

const BROWSER_CODE = `// Generated gRPC-Web client in the browser
const client = new PriceServiceClient("/grpc-web");
const stream = client.watchPrices(new PriceRequest());

stream.on("data", (price) => render(price));
stream.on("status", (status) => {
  // The proxy put this status in the response body.
  // Native gRPC would send it in HTTP/2 trailers.
  showStatus(status.code, status.details);
});`;

function frameStyle(kind: GrpcFrame["kind"]): string {
	return match(kind)
		.with("HEADERS", () => "border-sky-500/30 bg-sky-500/5")
		.with("DATA", () => "border-teal-500/30 bg-teal-500/5")
		.with("TRAILERS", () => "border-amber-500/40 bg-amber-500/10")
		.exhaustive();
}

function frameBadge(kind: GrpcFrame["kind"]): string {
	return match(kind)
		.with("HEADERS", () => "bg-sky-500/15 text-sky-300")
		.with("DATA", () => "bg-teal-500/15 text-teal-300")
		.with("TRAILERS", () => "bg-amber-500/15 text-amber-300")
		.exhaustive();
}

function FrameCard({ frame }: { frame: GrpcFrame }) {
	return (
		<div className={`rounded-lg border p-3 ${frameStyle(frame.kind)}`}>
			<div className="flex flex-wrap items-center justify-between gap-2">
				<span
					className={`rounded px-2 py-0.5 font-mono text-[10px] font-semibold ${frameBadge(
						frame.kind,
					)}`}
				>
					{frame.kind}
				</span>
				<span className="text-[11px] text-zinc-400">{frame.title}</span>
			</div>
			<ul className="mt-2 space-y-1">
				{frame.lines.map((line) => (
					<li
						key={line}
						className="break-words font-mono text-[11px] text-zinc-300"
					>
						{line}
					</li>
				))}
			</ul>
		</div>
	);
}

export function GrpcOverHttp2Demo() {
	const [transport, setTransport] = useState<GrpcTransport>("native");
	const [status, setStatus] = useState<GrpcStatus>("ok");
	const [trailersOnly, setTrailersOnly] = useState(false);
	const flow = buildGrpcFrames({
		transport,
		status,
		responseCount: 2,
		trailersOnly,
	});

	return (
		<DemoSection
			title="Demo 5: gRPC over HTTP/2, and gRPC-Web"
			description="gRPC uses HTTP/2 headers, length-prefixed data frames, and trailers for the final status. Browser APIs hide those trailers, which is why browsers use a gRPC-Web proxy."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap gap-2">
					<button
						type="button"
						onClick={() => setTransport("native")}
						className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
							transport === "native"
								? "border-teal-500/40 bg-teal-500/15 text-teal-200"
								: "border-zinc-700 bg-zinc-800 text-zinc-400 hover:border-zinc-600"
						}`}
					>
						Native gRPC (HTTP/2)
					</button>
					<button
						type="button"
						onClick={() => setTransport("web")}
						className={`rounded-lg border px-3 py-2 text-sm font-semibold transition-colors ${
							transport === "web"
								? "border-teal-500/40 bg-teal-500/15 text-teal-200"
								: "border-zinc-700 bg-zinc-800 text-zinc-400 hover:border-zinc-600"
						}`}
					>
						gRPC-Web (browser)
					</button>
				</div>

				<div className="flex flex-wrap items-center gap-2">
					<span className="text-xs text-zinc-400">Call result:</span>
					<button
						type="button"
						onClick={() => setStatus("ok")}
						className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
							status === "ok"
								? "border-emerald-500/40 bg-emerald-500/15 text-emerald-200"
								: "border-zinc-700 bg-zinc-800 text-zinc-400 hover:border-zinc-600"
						}`}
					>
						OK
					</button>
					<button
						type="button"
						onClick={() => setStatus("deadline-exceeded")}
						className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
							status === "deadline-exceeded"
								? "border-rose-500/40 bg-rose-500/15 text-rose-200"
								: "border-zinc-700 bg-zinc-800 text-zinc-400 hover:border-zinc-600"
						}`}
					>
						Deadline exceeded
					</button>
					<label className="flex items-center gap-2 rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-1.5 text-xs text-zinc-300">
						<input
							type="checkbox"
							checked={trailersOnly}
							onChange={(event) => setTrailersOnly(event.target.checked)}
							className="h-4 w-4 accent-teal-400"
						/>
						Trailers-only response (status in headers)
					</label>
				</div>

				{transport === "web" ? (
					<div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 px-4 py-3 text-xs text-amber-100">
						<span className="font-semibold">Browser</span>
						<span className="text-zinc-500">→</span>
						<span className="font-semibold">gRPC-Web proxy</span>
						<span className="text-zinc-500">→</span>
						<span className="font-semibold">gRPC service</span>
						<span className="ml-auto text-amber-200/80">
							The proxy translates the browser's HTTP request into native gRPC
							over HTTP/2.
						</span>
					</div>
				) : null}

				<div className="grid gap-4 lg:grid-cols-2">
					<div className="space-y-3">
						<h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
							Client → Server
						</h4>
						{flow.request.map((frame) => (
							<FrameCard key={frame.id} frame={frame} />
						))}
					</div>
					<div className="space-y-3">
						<h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
							Server → Client
						</h4>
						{flow.response.map((frame) => (
							<FrameCard key={frame.id} frame={frame} />
						))}
					</div>
				</div>

				<div
					className={`rounded-lg border px-4 py-3 text-sm ${
						flow.browserCanReadStatus
							? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
							: "border-rose-500/30 bg-rose-500/10 text-rose-200"
					}`}
				>
					<span className="font-semibold">
						{flow.browserCanReadStatus
							? "The browser can read the status. "
							: "The browser cannot read the status. "}
					</span>
					<span className="text-zinc-300">
						{flow.browserCanReadStatus
							? trailersOnly
								? transport === "web"
									? "gRPC-Web puts a trailers-only status in the HTTP headers. The browser can read grpc-status only if CORS exposes that header."
									: "A native trailers-only response puts grpc-status in the initial HTTP/2 HEADERS frame, which fetch and XHR can read."
								: "gRPC-Web puts the trailer block in the response body, so fetch and XHR can read grpc-status."
							: "The real status is in HTTP/2 trailers. fetch and XHR expose response headers and body, but not trailers. The HTTP status stays 200 even when the call fails."}
					</span>
				</div>

				<div className="grid items-start gap-4 lg:grid-cols-2">
					<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
						<h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
							Why HTTP/2
						</h4>
						<ul className="mt-2 space-y-2 text-sm text-zinc-300">
							<li>
								<span className="text-teal-300">Streams</span> let one
								connection carry many concurrent calls without head-of-line
								blocking at the HTTP layer.
							</li>
							<li>
								<span className="text-teal-300">DATA frames</span> carry the
								length-prefixed message bytes inside the HTTP/2 stream: one
								compression byte and a 4-byte length before each message. Large
								messages can span several DATA frames.
							</li>
							<li>
								<span className="text-teal-300">Trailers</span> carry the final
								grpc-status after the body in a closing HEADERS frame, so the
								response can stream before the outcome is known.
							</li>
						</ul>
					</div>

					<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
						<h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
							Why gRPC-Web
						</h4>
						<p className="mt-2 text-sm text-zinc-300">
							Browsers do not expose HTTP/2 trailers to JavaScript, and they do
							not let application code control HTTP/2 framing. A gRPC-Web proxy
							translates the browser request to native gRPC and writes the
							trailer block into the response body. A trailers-only failure puts
							grpc-status in the response headers instead; CORS must expose that
							header.
						</p>
						<p className="mt-2 text-sm text-zinc-400">
							Standard gRPC-Web supports unary and server streaming. Client and
							bidirectional streaming need a different transport.
						</p>
					</div>
				</div>

				<div className="grid items-start gap-4 lg:grid-cols-2">
					<div className="min-w-0">
						<ShikiCode
							language="javascript"
							code={BROWSER_CODE}
							showLineNumbers={false}
							className="text-[11px] sm:text-xs"
						/>
					</div>
					<div className="rounded-lg border border-teal-500/20 bg-teal-500/5 p-4 text-sm text-zinc-300">
						<span className="font-semibold text-teal-300">
							What to notice:{" "}
						</span>
						Switch the call result to "Deadline exceeded". A normal response
						keeps HTTP status 200 and reports grpc-status 4 in the trailer. A
						trailers-only failure reports it in the headers instead. That
						separation is why a browser needs gRPC-Web.
					</div>
				</div>
			</div>
		</DemoSection>
	);
}
