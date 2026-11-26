import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { CorsVsCsrfDemo } from "../components/cors/CorsVsCsrfDemo";
import { CredentialsTrapDemo } from "../components/cors/CredentialsTrapDemo";
import { ExposedHeadersDemo } from "../components/cors/ExposedHeadersDemo";
import { OriginCheckDemo } from "../components/cors/OriginCheckDemo";
import { PreflightCacheDemo } from "../components/cors/PreflightCacheDemo";
import { PreflightDemo } from "../components/cors/PreflightDemo";
import { PageHeader } from "../components/shared/PageHeader";

export const Route = createFileRoute("/cors")({
	component: CorsPage,
});

function CorsPage() {
	return (
		<div className="max-w-6xl mx-auto space-y-12 pb-20">
			<PageHeader
				topic={{ label: "Web Security", color: "rose" }}
				title="CORS & the Same-Origin Policy"
				subtitle="The browser only lets a page read responses from its own origin unless the server explicitly allows another one. CORS is that permission slip."
				gradient={{ from: "rose-400", via: "red-400", to: "orange-400" }}
				explanation={{
					content: (
						<div className="space-y-2 text-sm text-zinc-300">
							<p>
								An <span className="font-medium text-rose-300">origin</span> is
								the combination of scheme, host, and port. Two URLs with the
								same host but different ports are different origins. Any
								difference in those three parts makes a request{" "}
								<span className="font-medium text-rose-300">cross-origin</span>.
								Without this boundary, a page on any website could read another
								site&apos;s responses using the user&apos;s cookies.
							</p>
							<p>
								CORS is the server&apos;s opt-in. It adds response headers that
								name which origins may read the response. A simple request —
								GET, HEAD, or POST with only browser-safe headers and content
								types — goes straight to the server. Anything else triggers a{" "}
								<span className="font-medium text-red-300">preflight</span>: an
								extra OPTIONS request that asks the server what is allowed. The
								browser caches a successful preflight for the time in
								Access-Control-Max-Age, so repeat requests skip that round trip.
								Browsers clamp the value: 7200 seconds in Chrome, 86400 in
								Firefox. A{" "}
								<span className="font-medium text-orange-300">
									credentialed request
								</span>
								, one that carries cookies or other user credentials, needs an
								exact origin. A wildcard never stands in for credentials.
							</p>
							<p className="text-zinc-400">
								The demos compare origins, decide when a preflight happens, and
								show how long the browser caches the approval. They break the
								wildcard with credentials, separate readable from hidden
								response headers, and show why CORS protects reads, not simple
								writes, while CSRF defenses protect the write.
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
				<OriginCheckDemo />
				<PreflightDemo />
				<PreflightCacheDemo />
				<CredentialsTrapDemo />
				<ExposedHeadersDemo />
				<CorsVsCsrfDemo />
			</motion.div>
		</div>
	);
}
