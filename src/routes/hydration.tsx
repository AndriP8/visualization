import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { EventReplayDemo } from "../components/hydration/EventReplayDemo";
import { HydrationMismatchDemo } from "../components/hydration/HydrationMismatchDemo";
import { HydrationTimelineDemo } from "../components/hydration/HydrationTimelineDemo";
import { IslandsDemo } from "../components/hydration/IslandsDemo";
import { SelectiveHydrationDemo } from "../components/hydration/SelectiveHydrationDemo";
import { PageHeader } from "../components/shared/PageHeader";

export const Route = createFileRoute("/hydration")({
	component: HydrationPage,
});

function HydrationPage() {
	return (
		<div className="max-w-6xl mx-auto space-y-8 pb-20">
			<PageHeader
				topic={{ label: "Web", color: "indigo" }}
				title="Hydration & Islands"
				subtitle="Server-rendered HTML paints before JavaScript arrives. Hydration is the step that makes that static HTML interactive."
				gradient={{ from: "indigo-400", to: "violet-400" }}
				explanation={{
					content: (
						<div className="space-y-2 text-sm text-zinc-300">
							<p>
								Server rendering sends finished HTML, so the browser can paint a
								page before the JavaScript bundle arrives. Until{" "}
								<span className="text-indigo-300 font-medium">hydration</span> —
								rebuilding the component tree and attaching React's event system
								to that server-rendered HTML — runs, the page is visible, but
								JavaScript-driven interactions do not respond. Native links,
								forms, and <code className="text-indigo-300">details</code>{" "}
								elements still work.{" "}
								<span className="text-indigo-300 font-medium">
									Time to interactive
								</span>{" "}
								(TTI) is a broader lab metric that also requires the main thread
								to be idle.
							</p>
							<p>
								A{" "}
								<span className="text-indigo-300 font-medium">
									hydration mismatch
								</span>{" "}
								happens when the client's first render produces different HTML
								than the server. React warns in development and recovers by
								client-rendering the mismatched content, so the user may see a
								flash. Event replay is a safety net: React 18+ can capture a
								discrete event such as a click when a boundary's code is not
								ready and apply it afterward, but not every event is replayed
								and product flows should not depend on it. An island is an
								interactive region hydrated on its own while the rest stays
								static HTML.{" "}
								<span className="text-indigo-300 font-medium">
									Selective hydration
								</span>{" "}
								lets Suspense boundaries — subtrees that can hydrate on their
								own — hydrate in priority order instead of blocking the whole
								tree; an interaction can raise a boundary's priority.
							</p>
							<p className="text-zinc-400">
								The demos below cover the paint-to-interactive timeline, event
								replay, hydration mismatches, full hydration versus islands, and
								selective boundary order. They are simulations; this page itself
								is a client-rendered React app.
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
				<HydrationTimelineDemo />
				<EventReplayDemo />
				<HydrationMismatchDemo />
				<IslandsDemo />
				<SelectiveHydrationDemo />
			</motion.div>
		</div>
	);
}
