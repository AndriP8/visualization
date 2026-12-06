import { describe, expect, it } from "vitest";
import { relayIceCandidates } from "./peer";

interface FakePeer {
	remoteDescription: RTCSessionDescription | null;
	added: RTCIceCandidateInit[];
	listeners: Array<(event: RTCPeerConnectionIceEvent) => void>;
	addEventListener: (
		type: string,
		listener: EventListenerOrEventListenerObject,
	) => void;
	addIceCandidate: (candidate: RTCIceCandidateInit) => Promise<void>;
	emit: (candidate: RTCIceCandidate) => void;
}

function createFakePeer(): FakePeer {
	const listeners: Array<(event: RTCPeerConnectionIceEvent) => void> = [];

	return {
		remoteDescription: null,
		added: [],
		listeners,
		addEventListener(type, listener) {
			if (type === "icecandidate") {
				listeners.push(listener as (event: RTCPeerConnectionIceEvent) => void);
			}
		},
		addIceCandidate(candidate) {
			this.added.push(candidate);
			return Promise.resolve();
		},
		emit(candidate) {
			for (const listener of listeners) {
				listener({ candidate } as RTCPeerConnectionIceEvent);
			}
		},
	};
}

function asPeer(peer: FakePeer) {
	return peer as unknown as RTCPeerConnection;
}

describe("relayIceCandidates", () => {
	it("buffers candidates until the remote description exists", () => {
		const local = createFakePeer();
		const remote = createFakePeer();
		const flush = relayIceCandidates(asPeer(local), asPeer(remote));
		const first = { candidate: "candidate:1" } as RTCIceCandidate;

		local.emit(first);
		expect(remote.added).toEqual([]);

		flush();
		expect(remote.added).toEqual([]);

		remote.remoteDescription = {
			type: "offer",
			sdp: "",
		} as RTCSessionDescription;
		flush();
		expect(remote.added).toEqual([first]);
	});

	it("sends later candidates immediately once connected", () => {
		const local = createFakePeer();
		const remote = createFakePeer();
		const flush = relayIceCandidates(asPeer(local), asPeer(remote));
		const first = { candidate: "candidate:1" } as RTCIceCandidate;
		const second = { candidate: "candidate:2" } as RTCIceCandidate;

		local.emit(first);
		remote.remoteDescription = {
			type: "answer",
			sdp: "",
		} as RTCSessionDescription;
		flush();
		local.emit(second);

		expect(remote.added).toEqual([first, second]);
	});

	it("buffers a candidate until its ICE generation is applied", () => {
		const local = createFakePeer();
		const remote = createFakePeer();
		remote.remoteDescription = {
			type: "offer",
			sdp: "a=ice-ufrag:old",
		} as RTCSessionDescription;
		const flush = relayIceCandidates(asPeer(local), asPeer(remote));
		const next = {
			candidate: "candidate:2",
			usernameFragment: "new",
		} as RTCIceCandidate;

		local.emit(next);
		expect(remote.added).toEqual([]);

		remote.remoteDescription = {
			type: "offer",
			sdp: "a=ice-ufrag:new",
		} as RTCSessionDescription;
		flush();
		expect(remote.added).toEqual([next]);
	});
});
