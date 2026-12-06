export function WebRTCBoundaries() {
	return (
		<section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
			<h3 className="text-lg font-semibold text-zinc-50">
				What WebRTC gives you — and what it doesn't
			</h3>
			<p className="text-sm text-zinc-400 mt-1">
				WebRTC solves the transport problem. Signaling, identity, group
				topology, and operations are still your responsibility.
			</p>

			<div className="mt-5 grid gap-6 md:grid-cols-2">
				<div>
					<h4 className="text-sm font-medium text-emerald-300">Built in</h4>
					<ul className="mt-2 space-y-2 text-sm text-zinc-300">
						<li>
							Mandatory encryption: DTLS authenticates the transport, SRTP
							carries media, and SCTP-over-DTLS carries data channels.
						</li>
						<li>
							ICE gathering and connectivity checks. STUN discovers your public
							address; TURN relays traffic when direct paths fail.
						</li>
						<li>
							Congestion control and adaptive bitrate for media. The browser
							handles encoding, jitter, and packet loss.
						</li>
						<li>
							One API for media tracks, data channels, and connection lifecycle.
						</li>
					</ul>
				</div>
				<div>
					<h4 className="text-sm font-medium text-amber-300">Your job</h4>
					<ul className="mt-2 space-y-2 text-sm text-zinc-300">
						<li>
							Signaling transport and authentication. A compromised signaling
							channel can substitute SDP and fingerprints.
						</li>
						<li>
							TURN servers and credentials when direct paths fail, plus an SFU
							when a group call outgrows a mesh.
						</li>
						<li>
							Permissions and UX: camera/mic prompts, device selection, mute,
							and reconnect states.
						</li>
						<li>
							Recording, compliance, moderation, and authorization — WebRTC
							itself does none of these.
						</li>
					</ul>
				</div>
			</div>

			<div className="mt-5 rounded-lg border border-amber-500/30 bg-amber-500/5 p-4 text-xs text-amber-100">
				<strong className="text-amber-300">Encryption is not identity.</strong>{" "}
				SDP carries the DTLS fingerprint, ICE credentials, and IP addresses in
				plain text. If an attacker controls signaling, they can replace the
				fingerprint and terminate the DTLS handshake themselves. Run signaling
				over TLS, authenticate both users, and treat every SDP message as
				untrusted input until the peer is verified. TURN can hide peer IPs from
				each other, but it still sees metadata and traffic volume.
			</div>

			<div className="mt-5">
				<h4 className="text-sm font-medium text-rose-300">
					When WebRTC is the wrong tool
				</h4>
				<ul className="mt-2 space-y-2 text-sm text-zinc-300">
					<li>
						One-way broadcast to thousands: HLS or DASH is cheaper than an SFU
						per viewer.
					</li>
					<li>
						Text-only collaboration: WebSocket or SSE is simpler than a data
						channel.
					</li>
					<li>
						Recording or compliance without a server-side media pipeline: P2P
						recording is fragile and hard to audit.
					</li>
					<li>
						No budget or appetite to run TURN and an SFU: some corporate
						networks will not allow a direct path.
					</li>
				</ul>
			</div>
		</section>
	);
}
