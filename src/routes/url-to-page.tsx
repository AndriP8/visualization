import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { PageHeader } from "../components/shared/PageHeader";
import { DnsLookupDemo } from "../components/url-to-page/DnsLookupDemo";
import { HandshakeRttDemo } from "../components/url-to-page/HandshakeRttDemo";
import { RedirectChainDemo } from "../components/url-to-page/RedirectChainDemo";
import { RequestWaterfallDemo } from "../components/url-to-page/RequestWaterfallDemo";

export const Route = createFileRoute("/url-to-page")({
	component: UrlToPagePage,
});

function UrlToPagePage() {
	return (
		<div className="max-w-6xl mx-auto space-y-8">
			<PageHeader
				topic={{ label: "Network", color: "teal" }}
				title="From URL to First Byte"
				subtitle="Before the browser can render anything, it must find the server, open a connection, establish trust, and ask for the page. Each step costs at least one round trip."
				gradient={{ from: "teal-400", to: "cyan-400" }}
				explanation={{
					content: (
						<div className="space-y-2 text-sm text-zinc-300">
							<p>
								Before the browser can request a page, it must learn where the
								server is and agree how to talk to it. A{" "}
								<span className="text-teal-300 font-medium">round trip</span> is
								one message to the server and one message back. First the
								browser asks a{" "}
								<span className="text-teal-300 font-medium">DNS resolver</span>{" "}
								— a service that turns a hostname into an IP address, the
								numeric address of the server — for that address. Then the{" "}
								<span className="text-teal-300 font-medium">TCP handshake</span>{" "}
								— a short exchange that opens a connection — costs 1 round trip.
								The{" "}
								<span className="text-teal-300 font-medium">TLS handshake</span>{" "}
								establishes trust and encryption: 1 more round trip with TLS
								1.3, or 2 with TLS 1.2.
							</p>
							<p>
								Caches and connection reuse remove steps. A warm DNS cache
								answers locally. A keep-alive connection — one the browser
								leaves open — lets later requests to the same origin skip DNS,
								TCP, and TLS. A redirect to a new scheme or host pays a new
								setup. A typical cold load sends four DNS queries (120 ms here)
								and 2 round trips for the handshakes. With a reused connection
								to the same origin, that pre-request cost drops to 0.
							</p>
							<p className="text-zinc-400">
								The demos below cover DNS lookup and cache lifetime, handshake
								round trips, redirect chains, and a full cold-vs-warm waterfall.
							</p>
						</div>
					),
				}}
			/>

			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				transition={{ delay: 0.2, duration: 0.4 }}
				className="space-y-8"
			>
				<DnsLookupDemo />
				<HandshakeRttDemo />
				<RedirectChainDemo />
				<RequestWaterfallDemo />
			</motion.div>
		</div>
	);
}
