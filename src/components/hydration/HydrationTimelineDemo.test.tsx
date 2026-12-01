/// <reference types="@testing-library/jest-dom/vitest" />
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { HydrationTimelineDemo } from "./HydrationTimelineDemo";

describe("HydrationTimelineDemo", () => {
	it("ignores clicks before hydration and counts them after", async () => {
		const user = userEvent.setup();
		render(<HydrationTimelineDemo />);

		expect(screen.getByText(/Stage 2 of 5/)).toBeInTheDocument();

		await user.click(screen.getByRole("button", { name: "Click counter" }));

		expect(screen.getByText("Ignored clicks: 1")).toBeInTheDocument();
		expect(screen.getByText("Count: 0")).toBeInTheDocument();

		for (let step = 0; step < 3; step++) {
			await user.click(screen.getByRole("button", { name: "Step forward" }));
		}

		expect(screen.getByText(/Stage 5 of 5/)).toBeInTheDocument();

		await user.click(screen.getByRole("button", { name: "Click counter" }));

		expect(screen.getByText("Count: 1")).toBeInTheDocument();
	});

	it("shows an unpainted preview at stage 0", async () => {
		const user = userEvent.setup();
		render(<HydrationTimelineDemo />);

		await user.click(screen.getByRole("button", { name: "Reset timeline" }));

		expect(screen.getByText(/HTML received/)).toBeInTheDocument();
		expect(
			screen.queryByRole("button", { name: "Click counter" }),
		).not.toBeInTheDocument();
	});
});
