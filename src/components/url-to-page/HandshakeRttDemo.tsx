import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import {
	buildHandshake,
	type ConnectionState,
	RTT_MS,
	type TlsVersion,
} from "./requestModel";

const TLS_OPTIONS: Array<{ value: TlsVersion; label: string }> = [
	{ value: "1.3", label: "TLS 1.3" },
	{ value: "1.2", label: "TLS 1.2" },
];

const CONNECTION_OPTIONS: Array<{
	value: ConnectionState;
	label: string;
}> = [
	{ value: "new", label: "New connection" },
	{ value: "reused", label: "Reused connection" },
];

function rttLabel(count: number): string {
	return `${count} RTT${count === 1 ? "" : "s"}`;
}

export function HandshakeRttDemo() {
	const [tls, setTls] = useState<TlsVersion>("1.3");
	const [connection, setConnection] = useState<ConnectionState>("new");

	const handshake = buildHandshake({ tls, connection });
	const totalMs = handshake.totalRtt * RTT_MS;

	let cumulativeRtt = 0;
	const phases = handshake.phases.map((phase) => {
		cumulativeRtt += phase.rtt;
		return { ...phase, cumulativeRtt };
	});

	return (
		<DemoSection
			title="Demo 2: TCP and TLS handshakes"
			description="Opening a connection costs a TCP handshake, and trust costs a TLS handshake. Each handshake is measured in round trips — one message there and one back. A round trip is assumed to take 40 ms here."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap gap-6">
					<fieldset className="m-0 min-w-0 border-0 p-0 space-y-2">
						<legend className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
							TLS version
						</legend>
						<div className="flex gap-2">
							{TLS_OPTIONS.map((option) => (
								<button
									key={option.value}
									type="button"
									aria-pressed={tls === option.value}
									onClick={() => setTls(option.value)}
									className={`px-4 py-2 rounded-lg text-sm font-semibold border transition-all ${
										tls === option.value
											? "bg-teal-500/15 text-teal-300 border-teal-500/40"
											: "bg-zinc-800 text-zinc-400 border-zinc-700 hover:border-zinc-600"
									}`}
								>
									{option.label}
								</button>
							))}
						</div>
					</fieldset>

					<fieldset className="m-0 min-w-0 border-0 p-0 space-y-2">
						<legend className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">
							Connection
						</legend>
						<div className="flex gap-2">
							{CONNECTION_OPTIONS.map((option) => (
								<button
									key={option.value}
									type="button"
									aria-pressed={connection === option.value}
									onClick={() => setConnection(option.value)}
									className={`px-4 py-2 rounded-lg text-sm font-semibold border transition-all ${
										connection === option.value
											? "bg-teal-500/15 text-teal-300 border-teal-500/40"
											: "bg-zinc-800 text-zinc-400 border-zinc-700 hover:border-zinc-600"
									}`}
								>
									{option.label}
								</button>
							))}
						</div>
					</fieldset>
				</div>

				<div className="grid grid-cols-2 gap-3">
					<div className="rounded-lg border border-zinc-700 bg-zinc-900 p-3">
						<p className="text-xs text-zinc-400">Before the request</p>
						<p className="text-2xl font-semibold text-teal-300">
							{rttLabel(handshake.totalRtt)}
						</p>
					</div>
					<div className="rounded-lg border border-zinc-700 bg-zinc-900 p-3">
						<p className="text-xs text-zinc-400">At {RTT_MS} ms per RTT</p>
						<p className="text-2xl font-semibold text-teal-300">{totalMs} ms</p>
					</div>
				</div>

				{connection === "reused" ? (
					<div className="rounded-xl border border-dashed border-zinc-600 bg-zinc-900/60 p-4 space-y-3">
						<p className="text-sm font-semibold text-zinc-200">
							Connection reused — 0 RTTs
						</p>
						<p className="text-sm text-zinc-400">
							The browser keeps the open socket and skips setup. It still pays
							for the request and the response.
						</p>
						<div className="space-y-1 text-xs">
							<div className="flex items-center justify-between">
								<span className="text-zinc-500 line-through">
									TCP handshake
								</span>
								<span className="font-mono text-zinc-400">Skipped</span>
							</div>
							<div className="flex items-center justify-between">
								<span className="text-zinc-500 line-through">
									{tls === "1.3" ? "TLS 1.3 handshake" : "TLS 1.2 handshake"}
								</span>
								<span className="font-mono text-zinc-400">Skipped</span>
							</div>
						</div>
					</div>
				) : (
					<div className="space-y-3">
						{phases.map((phase) => (
							<div
								key={phase.id}
								className="rounded-xl border border-zinc-700 bg-zinc-900 p-4 space-y-3"
							>
								<div className="flex flex-wrap items-baseline justify-between gap-2">
									<h4 className="text-sm font-semibold text-zinc-200">
										{phase.label}
									</h4>
									<span className="font-mono text-xs text-teal-300">
										+{rttLabel(phase.rtt)} · cumulative{" "}
										{rttLabel(phase.cumulativeRtt)}
									</span>
								</div>
								<p className="text-xs text-zinc-400">{phase.summary}</p>
								<div className="space-y-1.5">
									{phase.messages.map((message) => (
										<div
											key={`${phase.id}-${message.from}-${message.label}`}
											className="flex items-center gap-2 text-xs"
										>
											<span className="w-12 shrink-0 text-zinc-500">
												{message.from === "client" ? "Client" : "Server"}
											</span>
											<span
												aria-hidden
												className={
													message.from === "client"
														? "text-teal-400"
														: "text-cyan-400"
												}
											>
												{message.from === "client" ? "→" : "←"}
											</span>
											<span className="text-zinc-300">{message.label}</span>
										</div>
									))}
								</div>
							</div>
						))}
					</div>
				)}

				<div className="rounded-lg border border-zinc-700 bg-zinc-800/50 p-3">
					<p className="text-xs font-semibold text-zinc-200">What to notice</p>
					<ul className="mt-1 space-y-1 text-xs text-zinc-400">
						<li>
							In the standard handshake, TCP costs 1 RTT — no TCP Fast Open and
							no 0-RTT resumption. TLS 1.3 adds 1 RTT, for 2 RTTs total. TLS 1.2
							adds 2 RTTs, for 3 total.
						</li>
						<li>
							A reused connection removes both handshakes for that origin. That
							is 3 RTTs saved with TLS 1.2, or 2 RTTs with TLS 1.3.
						</li>
					</ul>
				</div>
			</div>
		</DemoSection>
	);
}
