import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { HeaderList } from "./HeaderList";
import {
	buildRequestHeaders,
	type CorsPolicy,
	evaluateCorsResponse,
	PAGE_ORIGIN,
} from "./preflight";

type OriginMode = "wildcard" | "exact";

export function CredentialsTrapDemo() {
	const [credentials, setCredentials] = useState(false);
	const [originMode, setOriginMode] = useState<OriginMode>("wildcard");

	const policy: CorsPolicy = {
		allowOrigin: originMode === "wildcard" ? "*" : PAGE_ORIGIN,
		allowCredentials: credentials,
	};
	const evaluation = evaluateCorsResponse({
		requestOrigin: PAGE_ORIGIN,
		credentials,
		policy,
	});
	const requestHeaders = buildRequestHeaders({
		method: "GET",
		contentType: "text/plain",
		customHeader: false,
		credentials,
	});
	const wildcardWithCredentials = credentials && originMode === "wildcard";

	return (
		<DemoSection
			title="Demo 4: Why credentials break the wildcard"
			description="Send a cross-origin request to a server that answers with * or an exact origin, then turn credentials on and watch the wildcard fail."
		>
			<div className="space-y-5">
				<div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
					<label className="flex items-center gap-2 text-sm text-zinc-300">
						<input
							type="checkbox"
							name="credentials"
							checked={credentials}
							onChange={(event) => setCredentials(event.target.checked)}
							className="h-4 w-4 accent-rose-500"
						/>
						Send credentials (cookies)
					</label>

					<fieldset>
						<legend className="mb-1 text-xs font-semibold uppercase tracking-wider text-zinc-500">
							Server sends
						</legend>
						<div className="flex flex-wrap gap-2">
							<button
								type="button"
								onClick={() => setOriginMode("wildcard")}
								aria-pressed={originMode === "wildcard"}
								className={`rounded border px-3 py-1.5 text-sm font-medium transition-colors ${
									originMode === "wildcard"
										? "border-rose-500/60 bg-rose-500/20 text-rose-300"
										: "border-zinc-700 bg-zinc-800 text-zinc-300 hover:border-zinc-600"
								}`}
							>
								Wildcard *
							</button>
							<button
								type="button"
								onClick={() => setOriginMode("exact")}
								aria-pressed={originMode === "exact"}
								className={`rounded border px-3 py-1.5 text-sm font-medium transition-colors ${
									originMode === "exact"
										? "border-emerald-500/60 bg-emerald-500/20 text-emerald-300"
										: "border-zinc-700 bg-zinc-800 text-zinc-300 hover:border-zinc-600"
								}`}
							>
								Exact origin
							</button>
						</div>
					</fieldset>
				</div>

				<div className="grid gap-3 md:grid-cols-2">
					<HeaderList title="Request headers" headers={requestHeaders} />
					<HeaderList
						title="Server response headers"
						headers={evaluation.headers}
					/>
				</div>

				<div
					className={`rounded-lg border p-4 ${
						evaluation.readable
							? "border-emerald-500/40 bg-emerald-500/10"
							: "border-red-500/40 bg-red-500/10"
					}`}
				>
					<p
						className={`text-sm font-semibold ${
							evaluation.readable ? "text-emerald-300" : "text-red-300"
						}`}
					>
						{evaluation.readable
							? "Allowed — the page can read the response."
							: "Blocked — the browser hides the response from the page."}
					</p>
					<p className="mt-1 text-sm text-zinc-300">{evaluation.reason}</p>
				</div>

				{wildcardWithCredentials && (
					<div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm text-amber-200">
						The server tried to allow everyone with{" "}
						<span className="font-mono">*</span>. A credentialed response is
						specific to one user, so the browser will not accept a wildcard
						here, even when the server also sends{" "}
						<span className="font-mono">
							Access-Control-Allow-Credentials: true
						</span>
						.
					</div>
				)}

				<p className="text-xs text-zinc-400">
					When the server names an exact origin, it should also send{" "}
					<span className="font-mono text-zinc-300">Vary: Origin</span>. That
					tells shared caches the response headers differ per origin.
				</p>

				<div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm">
					<p className="font-semibold text-rose-300">What to notice</p>
					<p className="mt-1 text-zinc-300">
						<span className="font-mono text-rose-200">*</span> means anyone. A
						credentialed request carries a specific user's cookies, so the
						server must name the exact origin that is allowed to read the
						response.
					</p>
				</div>
			</div>
		</DemoSection>
	);
}
