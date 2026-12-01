import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { HistoryStackDemo } from "../components/client-routing/HistoryStackDemo";
import { LinkInterceptionDemo } from "../components/client-routing/LinkInterceptionDemo";
import { NestedRoutesDemo } from "../components/client-routing/NestedRoutesDemo";
import { RouteGuardDemo } from "../components/client-routing/RouteGuardDemo";
import { RouteMatchingDemo } from "../components/client-routing/RouteMatchingDemo";
import { ScrollRestorationDemo } from "../components/client-routing/ScrollRestorationDemo";
import { PageHeader } from "../components/shared/PageHeader";

export const Route = createFileRoute("/client-routing")({
	component: ClientRoutingPage,
});

function ClientRoutingPage() {
	return (
		<div className="max-w-6xl mx-auto space-y-8 pb-20">
			<PageHeader
				topic={{ label: "Web", color: "indigo" }}
				title="Client-Side Routing"
				subtitle="A client-side router changes the URL without asking the server for a new document. The History API, route matching, and scroll restoration decide whether that feels instant or broken."
				gradient={{ from: "indigo-400", to: "sky-400" }}
				explanation={{
					content: (
						<div className="space-y-2 text-sm text-zinc-300">
							<p>
								Clicking a normal link asks the server for a whole new document.
								The browser discards the current JavaScript state, reparses
								HTML, and rebuilds the page. Client-side routing changes the
								view in JavaScript instead. The{" "}
								<span className="text-indigo-300 font-medium">History API</span>{" "}
								is the browser interface for reading and changing the session
								history, and pushState adds a new entry to that history without
								a reload.
							</p>
							<p>
								<span className="text-indigo-300 font-medium">popstate</span>{" "}
								fires when Back or Forward moves through history. The router
								listens for it, re-renders the matched route, and tries to
								restore what the browser would restore itself: the scroll
								position, form state, and focus. That imitation is where routers
								break — a modified click, a guard redirect, or a wildcard route
								can send the app somewhere the browser would not. A{" "}
								<span className="text-indigo-300 font-medium">route guard</span>{" "}
								is a UX redirect, not an authorization boundary.
							</p>
							<p className="text-zinc-400">
								The demos cover the history stack, link interception, route
								matching, nested layouts, guards, and scroll restoration.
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
				<HistoryStackDemo />
				<LinkInterceptionDemo />
				<RouteMatchingDemo />
				<NestedRoutesDemo />
				<RouteGuardDemo />
				<ScrollRestorationDemo />
			</motion.div>
		</div>
	);
}
