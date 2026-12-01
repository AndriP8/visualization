/// <reference types="@testing-library/jest-dom/vitest" />
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { HistoryStackDemo } from "./HistoryStackDemo";

describe("HistoryStackDemo", () => {
	it("pushes, goes back, and replaces entries", () => {
		render(<HistoryStackDemo />);

		const currentUrl = () => screen.getByLabelText("History current URL");
		const entriesStat = screen.getByText("History entries").parentElement;

		expect(currentUrl()).toHaveTextContent(/^\/$/);
		expect(
			within(entriesStat as HTMLElement).getByText("1"),
		).toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: "Open /docs" }));
		expect(currentUrl()).toHaveTextContent("/docs");
		expect(
			within(entriesStat as HTMLElement).getByText("2"),
		).toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: "Back" }));
		expect(currentUrl()).toHaveTextContent(/^\/$/);

		fireEvent.click(screen.getByRole("button", { name: "Forward" }));
		expect(currentUrl()).toHaveTextContent("/docs");

		fireEvent.click(
			screen.getByRole("button", { name: "Replace with /docs/settings" }),
		);
		expect(currentUrl()).toHaveTextContent("/docs/settings");
		expect(
			within(entriesStat as HTMLElement).getByText("2"),
		).toBeInTheDocument();
	}, 15_000);
});
