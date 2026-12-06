export type Topology = "mesh" | "sfu";

export interface TopologyMetrics {
	totalConnections: number;
	perPeerUploadKbps: number;
	totalClientUploadKbps: number;
	perPeerDownloadKbps: number;
	serverEgressKbps: number;
}

export function getTopologyMetrics({
	participants,
	bitrateKbps,
	topology,
}: {
	participants: number;
	bitrateKbps: number;
	topology: Topology;
}): TopologyMetrics {
	const count = Math.max(2, participants);
	const perPeerDownloadKbps = (count - 1) * bitrateKbps;

	if (topology === "mesh") {
		return {
			totalConnections: (count * (count - 1)) / 2,
			perPeerUploadKbps: perPeerDownloadKbps,
			totalClientUploadKbps: count * perPeerDownloadKbps,
			perPeerDownloadKbps,
			serverEgressKbps: 0,
		};
	}

	return {
		totalConnections: count,
		perPeerUploadKbps: bitrateKbps,
		totalClientUploadKbps: count * bitrateKbps,
		perPeerDownloadKbps,
		serverEgressKbps: count * perPeerDownloadKbps,
	};
}
