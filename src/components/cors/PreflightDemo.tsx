import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { HeaderList } from "./HeaderList";
import {
	API_ORIGIN,
	buildPreflightRequestHeaders,
	buildPreflightResponseHeaders,
	buildRequestHeaders,
	CONTENT_TYPES,
	type CorsPolicy,
	decidePreflight,
	evaluateCorsResponse,
	type Method,
	PAGE_ORIGIN,
	type RequestOptions,
	requestHasBody,
} from "./preflight";

const METHODS: Method[] = ["GET", "HEAD", "POST", "PUT", "DELETE"];

const API_LABEL = `Cross-origin call to ${API_ORIGIN}/orders`;

const labelClass =
	"mb-1 block text-xs font-semibold uppercase tracking-wider text-zinc-500";
const selectClass =
	"w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-zinc-200 focus:border-rose-500 focus:outline-none disabled:cursor-not-allowed disabled:text-zinc-600";

export function PreflightDemo() {
	const [options, setOptions] = useState<RequestOptions>({
		method: "POST",
		contentType: "application/json",
		customHeader: false,
		credentials: false,
	});
	const [serverAllows, setServerAllows] = useState(true);

	const decision = decidePreflight(options);
	const policy: CorsPolicy = {
		allowOrigin: serverAllows ? PAGE_ORIGIN : null,
		allowCredentials: options.credentials,
	};
	const preflightHeaders = buildPreflightResponseHeaders(options, policy);
	const evaluation = evaluateCorsResponse({
		requestOrigin: PAGE_ORIGIN,
		credentials: options.credentials,
		policy,
	});
	const preflightFailed = decision.required && !serverAllows;

	function update(patch: Partial<RequestOptions>) {
		setOptions((previous) => ({ ...previous, ...patch }));
	}

	return (
		<DemoSection
			title="Demo 2: When does the browser send a preflight?"
			description="Pick a method, content type, custom header, and credentials to see whether the browser sends a preflight before the real request."
		>
			<div className="space-y-5">
				<div className="grid gap-4 sm:grid-cols-2">
					<label className="block">
						<span className={labelClass}>Method</span>
						<select
							name="method"
							value={options.method}
							onChange={(event) =>
								update({ method: event.target.value as Method })
							}
							className={selectClass}
						>
							{METHODS.map((method) => (
								<option key={method} value={method}>
									{method}
								</option>
							))}
						</select>
					</label>

					<label className="block">
						<span className={labelClass}>Content type</span>
						<select
							name="contentType"
							value={options.contentType}
							onChange={(event) => update({ contentType: event.target.value })}
							disabled={!requestHasBody(options.method)}
							className={selectClass}
						>
							{CONTENT_TYPES.map((contentType) => (
								<option key={contentType.value} value={contentType.value}>
									{contentType.value}
									{contentType.simple ? " (simple)" : ""}
								</option>
							))}
						</select>
						{!requestHasBody(options.method) && (
							<span className="mt-1 block text-xs text-zinc-500">
								{options.method} sends no body, so the content type is unused.
							</span>
						)}
					</label>
				</div>

				<div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-6">
					<label className="flex items-center gap-2 text-sm text-zinc-300">
						<input
							type="checkbox"
							name="customHeader"
							checked={options.customHeader}
							onChange={(event) =>
								update({ customHeader: event.target.checked })
							}
							className="h-4 w-4 accent-rose-500"
						/>
						Custom header{" "}
						<span className="font-mono text-xs text-rose-200">
							X-Demo-Header
						</span>
					</label>
					<label className="flex items-center gap-2 text-sm text-zinc-300">
						<input
							type="checkbox"
							name="credentials"
							checked={options.credentials}
							onChange={(event) =>
								update({ credentials: event.target.checked })
							}
							className="h-4 w-4 accent-rose-500"
						/>
						Send credentials (cookies)
					</label>
				</div>

				<div>
					<fieldset>
						<legend className={labelClass}>Server response</legend>
						<div className="flex flex-wrap gap-2">
							<button
								type="button"
								onClick={() => setServerAllows(true)}
								aria-pressed={serverAllows}
								className={`rounded border px-3 py-1.5 text-sm font-medium transition-colors ${
									serverAllows
										? "border-emerald-500/60 bg-emerald-500/20 text-emerald-300"
										: "border-zinc-700 bg-zinc-800 text-zinc-300 hover:border-zinc-600"
								}`}
							>
								Allows this origin
							</button>
							<button
								type="button"
								onClick={() => setServerAllows(false)}
								aria-pressed={!serverAllows}
								className={`rounded border px-3 py-1.5 text-sm font-medium transition-colors ${
									!serverAllows
										? "border-red-500/60 bg-red-500/20 text-red-300"
										: "border-zinc-700 bg-zinc-800 text-zinc-300 hover:border-zinc-600"
								}`}
							>
								Sends no CORS headers
							</button>
						</div>
					</fieldset>
				</div>

				<div
					className={`rounded-lg border p-4 ${
						decision.required
							? "border-amber-500/40 bg-amber-500/10"
							: "border-emerald-500/40 bg-emerald-500/10"
					}`}
				>
					<p
						className={`text-sm font-semibold ${
							decision.required ? "text-amber-300" : "text-emerald-300"
						}`}
					>
						{decision.required
							? "Preflight required"
							: "No preflight — simple request"}
					</p>
					{decision.required ? (
						<ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-zinc-300">
							{decision.reasons.map((reason) => (
								<li key={reason}>{reason}</li>
							))}
						</ul>
					) : (
						<p className="mt-1 text-sm text-zinc-300">
							The browser sends this request straight to the server. It checks
							the response only after the server has answered.
						</p>
					)}
					{options.credentials && (
						<p className="mt-2 text-xs text-zinc-400">
							Credentials do not cause a preflight, and the preflight itself
							never carries cookies. They make the browser reject a wildcard
							response, because a wildcard names no origin.
						</p>
					)}
				</div>

				<div className="space-y-4">
					{decision.required && (
						<div className="space-y-3 rounded-lg border border-zinc-800 bg-zinc-900 p-4">
							<div className="flex flex-wrap items-baseline justify-between gap-2">
								<p className="text-sm font-semibold text-zinc-50">
									1. Preflight · OPTIONS
								</p>
								<p className="text-xs text-zinc-500">
									Sent by the browser before the real request
								</p>
							</div>
							<div className="grid gap-3 md:grid-cols-2">
								<HeaderList
									title="Request headers"
									headers={buildPreflightRequestHeaders(options)}
								/>
								<HeaderList
									title="Server response headers"
									headers={preflightHeaders}
								/>
							</div>
							{preflightFailed && (
								<p className="rounded border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
									The preflight fails, so the browser stops here. The actual{" "}
									{options.method} is never sent.
								</p>
							)}
						</div>
					)}

					{!preflightFailed && (
						<div className="space-y-3 rounded-lg border border-zinc-800 bg-zinc-900 p-4">
							<div className="flex flex-wrap items-baseline justify-between gap-2">
								<p className="text-sm font-semibold text-zinc-50">
									{decision.required ? "2." : "1."} Actual request ·{" "}
									{options.method}
								</p>
								<p className="text-xs text-zinc-500">{API_LABEL}</p>
							</div>
							<div className="grid gap-3 md:grid-cols-2">
								<HeaderList
									title="Request headers"
									headers={buildRequestHeaders(options)}
								/>
								<HeaderList
									title="Server response headers"
									headers={evaluation.headers}
								/>
							</div>
							<p
								className={`rounded border p-3 text-sm ${
									evaluation.readable
										? "border-emerald-500/40 bg-emerald-500/10 text-emerald-200"
										: "border-red-500/40 bg-red-500/10 text-red-200"
								}`}
							>
								{evaluation.readable
									? "Allowed — the page can read the response."
									: "Blocked — the browser hides the response from the page."}{" "}
								<span className="text-zinc-400">{evaluation.reason}</span>
							</p>
						</div>
					)}
				</div>

				<div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm">
					<p className="font-semibold text-rose-300">What to notice</p>
					<p className="mt-1 text-zinc-300">
						A preflight is an extra round trip that asks permission first. A
						simple request skips it, so the server can process the write before
						the browser notices the response is not readable. A failed preflight
						stops the real request from being sent.
					</p>
				</div>
			</div>
		</DemoSection>
	);
}
