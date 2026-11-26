/// <reference types="@testing-library/jest-dom/vitest" />
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { JoinCostComparisonDemo } from "./JoinCostComparisonDemo";

describe("JoinCostComparisonDemo", () => {
	it("switches the winner when the inner index is enabled", async () => {
		const user = userEvent.setup();
		render(<JoinCostComparisonDemo />);

		expect(screen.getByTestId("cost-nested-loop")).toHaveTextContent("30");
		expect(screen.getByTestId("cost-hash")).toHaveTextContent("11");
		expect(screen.getByTestId("cost-merge")).toHaveTextContent("44");
		expect(screen.getByTestId("winner-hash")).toBeInTheDocument();

		await user.click(screen.getByRole("checkbox", { name: /index on/i }));

		expect(screen.getByTestId("cost-nested-loop")).toHaveTextContent("6");
		expect(screen.getByTestId("winner-nested-loop")).toBeInTheDocument();
		expect(screen.queryByTestId("winner-hash")).not.toBeInTheDocument();
	});

	it("does not claim the inner index for a nested-loop scan tie", () => {
		render(<JoinCostComparisonDemo />);

		fireEvent.change(screen.getByLabelText("Employees rows"), {
			target: { value: "2" },
		});
		fireEvent.change(screen.getByLabelText("Projects rows"), {
			target: { value: "2" },
		});

		expect(screen.getByTestId("winner-nested-loop")).toBeInTheDocument();
		expect(screen.getByTestId("winner-hash")).toBeInTheDocument();
		expect(screen.getByText(/scans the inner table/i)).toBeInTheDocument();
		expect(screen.queryByText(/uses the inner index/i)).not.toBeInTheDocument();
	});
});
