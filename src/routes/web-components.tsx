import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { PageHeader } from "../components/shared/PageHeader";
import { AttributePropertyDemo } from "../components/web-components/AttributePropertyDemo";
import { EventBoundaryDemo } from "../components/web-components/EventBoundaryDemo";
import { LifecycleDemo } from "../components/web-components/LifecycleDemo";
import { ShadowDomDemo } from "../components/web-components/ShadowDomDemo";
import { StylingHooksDemo } from "../components/web-components/StylingHooksDemo";
import { TemplateSlotsDemo } from "../components/web-components/TemplateSlotsDemo";

export const Route = createFileRoute("/web-components")({
	component: WebComponentsPage,
});

function WebComponentsPage() {
	return (
		<div className="max-w-6xl mx-auto space-y-8 pb-20">
			<PageHeader
				topic={{ label: "Browser", color: "orange" }}
				title="Web Components"
				subtitle="Web Components let the browser define reusable elements with their own lifecycle, encapsulated styles, and composable slots — usable in plain HTML or any framework."
				gradient={{ from: "orange-400", to: "amber-400" }}
				explanation={{
					content: (
						<div className="space-y-2 text-sm text-zinc-300 [&_code]:rounded [&_code]:bg-zinc-800 [&_code]:px-1 [&_code]:text-xs [&_code]:text-zinc-200">
							<p>
								A{" "}
								<span className="text-orange-300 font-medium">
									custom element
								</span>{" "}
								registers a new tag. A{" "}
								<span className="text-orange-300 font-medium">shadow root</span>{" "}
								gives that element a private subtree with its own style scope. A{" "}
								<code>&lt;template&gt;</code> holds markup that stays inert
								until cloned, and <code>&lt;slot&gt;</code> elements project
								light-DOM children into the shadow tree. The browser upgrades
								any matching tag — including markup that was already parsed —
								when the definition is registered.
							</p>
							<p>
								Lifecycle starts in the constructor, runs{" "}
								<code>connectedCallback</code> on insertion,{" "}
								<code>attributeChangedCallback</code> for observed attributes,
								and <code>disconnectedCallback</code> on removal. Attributes are
								always strings and only observed ones trigger callbacks.
								Properties hold live JavaScript values; reflection between the
								two is opt-in.
							</p>
							<p>
								Page selectors cannot match inside a shadow root, and ordinary{" "}
								<code>querySelector</code> calls stay outside, but inherited
								properties — including custom properties — still flow in. Events
								only cross when <code>composed: true</code>; outside the shadow
								tree, the target is{" "}
								<span className="text-amber-300 font-medium">retargeted</span>{" "}
								to the host. Custom properties and <code>::part()</code> are the
								deliberate styling hooks: one inherits through the boundary, the
								other exposes a named internal.
							</p>
							<p className="text-zinc-400">
								The demos cover definition and upgrade, lifecycle callbacks,
								shadow encapsulation, templates and slots, attributes versus
								properties, styling hooks, and event retargeting across the
								boundary.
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
				<LifecycleDemo />
				<ShadowDomDemo />
				<TemplateSlotsDemo />
				<AttributePropertyDemo />
				<StylingHooksDemo />
				<EventBoundaryDemo />
			</motion.div>
		</div>
	);
}
