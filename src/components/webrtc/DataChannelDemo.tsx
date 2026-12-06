import { AnimatePresence, motion } from "motion/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import { DEFAULT_PEER_CONFIG, relayIceCandidates } from "./peer";

type Reliability = "reliable-ordered" | "unreliable-unordered";

interface ChatMessage {
	id: number;
	from: "A" | "B";
	text: string;
}

const BURST_BYTES = 1024 * 1024;
const BURST_CHUNK_BYTES = 32 * 1024;
const BURST_HIGH_WATER = 256 * 1024;
const BURST_LOW_WATER = 128 * 1024;

function sendBurst(dc: RTCDataChannel | null) {
	if (!dc || dc.readyState !== "open") return;

	dc.bufferedAmountLowThreshold = BURST_LOW_WATER;
	let remaining = BURST_BYTES;

	const pump = () => {
		while (
			remaining > 0 &&
			dc.readyState === "open" &&
			dc.bufferedAmount < BURST_HIGH_WATER
		) {
			const size = Math.min(BURST_CHUNK_BYTES, remaining);
			dc.send(new Uint8Array(size));
			remaining -= size;
		}

		if (remaining > 0 && dc.readyState === "open") {
			dc.addEventListener("bufferedamountlow", pump, { once: true });
		}
	};

	pump();
}

function formatKb(bytes: number) {
	return `${Math.round(bytes / 1024)} KB`;
}

export function DataChannelDemo() {
	const [reliability, setReliability] =
		useState<Reliability>("reliable-ordered");
	const [readyA, setReadyA] = useState<RTCDataChannelState>("connecting");
	const [readyB, setReadyB] = useState<RTCDataChannelState>("connecting");
	const [bufferedA, setBufferedA] = useState(0);
	const [bufferedB, setBufferedB] = useState(0);
	const [messages, setMessages] = useState<ChatMessage[]>([]);
	const [inputA, setInputA] = useState("");
	const [inputB, setInputB] = useState("");
	const [connecting, setConnecting] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const idRef = useRef(0);
	const pcARef = useRef<RTCPeerConnection | null>(null);
	const pcBRef = useRef<RTCPeerConnection | null>(null);
	const dcARef = useRef<RTCDataChannel | null>(null);
	const dcBRef = useRef<RTCDataChannel | null>(null);

	const teardown = useCallback(() => {
		const closeChannel = (channel: RTCDataChannel | null) => {
			if (!channel) return;
			channel.onopen = null;
			channel.onclose = null;
			channel.onmessage = null;
			channel.close();
		};

		closeChannel(dcARef.current);
		closeChannel(dcBRef.current);
		dcARef.current = null;
		dcBRef.current = null;
		pcARef.current?.close();
		pcBRef.current?.close();
		pcARef.current = null;
		pcBRef.current = null;
	}, []);

	useEffect(() => teardown, [teardown]);

	useEffect(() => {
		const id = window.setInterval(() => {
			setBufferedA(dcARef.current?.bufferedAmount ?? 0);
			setBufferedB(dcBRef.current?.bufferedAmount ?? 0);
		}, 200);
		return () => window.clearInterval(id);
	}, []);

	const connect = useCallback(
		async (mode: Reliability = reliability) => {
			teardown();
			setMessages([]);
			setReadyA("connecting");
			setReadyB("connecting");
			setBufferedA(0);
			setBufferedB(0);
			setError(null);
			setConnecting(true);

			const pcA = new RTCPeerConnection(DEFAULT_PEER_CONFIG);
			const pcB = new RTCPeerConnection(DEFAULT_PEER_CONFIG);
			pcARef.current = pcA;
			pcBRef.current = pcB;
			const flushB = relayIceCandidates(pcA, pcB);
			const flushA = relayIceCandidates(pcB, pcA);

			const channelOptions: RTCDataChannelInit =
				mode === "reliable-ordered"
					? { ordered: true }
					: { ordered: false, maxRetransmits: 0 };

			const dcA = pcA.createDataChannel("chat", channelOptions);
			dcARef.current = dcA;
			dcA.onopen = () => setReadyA(dcA.readyState);
			dcA.onclose = () => setReadyA(dcA.readyState);
			dcA.onmessage = (event: MessageEvent) => {
				if (typeof event.data !== "string") return;
				setMessages((prev) => [
					...prev,
					{ id: idRef.current++, from: "B", text: event.data },
				]);
			};

			pcB.ondatachannel = (event) => {
				const dcB = event.channel;
				dcBRef.current = dcB;
				setReadyB(dcB.readyState);
				dcB.onopen = () => setReadyB(dcB.readyState);
				dcB.onclose = () => setReadyB(dcB.readyState);
				dcB.onmessage = (message: MessageEvent) => {
					if (typeof message.data !== "string") return;
					setMessages((prev) => [
						...prev,
						{ id: idRef.current++, from: "A", text: message.data },
					]);
				};
			};

			try {
				const offer = await pcA.createOffer();
				await pcA.setLocalDescription(offer);
				await pcB.setRemoteDescription(offer);
				flushB();
				const answer = await pcB.createAnswer();
				await pcB.setLocalDescription(answer);
				await pcA.setRemoteDescription(answer);
				flushA();
			} catch (err) {
				setError(err instanceof Error ? err.message : String(err));
			} finally {
				setConnecting(false);
			}
		},
		[reliability, teardown],
	);

	const sendFromA = () => {
		if (!inputA.trim() || dcARef.current?.readyState !== "open") return;
		dcARef.current.send(inputA);
		setInputA("");
	};
	const sendFromB = () => {
		if (!inputB.trim() || dcBRef.current?.readyState !== "open") return;
		dcBRef.current.send(inputB);
		setInputB("");
	};

	const open = readyA === "open" && readyB === "open";

	return (
		<DemoSection
			title="Demo 3: Data Channels (RTCDataChannel)"
			description="Bidirectional messaging between two peers in the same tab. Toggle SCTP reliability to see TCP-like vs UDP-like semantics, and watch the send buffer under a burst."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap items-center justify-between gap-3">
					<div>
						<label
							htmlFor="reliability-mode"
							className="block text-xs text-zinc-400 mb-1"
						>
							Reliability mode
						</label>
						<select
							id="reliability-mode"
							value={reliability}
							onChange={(event) => {
								const next = event.target.value as Reliability;
								setReliability(next);
								if (readyA === "open" || readyB === "open") {
									void connect(next);
								}
							}}
							disabled={connecting}
							className="px-3 py-2 bg-zinc-800 border border-zinc-700 rounded text-sm focus:outline-none focus:border-cyan-500 disabled:opacity-50"
						>
							<option value="reliable-ordered">
								Reliable + ordered (default)
							</option>
							<option value="unreliable-unordered">
								Unreliable + unordered (UDP-like)
							</option>
						</select>
					</div>
					<button
						type="button"
						onClick={() => void connect()}
						disabled={connecting}
						className="px-4 py-2 bg-cyan-500 hover:bg-cyan-600 disabled:bg-zinc-700 rounded text-sm font-medium transition-colors text-on-accent"
					>
						{open ? "Restart" : connecting ? "Connecting…" : "Connect"}
					</button>
				</div>

				{error && (
					<p className="text-xs text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded px-3 py-2">
						{error}
					</p>
				)}

				<div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
					{(["A", "B"] as const).map((peer) => {
						const state = peer === "A" ? readyA : readyB;
						const input = peer === "A" ? inputA : inputB;
						const setInput = peer === "A" ? setInputA : setInputB;
						const send = peer === "A" ? sendFromA : sendFromB;
						const buffered = peer === "A" ? bufferedA : bufferedB;
						const channel = peer === "A" ? dcARef.current : dcBRef.current;
						const palette =
							peer === "A"
								? {
										container: "border-sky-500/40",
										title: "text-sky-300",
										badge: "bg-sky-500/10 border-sky-500/30 text-sky-200",
										button: "bg-sky-500/30 hover:bg-sky-500/40",
									}
								: {
										container: "border-teal-500/40",
										title: "text-teal-300",
										badge: "bg-teal-500/10 border-teal-500/30 text-teal-200",
										button: "bg-teal-500/30 hover:bg-teal-500/40",
									};
						return (
							<div
								key={peer}
								className={`bg-zinc-900 border ${palette.container} rounded-lg p-4 flex flex-col`}
							>
								<div className="flex items-center justify-between mb-2">
									<h5 className={`text-sm font-semibold ${palette.title}`}>
										Peer {peer}
									</h5>
									<code
										className={`text-[10px] px-2 py-0.5 rounded border ${palette.badge}`}
									>
										readyState: {state}
									</code>
								</div>
								<div className="flex items-center justify-between text-[10px] text-zinc-500 mb-3">
									<span>bufferedAmount</span>
									<span className="font-mono text-zinc-400">
										{formatKb(buffered)}
									</span>
								</div>
								<div className="flex-1 min-h-[140px] bg-zinc-950/60 border border-zinc-800 rounded p-3 mb-3 overflow-y-auto space-y-1">
									<AnimatePresence>
										{messages.map((message) => (
											<motion.div
												key={message.id}
												initial={{ opacity: 0, y: 4 }}
												animate={{ opacity: 1, y: 0 }}
												className={`text-xs flex ${
													message.from === peer
														? "justify-end"
														: "justify-start"
												}`}
											>
												<span
													className={`px-2 py-1 rounded ${
														message.from === peer
															? "bg-zinc-700 text-zinc-200"
															: message.from === "A"
																? "bg-sky-500/20 text-sky-200"
																: "bg-teal-500/20 text-teal-200"
													}`}
												>
													{message.text}
												</span>
											</motion.div>
										))}
									</AnimatePresence>
									{messages.length === 0 && (
										<p className="text-[11px] text-zinc-600 text-center py-6">
											No messages yet
										</p>
									)}
								</div>
								<div className="flex gap-2">
									<input
										type="text"
										value={input}
										onChange={(event) => setInput(event.target.value)}
										onKeyDown={(event) => event.key === "Enter" && send()}
										disabled={state !== "open"}
										placeholder={
											state === "open" ? "Type a message…" : "Channel not open"
										}
										className="flex-1 px-3 py-2 bg-zinc-800 border border-zinc-700 rounded text-xs focus:outline-none focus:border-cyan-500 disabled:opacity-50"
									/>
									<button
										type="button"
										onClick={send}
										disabled={state !== "open"}
										className={`px-3 py-2 ${palette.button} disabled:bg-zinc-800 disabled:text-zinc-600 rounded text-xs font-medium transition-colors`}
									>
										Send
									</button>
								</div>
								<button
									type="button"
									onClick={() => sendBurst(channel)}
									disabled={state !== "open"}
									className="mt-2 w-full px-3 py-2 bg-zinc-800 hover:bg-zinc-700 disabled:text-zinc-600 rounded text-[11px] font-medium transition-colors"
								>
									Send 1 MB binary burst — watch bufferedAmount
								</button>
							</div>
						);
					})}
				</div>

				<div className="bg-zinc-900/60 border border-zinc-800 rounded-lg p-4 text-xs space-y-3">
					<h5 className="text-zinc-300 font-semibold">
						SCTP reliability modes
					</h5>
					<div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-zinc-400">
						<div>
							<p className="text-emerald-300 font-medium mb-1">
								Reliable + ordered (default)
							</p>
							<p>
								Like TCP. Use for chat, file transfer, signaling within the
								channel. <code>{"{ ordered: true }"}</code>
							</p>
						</div>
						<div>
							<p className="text-amber-300 font-medium mb-1">
								Unreliable + unordered
							</p>
							<p>
								Like UDP. Use for real-time game state, cursor positions —
								anything where stale data should be dropped, not retransmitted.{" "}
								<code>{"{ ordered: false, maxRetransmits: 0 }"}</code>
							</p>
						</div>
					</div>
					<p className="text-[11px] text-amber-300">
						Loopback rarely drops or reorders packets, so the unreliable toggle
						is semantic here. The API difference is real; the visible effect
						appears only when the network loses data.
					</p>
					<div className="border-t border-zinc-800 pt-3 space-y-2">
						<h5 className="text-zinc-300 font-semibold">
							Backpressure: bufferedAmount
						</h5>
						<p className="text-zinc-400">
							<code>dc.bufferedAmount</code> is the number of bytes queued in
							the SCTP send buffer. The burst above stops at 256 KB and waits
							for the <code>bufferedamountlow</code> event before sending more.
							On loopback the buffer often drains immediately; on a real uplink
							the number climbs. If you ignore it, the buffer keeps growing
							until the browser's limit, and <code>send()</code> can fail or the
							channel can close.
						</p>
					</div>
				</div>

				<ShikiCode
					language="javascript"
					code={`// Initiator creates the channel BEFORE createOffer()
const dc = pc.createDataChannel("chat", {
  ordered: true,           // default
  // maxRetransmits: 0,    // unreliable
  // maxPacketLifeTime: 50 // unreliable with time budget (ms)
});

dc.onopen = () => console.log("ready");
dc.onmessage = (e) => console.log("got", e.data);

// Receiver listens for the channel
pc.ondatachannel = ({ channel }) => {
  channel.onmessage = (e) => console.log("got", e.data);
};

// Send any structured-cloneable value (string, ArrayBuffer, Blob)
dc.send("hello");
dc.send(new Uint8Array([1, 2, 3]));

// Backpressure: stop when the send buffer is full
dc.bufferedAmountLowThreshold = 128 * 1024;
if (dc.bufferedAmount < 256 * 1024) dc.send(chunk);
else dc.addEventListener("bufferedamountlow", sendMore, { once: true });`}
					className="text-xs"
				/>
			</div>
		</DemoSection>
	);
}
