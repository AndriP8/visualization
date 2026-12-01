/// <reference types="@testing-library/jest-dom/vitest" />
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { GroupCommitDemo } from "./GroupCommitDemo";

describe("GroupCommitDemo", () => {
	it("does not claim a gain when batching is off", () => {
		render(<GroupCommitDemo />);

		fireEvent.change(screen.getByLabelText("Commits per batch"), {
			target: { value: "1" },
		});

		expect(screen.getAllByText(/No batching/).length).toBeGreaterThan(0);
		expect(
			screen.queryByText(/fsyncs drop from 64 to 64/),
		).not.toBeInTheDocument();
	});
});
