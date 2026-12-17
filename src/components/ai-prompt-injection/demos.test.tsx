/// <reference types="@testing-library/jest-dom/vitest" />
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CodeVsDataComparisonDemo } from "./CodeVsDataComparisonDemo";
import { ContextConfusionDemo } from "./ContextConfusionDemo";
import { DualLlmDefenseDemo } from "./DualLlmDefenseDemo";
import { ExfiltrationChainDemo } from "./ExfiltrationChainDemo";

vi.mock("../shared/ShikiCode", () => ({
	ShikiCode: ({ code }: { code: string }) => <pre>{code}</pre>,
}));

describe("ai prompt injection demos", () => {
	it("leaks context data in the beacon demo and reveals output at context assembly", () => {
		render(<ExfiltrationChainDemo />);

		fireEvent.click(screen.getByRole("button", { name: "Next Step →" }));
		expect(screen.getByText("Retrieved Source Document")).toBeInTheDocument();
		expect(screen.getByText("SOURCE DATA")).toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: "Next Step →" }));
		expect(screen.getByText("MODEL OUTPUT")).toBeInTheDocument();
		expect(screen.getByText("TRANSFORMER INPUT")).toBeInTheDocument();
		expect(screen.getAllByText(/PROD_DB_KEY_992/).length).toBeGreaterThan(0);
		expect(screen.getAllByText(/alex@enterprise\.com/).length).toBeGreaterThan(
			0,
		);
	});

	it("scopes preset arrow keys to the preset buttons", () => {
		render(<ContextConfusionDemo />);

		const firstPreset = screen.getByRole("button", {
			name: /Direct Instruction Override/,
		});
		expect(firstPreset).toHaveAttribute("aria-pressed", "true");

		fireEvent.keyDown(document.body, { key: "ArrowRight" });
		expect(firstPreset).toHaveAttribute("aria-pressed", "true");

		fireEvent.keyDown(firstPreset, { key: "ArrowRight" });
		expect(
			screen.getByRole("button", { name: /Base64 Encoding Bypass/ }),
		).toHaveAttribute("aria-pressed", "true");
	});

	it("presents illustrative labels instead of measured guarantees", () => {
		render(<DualLlmDefenseDemo />);

		expect(screen.getByText("Reduced (Architectural)")).toBeInTheDocument();
		expect(screen.queryByText("Near Zero")).not.toBeInTheDocument();
	});

	it("qualifies the SQL comparison as value binding only", () => {
		render(<CodeVsDataComparisonDemo />);

		expect(screen.getByText("Bound values only")).toBeInTheDocument();
		expect(
			screen.getByText(/Prepared statements only bind values/),
		).toBeInTheDocument();
	});
});
