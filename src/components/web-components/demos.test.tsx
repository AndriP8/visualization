/// <reference types="@testing-library/jest-dom/vitest" />
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AttributePropertyDemo } from "./AttributePropertyDemo";
import { EventBoundaryDemo } from "./EventBoundaryDemo";
import { LifecycleDemo } from "./LifecycleDemo";
import { ShadowDomDemo } from "./ShadowDomDemo";
import { StylingHooksDemo } from "./StylingHooksDemo";
import { TemplateSlotsDemo } from "./TemplateSlotsDemo";

describe("LifecycleDemo", () => {
	it("upgrades the waiting tag and logs its lifecycle callbacks", async () => {
		const user = userEvent.setup();
		render(<LifecycleDemo />);

		expect(screen.getByText(/no shadow root/i)).toBeInTheDocument();

		await user.click(screen.getByRole("button", { name: "Define element" }));
		expect(screen.getByText("constructor()")).toBeInTheDocument();
		expect(screen.getByText("connectedCallback()")).toBeInTheDocument();

		await user.click(
			screen.getByRole("button", { name: "Change count attribute" }),
		);
		expect(
			screen.getByText(/attributeChangedCallback\(count, null → 1\)/),
		).toBeInTheDocument();

		await user.click(
			screen.getByRole("button", { name: "Set ignored attribute" }),
		);
		expect(screen.getByText('"a"')).toBeInTheDocument();
		expect(
			screen.queryByText(/attributeChangedCallback\(data-note/),
		).not.toBeInTheDocument();

		await user.click(
			screen.getByRole("button", { name: "Remove from document" }),
		);
		expect(screen.getByText("disconnectedCallback()")).toBeInTheDocument();

		await user.click(screen.getByRole("button", { name: "Re-insert element" }));
		expect(screen.getAllByText("connectedCallback()")).toHaveLength(2);
	});
});

describe("ShadowDomDemo", () => {
	it("keeps the secret node inside the shadow root and out of host queries", async () => {
		const user = userEvent.setup();
		const { container } = render(<ShadowDomDemo />);
		const host = container.querySelector("shadow-probe") as HTMLElement;

		expect(host.querySelector(".secret")).toBeNull();
		expect(host.shadowRoot?.querySelector(".secret")).toBeInTheDocument();
		expect(screen.getByText(/→ null/)).toBeInTheDocument();

		await user.click(
			screen.getByRole("button", { name: "host.shadowRoot.querySelector" }),
		);

		expect(screen.getByText(/→ found the span/)).toBeInTheDocument();
	});
});

describe("TemplateSlotsDemo", () => {
	it("clones the inert template and reassigns named slots", async () => {
		const user = userEvent.setup();
		const { container } = render(<TemplateSlotsDemo />);
		const host = container.querySelector("demo-slot-card") as HTMLElement;
		const bodySlot = host.shadowRoot?.querySelector(
			'slot[name="body"]',
		) as HTMLSlotElement;

		expect(host.shadowRoot?.querySelectorAll("slot")).toHaveLength(3);
		expect(bodySlot.assignedNodes()).toHaveLength(1);

		await user.click(screen.getByRole("button", { name: "Clone template" }));
		await user.click(screen.getByRole("button", { name: "Clone template" }));

		expect(container.querySelectorAll(".wc-clone")).toHaveLength(2);
		expect(screen.getByText("2 clones")).toBeInTheDocument();

		await user.click(screen.getByRole("checkbox", { name: "body slot" }));
		expect(host.querySelector('[slot="body"]')).toBeNull();
		expect(bodySlot.assignedNodes()).toHaveLength(0);

		await user.click(screen.getByRole("button", { name: "Clear clones" }));
		expect(container.querySelectorAll(".wc-clone")).toHaveLength(0);
	});
});

describe("AttributePropertyDemo", () => {
	it("only fires the observed callback for the attribute path", async () => {
		const user = userEvent.setup();
		const { container } = render(<AttributePropertyDemo />);
		const table = screen.getByRole("table");
		const host = container.querySelector("attribute-probe") as HTMLElement;

		await user.click(
			screen.getByRole("button", { name: "Set count attribute" }),
		);
		expect(within(table).getAllByText("7")).toHaveLength(2);
		expect(screen.getByText("1 call")).toBeInTheDocument();

		await user.click(
			screen.getByRole("button", { name: "Set count property" }),
		);
		expect(within(table).getByText("7")).toBeInTheDocument();
		expect(within(table).getByText("9")).toBeInTheDocument();
		expect(host.getAttribute("count")).toBe("7");
		expect(screen.getByText("1 call")).toBeInTheDocument();

		await user.click(
			screen.getByRole("button", { name: "Set payload property" }),
		);
		expect(
			within(table).getByText('{"tier":"gold","seats":2}'),
		).toBeInTheDocument();
		expect(host.getAttribute("payload")).toBeNull();

		await user.click(
			screen.getByRole("button", { name: "Set payload attribute" }),
		);
		expect(within(table).getByText("[object Object]")).toBeInTheDocument();
		expect(
			within(table).getByText('{"tier":"gold","seats":2}'),
		).toBeInTheDocument();
		expect(screen.getByText("1 call")).toBeInTheDocument();
	});
});

describe("StylingHooksDemo", () => {
	it("passes custom properties and parts through while page rules stay blocked", async () => {
		const user = userEvent.setup();
		const { container } = render(<StylingHooksDemo />);
		const host = container.querySelector("styling-probe") as HTMLElement;

		await user.click(screen.getByRole("button", { name: "Rose" }));

		expect(screen.getByRole("button", { name: "Rose" })).toHaveAttribute(
			"aria-pressed",
			"true",
		);
		expect(host.getAttribute("style")).toContain("var(--color-rose-500)");

		await user.click(
			screen.getByRole("checkbox", { name: /exposed part with ::part/ }),
		);
		expect(screen.getByText("Styled")).toBeInTheDocument();

		await user.click(
			screen.getByRole("checkbox", { name: /global .inner rule/ }),
		);
		expect(screen.getByText("Blocked by boundary")).toBeInTheDocument();
	});
});

describe("EventBoundaryDemo", () => {
	const zone = (container: HTMLElement, id: string) =>
		container.querySelector(`[data-zone="${id}"]`) as HTMLElement;

	it("retargets the event outside and hides it when composed is off", async () => {
		const user = userEvent.setup();
		const { container } = render(<EventBoundaryDemo />);
		const host = container.querySelector("event-probe") as HTMLElement;
		const button = host.shadowRoot?.querySelector("button") as HTMLElement;

		await user.click(button);

		expect(zone(container, "inside")).toHaveTextContent("last target: button");
		expect(zone(container, "host")).toHaveTextContent(
			"last target: event-probe",
		);
		expect(zone(container, "outer")).toHaveTextContent(
			"last target: event-probe",
		);
		expect(screen.getByText(/3 hits logged/)).toBeInTheDocument();

		await user.click(screen.getByRole("button", { name: "Clear log" }));
		await user.click(screen.getByRole("checkbox", { name: "composed" }));
		await user.click(button);

		expect(zone(container, "inside")).toHaveTextContent("last target: button");
		expect(zone(container, "host")).toHaveTextContent("0");
		expect(zone(container, "outer")).toHaveTextContent("0");
		expect(screen.getByText(/1 hit logged/)).toBeInTheDocument();
	});

	it("keeps zone totals after the delivery log fills", async () => {
		const user = userEvent.setup();
		const { container } = render(<EventBoundaryDemo />);
		const host = container.querySelector("event-probe") as HTMLElement;
		const button = host.shadowRoot?.querySelector("button") as HTMLElement;

		for (let index = 0; index < 3; index += 1) {
			await user.click(button);
		}

		expect(zone(container, "inside")).toHaveTextContent("3");
		expect(zone(container, "host")).toHaveTextContent("3");
		expect(zone(container, "outer")).toHaveTextContent("3");
		expect(screen.getByText("9 hits logged")).toBeInTheDocument();
		expect(container.querySelectorAll("ol > li")).toHaveLength(8);
	});
});
