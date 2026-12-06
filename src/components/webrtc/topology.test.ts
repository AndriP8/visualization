import { describe, expect, it } from "vitest";
import { getTopologyMetrics } from "./topology";

describe("getTopologyMetrics", () => {
	it("counts mesh connections and client upload", () => {
		expect(
			getTopologyMetrics({
				participants: 4,
				bitrateKbps: 1500,
				topology: "mesh",
			}),
		).toEqual({
			totalConnections: 6,
			perPeerUploadKbps: 4500,
			totalClientUploadKbps: 18000,
			perPeerDownloadKbps: 4500,
			serverEgressKbps: 0,
		});
	});

	it("counts SFU connections and server egress", () => {
		expect(
			getTopologyMetrics({
				participants: 4,
				bitrateKbps: 1500,
				topology: "sfu",
			}),
		).toEqual({
			totalConnections: 4,
			perPeerUploadKbps: 1500,
			totalClientUploadKbps: 6000,
			perPeerDownloadKbps: 4500,
			serverEgressKbps: 18000,
		});
	});

	it("clamps participant count to at least two", () => {
		expect(
			getTopologyMetrics({
				participants: 1,
				bitrateKbps: 1500,
				topology: "mesh",
			}).totalConnections,
		).toBe(1);
	});
});
