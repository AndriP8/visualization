export const DEFAULT_PEER_CONFIG: RTCConfiguration = {
	iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
};

/**
 * Relays ICE candidates from one peer to the other. Candidates that arrive
 * before the remote description exists, or before their ICE generation has been
 * applied, are buffered; call flush() after each setRemoteDescription().
 */
export function relayIceCandidates(
	local: RTCPeerConnection,
	remote: RTCPeerConnection,
): () => void {
	const pending: RTCIceCandidate[] = [];

	const matchesRemoteDescription = (candidate: RTCIceCandidate) => {
		const ufrag = candidate.usernameFragment;
		if (!ufrag) return true;
		return (
			remote.remoteDescription?.sdp.includes(`a=ice-ufrag:${ufrag}`) ?? false
		);
	};

	const add = (candidate: RTCIceCandidate) => {
		if (!remote.remoteDescription || !matchesRemoteDescription(candidate)) {
			pending.push(candidate);
			return;
		}
		remote.addIceCandidate(candidate).catch(() => undefined);
	};

	local.addEventListener("icecandidate", (event) => {
		const candidate = event.candidate;
		if (!candidate) return;
		add(candidate);
	});

	return () => {
		if (!remote.remoteDescription) return;
		for (const candidate of pending.splice(0)) {
			add(candidate);
		}
	};
}
