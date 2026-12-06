import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import { getTopologyMetrics, type Topology } from "./topology";

const PARTICIPANT_OPTIONS = [2, 3, 4, 6];
const BITRATE_KBPS = 1500;

function peerPositions(count: number) {
	const radius = 36;
	return Array.from({ length: count }, (_, index) => {
		const angle = (2 * Math.PI * index) / count - Math.PI / 2;
		return {
			x: 50 + Math.cos(angle) * radius,
			y: 50 + Math.sin(angle) * radius,
		};
	});
}

function formatMbps(kbps: number) {
	return `${(kbps / 1000).toFixed(1)} Mbps`;
}

export function TopologyDemo() {
	const [topology, setTopology] = useState<Topology>("mesh");
	const [participants, setParticipants] = useState(4);
	const metrics = getTopologyMetrics({
		participants,
		bitrateKbps: BITRATE_KBPS,
		topology,
	});
	const positions = peerPositions(participants);
	const isMesh = topology === "mesh";

	return (
		<DemoSection
			title="Demo 7: P2P Mesh vs SFU"
			description="P2P is not the only topology. Compare client upload, connection count, and server egress as the group grows. Each stream is modeled at 1.5 Mbps."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<div>
						<p className="text-xs text-zinc-400 mb-1">Topology</p>
						<div className="flex gap-2">
							{(["mesh", "sfu"] as const).map((option) => (
								<button
									key={option}
									type="button"
									onClick={() => setTopology(option)}
									className={`px-3 py-2 rounded text-xs font-medium transition-colors ${
										topology === option
											? option === "mesh"
												? "bg-sky-500/20 text-sky-200 border border-sky-500/40"
												: "bg-violet-500/20 text-violet-200 border border-violet-500/40"
											: "bg-zinc-800 text-zinc-400 hover:bg-zinc-700 border border-transparent"
									}`}
								>
									{option === "mesh" ? "P2P mesh" : "SFU"}
								</button>
							))}
						</div>
					</div>
					<div>
						<p className="text-xs text-zinc-400 mb-1">Participants</p>
						<div className="flex gap-2">
							{PARTICIPANT_OPTIONS.map((count) => (
								<button
									key={count}
									type="button"
									onClick={() => setParticipants(count)}
									className={`w-9 h-9 rounded text-xs font-medium transition-colors ${
										participants === count
											? "bg-cyan-500 text-on-accent"
											: "bg-zinc-800 text-zinc-400 hover:bg-zinc-700"
									}`}
								>
									{count}
								</button>
							))}
						</div>
					</div>
				</div>

				<div className="bg-zinc-900/60 border border-zinc-800 rounded-lg p-4">
					<div className="relative mx-auto aspect-square w-full max-w-[420px]">
						<svg
							viewBox="0 0 100 100"
							className="absolute inset-0 h-full w-full"
							aria-hidden="true"
						>
							{isMesh
								? positions.flatMap((a, i) =>
										positions
											.slice(i + 1)
											.map((b, j) => (
												<line
													key={`${i}-${i + 1 + j}`}
													x1={a.x}
													y1={a.y}
													x2={b.x}
													y2={b.y}
													className="stroke-zinc-600"
													strokeWidth={0.4}
												/>
											)),
									)
								: positions.map((position) => (
										<line
											key={`${position.x}-${position.y}`}
											x1={position.x}
											y1={position.y}
											x2={50}
											y2={50}
											className="stroke-violet-500/60"
											strokeWidth={0.5}
										/>
									))}
						</svg>

						{isMesh ? (
							<div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded border border-zinc-800 bg-zinc-900 px-2 py-1">
								<p className="text-[9px] uppercase tracking-wide text-zinc-500">
									no media server
								</p>
							</div>
						) : (
							<div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-16 h-16 rounded-lg border border-violet-500/50 bg-violet-500/15 flex flex-col items-center justify-center">
								<span className="font-mono text-xs font-bold text-violet-300">
									SFU
								</span>
								<span className="text-[8px] text-violet-300/70">forwards</span>
							</div>
						)}

						{positions.map((position, index) => (
							<div
								key={String.fromCharCode(65 + index)}
								className="absolute -translate-x-1/2 -translate-y-1/2 text-center"
								style={{
									left: `${position.x}%`,
									top: `${position.y}%`,
								}}
							>
								<div className="mx-auto w-10 h-10 rounded-full border border-sky-500/50 bg-sky-500/15 flex items-center justify-center text-sky-300 font-mono text-xs font-semibold">
									{String.fromCharCode(65 + index)}
								</div>
							</div>
						))}
					</div>
				</div>

				<div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
					<div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3">
						<p className="text-zinc-500">Connections</p>
						<p className="text-zinc-100 font-mono text-lg">
							{metrics.totalConnections}
						</p>
					</div>
					<div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3">
						<p className="text-zinc-500">Upload per peer</p>
						<p className="text-zinc-100 font-mono text-lg">
							{formatMbps(metrics.perPeerUploadKbps)}
						</p>
					</div>
					<div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3">
						<p className="text-zinc-500">Total client upload</p>
						<p className="text-zinc-100 font-mono text-lg">
							{formatMbps(metrics.totalClientUploadKbps)}
						</p>
					</div>
					<div className="bg-zinc-900 border border-zinc-800 rounded-lg p-3">
						<p className="text-zinc-500">Server egress</p>
						<p className="text-zinc-100 font-mono text-lg">
							{isMesh ? "0" : formatMbps(metrics.serverEgressKbps)}
						</p>
					</div>
				</div>

				<div className="overflow-x-auto">
					<table className="min-w-full text-xs">
						<thead>
							<tr className="text-zinc-500 border-b border-zinc-800">
								<th className="text-left py-2 pr-4">&nbsp;</th>
								<th className="text-left py-2 pr-4">P2P mesh</th>
								<th className="text-left py-2">SFU</th>
							</tr>
						</thead>
						<tbody className="text-zinc-300">
							{[
								{
									k: "Client upload",
									mesh: "n - 1 streams per peer",
									sfu: "1 stream per peer",
								},
								{
									k: "Best for",
									mesh: "1:1, small rooms (3-4)",
									sfu: "Group calls, moderation, recording",
								},
								{
									k: "Failure domain",
									mesh: "Each peer's uplink",
									sfu: "The server, plus each peer's uplink",
								},
								{
									k: "Simulcast / SVC",
									mesh: "Not useful — no middlebox",
									sfu: "Server picks a layer per receiver",
								},
							].map((row) => (
								<tr key={row.k} className="border-b border-zinc-900">
									<td className="py-2 pr-4 text-zinc-500">{row.k}</td>
									<td className="py-2 pr-4">{row.mesh}</td>
									<td className="py-2">{row.sfu}</td>
								</tr>
							))}
						</tbody>
					</table>
				</div>

				<div className="bg-amber-500/5 border border-amber-500/30 rounded-lg p-4 text-xs text-amber-100">
					<strong className="text-amber-300">
						The cost moves, it doesn't disappear:
					</strong>{" "}
					mesh upload grows to {participants - 1} streams per client; an SFU
					caps each client at one. The server now sends {participants} ×{" "}
					{participants - 1} streams. Simulcast lets it send lower quality to
					some receivers. TURN is not an SFU — TURN relays packets for NAT
					traversal; an SFU terminates and forwards media.
				</div>

				<ShikiCode
					language="javascript"
					code={`// Mesh: one RTCPeerConnection per remote peer
for (const remote of remotes) {
  const pc = new RTCPeerConnection(config);
  stream.getTracks().forEach((track) => pc.addTrack(track, stream));
}

// SFU: one upstream connection; the server fans out to subscribers
const pc = new RTCPeerConnection(config);
stream.getTracks().forEach((track) => pc.addTrack(track, stream));`}
					className="text-xs"
				/>
			</div>
		</DemoSection>
	);
}
