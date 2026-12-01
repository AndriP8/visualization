/// <reference types="@testing-library/jest-dom/vitest" />
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { DurabilityDemo } from "./DurabilityDemo";

describe("DurabilityDemo", () => {
	it("recovers committed rows while the memory-only copy is lost", async () => {
		const user = userEvent.setup();
		render(<DurabilityDemo />);

		await user.click(screen.getByRole("button", { name: "Write a row" }));
		await user.click(screen.getByRole("button", { name: "Write a row" }));
		await user.click(
			screen.getByRole("button", { name: "Commit transaction" }),
		);
		await user.click(screen.getByRole("button", { name: "Crash the process" }));

		expect(screen.getByTestId("recovered-count")).toHaveTextContent("2 rows");
		expect(screen.getByTestId("memory-lost-count")).toHaveTextContent("2 rows");
		expect(screen.getByTestId("commit-point")).toHaveTextContent("LSN 4");
	}, 30000);

	it("discards an uncommitted transaction at the crash", async () => {
		const user = userEvent.setup();
		render(<DurabilityDemo />);

		await user.click(screen.getByRole("button", { name: "Write a row" }));
		await user.click(screen.getByRole("button", { name: "Crash the process" }));

		expect(screen.getByTestId("recovered-count")).toHaveTextContent("0 rows");
		expect(screen.getByTestId("memory-lost-count")).toHaveTextContent("0 rows");
		expect(
			screen.getByText(/Uncommitted updates discarded in this model: 1/),
		).toBeInTheDocument();
		expect(screen.getByText("none")).toBeInTheDocument();
	}, 30000);
});
