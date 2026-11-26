import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { HeaderList } from "./HeaderList";
import { PAGE_ORIGIN, readableResponseHeaders } from "./preflight";

const RESPONSE_HEADERS = [
	{ name: "Content-Type", value: "application/json" },
	{ name: "X-Request-Id", value: "req_8f2c" },
	{ name: "ETag", value: "v42" },
];

const EXPOSE_VALUE = "X-Request-Id, ETag";

export function ExposedHeadersDemo() {
	const [exposes, setExposes] = useState(false);

	const { readable, hidden } = readableResponseHeaders(
		RESPONSE_HEADERS,
		exposes ? EXPOSE_VALUE : null,
	);
	const readableNames = new Set(
		readable.map((header) => header.name.toLowerCase()),
	);
	const corsHeaders = [
		{ name: "Access-Control-Allow-Origin", value: PAGE_ORIGIN },
		...(exposes
			? [{ name: "Access-Control-Expose-Headers", value: EXPOSE_VALUE }]
			: []),
	];

	return (
		<DemoSection
			title="Demo 5: Which response headers can JavaScript read?"
			description="The origin is already allowed, so toggle the expose header to see which response headers JavaScript may read."
		>
			<div className="space-y-5">
				<label className="flex items-start gap-2 text-sm text-zinc-300">
					<input
						type="checkbox"
						name="exposeHeaders"
						checked={exposes}
						onChange={(event) => setExposes(event.target.checked)}
						className="mt-0.5 h-4 w-4 accent-rose-500"
					/>
					<span>
						Add{" "}
						<span className="font-mono text-xs text-rose-200">
							Access-Control-Expose-Headers
						</span>{" "}
						for X-Request-Id and ETag
					</span>
				</label>

				<div className="grid gap-3 md:grid-cols-2">
					<HeaderList
						title="Response headers on the wire"
						headers={RESPONSE_HEADERS}
					/>
					<HeaderList title="CORS response headers" headers={corsHeaders} />
				</div>

				<div>
					<div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
						<p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
							What JavaScript gets
						</p>
						<p className="text-xs text-zinc-400">
							{readable.length} of {RESPONSE_HEADERS.length} readable ·{" "}
							{hidden.length} hidden
						</p>
					</div>
					<div className="divide-y divide-zinc-800 rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-1">
						{RESPONSE_HEADERS.map((header) => {
							const canRead = readableNames.has(header.name.toLowerCase());
							return (
								<div key={header.name} className="flex flex-col gap-1 py-2">
									<code className="break-all text-[11px] text-zinc-300">
										{`response.headers.get("${header.name.toLowerCase()}")`}
									</code>
									<span
										className={`text-xs font-medium ${
											canRead ? "text-emerald-300" : "text-red-300"
										}`}
									>
										{canRead ? JSON.stringify(header.value) : "null"}
										<span className="ml-2 text-[10px] uppercase tracking-wider text-zinc-500">
											{canRead ? "readable" : "hidden"}
										</span>
									</span>
								</div>
							);
						})}
					</div>
				</div>

				<p className="text-xs text-zinc-400">
					A safelisted response header is one JavaScript can read without extra
					permission. Content-Type is on that list, while X-Request-Id and ETag
					stay hidden until the server names them.
				</p>

				<div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm">
					<p className="font-semibold text-rose-300">What to notice</p>
					<p className="mt-1 text-zinc-300">
						A header can be present on the response and still be invisible to
						JavaScript. Safelisted response headers are readable by default.
						Every other header needs an entry in Access-Control-Expose-Headers.
					</p>
				</div>
			</div>
		</DemoSection>
	);
}
