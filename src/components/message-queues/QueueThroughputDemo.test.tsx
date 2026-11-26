/// <reference types="@testing-library/jest-dom/vitest" />
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { QueueThroughputDemo } from "./QueueThroughputDemo";

describe("QueueThroughputDemo", () => {
	it("drops new messages at capacity when the consumer is paused", async () => {
		const user = userEvent.setup();
		render(<QueueThroughputDemo />);

		fireEvent.change(screen.getByRole("slider", { name: /Produce rate/i }), {
			target: { value: "3" },
		});
		fireEvent.change(screen.getByRole("slider", { name: /Consume rate/i }), {
			target: { value: "0" },
		});
		fireEvent.change(screen.getByRole("slider", { name: /Queue capacity/i }), {
			target: { value: "2" },
		});

		await user.click(screen.getByRole("button", { name: "Drop newest" }));
		await user.click(screen.getByRole("button", { name: "Step one tick" }));

		expect(screen.getByTestId("queue-depth")).toHaveTextContent("2 / 2");
		expect(screen.getByTestId("dropped-count")).toHaveTextContent("1");
		expect(screen.getByTestId("blocked-count")).toHaveTextContent("0");
	});

	it("fills the bar and builds a backlog under block", async () => {
		const user = userEvent.setup();
		render(<QueueThroughputDemo />);

		const step = screen.getByRole("button", { name: "Step one tick" });
		for (let tick = 0; tick < 7; tick++) {
			await user.click(step);
		}

		expect(screen.getByTestId("queue-depth")).toHaveTextContent("6 / 6");
		expect(screen.getByTestId("backlog-count")).toHaveTextContent("1");
	});
});
