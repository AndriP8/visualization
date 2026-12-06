import { useRef, useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";

const TAG = "demo-slot-card";

const TEMPLATE_HTML = `
<div class="wc-clone">
	<strong>Cloned from &lt;template&gt;</strong>
	<span>The source stayed inert until cloneNode() copied it.</span>
</div>`;

class SlotCard extends HTMLElement {
	constructor() {
		super();
		const root = this.attachShadow({ mode: "open" });
		root.innerHTML = `
			<style>
				:host { display: block; }
				.card {
					border: 1px solid var(--color-zinc-700);
					border-radius: 10px;
					background: var(--color-zinc-950);
					overflow: hidden;
				}
				header {
					padding: 12px 16px;
					border-bottom: 1px solid var(--color-zinc-800);
					color: var(--color-zinc-100);
					font-weight: 600;
				}
				.body {
					padding: 16px;
					color: var(--color-zinc-300);
					font-size: 13px;
					line-height: 1.5;
				}
				footer {
					padding: 10px 16px;
					border-top: 1px solid var(--color-zinc-800);
					color: var(--color-zinc-400);
					font-size: 12px;
				}
				.fallback {
					color: var(--color-zinc-500);
					font-style: italic;
				}
			</style>
			<article class="card">
				<header>
					<slot name="title"><span class="fallback">Untitled card</span></slot>
				</header>
				<div class="body">
					<slot name="body"><span class="fallback">No body content was slotted.</span></slot>
				</div>
				<footer>
					<slot name="footer"><span class="fallback">No footer content.</span></slot>
				</footer>
			</article>
		`;
	}
}

if (typeof customElements !== "undefined" && !customElements.get(TAG)) {
	customElements.define(TAG, SlotCard);
}

const SLOT_OPTIONS = [
	{ key: "title", label: "title slot" },
	{ key: "body", label: "body slot" },
	{ key: "footer", label: "footer slot" },
] as const;

type SlotKey = (typeof SLOT_OPTIONS)[number]["key"];

export function TemplateSlotsDemo() {
	const [clones, setClones] = useState(0);
	const [slots, setSlots] = useState<Record<SlotKey, boolean>>({
		title: true,
		body: true,
		footer: false,
	});
	const previewRef = useRef<HTMLDivElement>(null);

	const cloneTemplate = () => {
		const preview = previewRef.current;
		if (!preview) return;
		const template = document.createElement("template");
		template.innerHTML = TEMPLATE_HTML;
		preview.append(template.content.cloneNode(true));
		setClones((count) => count + 1);
	};

	const resetClones = () => {
		previewRef.current?.replaceChildren();
		setClones(0);
	};

	const toggleSlot = (key: SlotKey) => {
		setSlots((previous) => ({ ...previous, [key]: !previous[key] }));
	};

	const assigned = Object.values(slots).filter(Boolean).length;

	return (
		<DemoSection
			title="Demo 3: Templates and slots"
			description="A template is inert until its content is cloned into the document. Slots decide where light-DOM children land inside the shadow tree; an empty slot shows its fallback. The two panels are independent: cloning the template never fills a slot."
		>
			<div className="wc-template-demo space-y-5">
				<style>{`
					.wc-template-demo .wc-clone {
						display: flex;
						flex-direction: column;
						gap: 2px;
						padding: 10px 12px;
						border: 1px solid var(--color-amber-500);
						border-radius: 8px;
						background: color-mix(in oklab, var(--color-amber-500) 8%, transparent);
					}
					.wc-template-demo .wc-clone + .wc-clone { margin-top: 8px; }
					.wc-template-demo .wc-clone strong {
						font-size: 13px;
						color: var(--color-amber-300);
					}
					.wc-template-demo .wc-clone span {
						font-size: 12px;
						color: var(--color-zinc-400);
					}
				`}</style>

				<div className="grid gap-4 md:grid-cols-2">
					<div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4">
						<div className="flex items-center justify-between">
							<div className="text-xs uppercase tracking-wider text-zinc-500">
								&lt;template&gt; clone preview
							</div>
							<span className="text-xs text-amber-300">
								{clones} clone{clones === 1 ? "" : "s"}
							</span>
						</div>
						<div
							ref={previewRef}
							className="mt-3 min-h-24 rounded-md border border-dashed border-zinc-700 p-2"
						/>
						{clones === 0 && (
							<p className="mt-2 text-xs text-zinc-500">
								Nothing is rendered. The template's content sits in a
								DocumentFragment.
							</p>
						)}
						<div className="mt-3 flex gap-2">
							<button
								type="button"
								onClick={cloneTemplate}
								className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-300 hover:bg-amber-500/20"
							>
								Clone template
							</button>
							<button
								type="button"
								onClick={resetClones}
								className="rounded-lg border border-zinc-700 px-3 py-2 text-xs text-zinc-400 hover:bg-zinc-900"
							>
								Clear clones
							</button>
						</div>
					</div>

					<div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4">
						<div className="flex items-center justify-between">
							<div className="text-xs uppercase tracking-wider text-zinc-500">
								&lt;slot&gt; projection (checkbox-driven)
							</div>
							<span className="text-xs text-orange-300">
								{assigned} of 3 assigned
							</span>
						</div>
						<div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-zinc-300">
							{SLOT_OPTIONS.map((option) => (
								<label key={option.key} className="flex items-center gap-2">
									<input
										type="checkbox"
										checked={slots[option.key]}
										onChange={() => toggleSlot(option.key)}
										className="accent-orange-400"
									/>
									{option.label}
								</label>
							))}
						</div>
						<div className="mt-3">
							<demo-slot-card>
								{slots.title && (
									<span slot="title">Live title from the light DOM</span>
								)}
								{slots.body && (
									<p slot="body">
										This paragraph was written outside the shadow root.
									</p>
								)}
								{slots.footer && <span slot="footer">Slotted footer</span>}
							</demo-slot-card>
						</div>
						<p className="mt-2 text-xs text-zinc-500">
							Only this card's own children are projected. The template clones
							on the left are a separate subtree, so no slot receives them.
						</p>
					</div>
				</div>

				<ShikiCode
					language="html"
					showLineNumbers={false}
					className="text-xs"
					code={`<template id="card">
  <article>
    <slot name="title">Untitled card</slot>
    <slot name="body">No content.</slot>
  </article>
</template>

<script>
  class SlotCard extends HTMLElement {
    constructor() {
      super();
      const template = document.getElementById("card");
      this.attachShadow({ mode: "open" })
        .append(template.content.cloneNode(true));
    }
  }
  customElements.define("demo-slot-card", SlotCard);
</script>

<demo-slot-card>
  <h4 slot="title">Live title from the light DOM</h4>
</demo-slot-card>`}
				/>
			</div>
		</DemoSection>
	);
}
