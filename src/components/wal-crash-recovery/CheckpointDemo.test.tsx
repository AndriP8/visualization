/// <reference types="@testing-library/jest-dom/vitest" />
import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CheckpointDemo } from "./CheckpointDemo";

describe("CheckpointDemo", () => {
	it("keeps the old recovery point when the checkpoint is aborted", () => {
		render(<CheckpointDemo />);

		const recoveryStart = () =>
			within(
				screen.getByText("Recovery starts at").parentElement as HTMLElement,
			);

		expect(recoveryStart().getByText("LSN 7")).toBeInTheDocument();

		fireEvent.click(
			screen.getByRole("button", { name: "Crash during checkpoint" }),
		);

		expect(screen.getByText("aborted before marker")).toBeInTheDocument();
		expect(
			screen.getByRole("button", { name: "Add committed transaction" }),
		).toBeDisabled();
		expect(
			screen.getByText(/recovery still starts at LSN 7/),
		).toBeInTheDocument();
		expect(recoveryStart().getByText("LSN 7")).toBeInTheDocument();
	});

	it("raises the recovery start after a completed checkpoint", () => {
		render(<CheckpointDemo />);

		fireEvent.click(
			screen.getByRole("button", { name: "Add committed transaction" }),
		);
		fireEvent.click(screen.getByRole("button", { name: "Run checkpoint" }));

		expect(
			within(
				screen.getByText("Recovery starts at").parentElement as HTMLElement,
			).getByText("LSN 17"),
		).toBeInTheDocument();
		expect(screen.queryByText("aborted before marker")).not.toBeInTheDocument();
	});
});
