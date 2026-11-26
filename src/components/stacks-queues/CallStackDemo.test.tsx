/// <reference types="@testing-library/jest-dom/vitest" />
import {
	act,
	fireEvent,
	render,
	screen,
	waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CallStackDemo } from "./CallStackDemo";

function stackPanel(): HTMLElement {
	const heading = screen.getByText("Call stack");
	const panel = heading.parentElement;
	if (!panel) throw new Error("stack panel not found");
	return panel;
}

describe("CallStackDemo", () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it("pushes frames on call and pops them on return", async () => {
		const user = userEvent.setup();
		render(<CallStackDemo />);

		const step = screen.getByRole("button", { name: "Step" });
		for (let i = 0; i < 3; i += 1) await user.click(step);

		expect(screen.getByRole("log")).toHaveTextContent("greet calls formatName");
		expect(stackPanel()).toHaveTextContent("formatName()");

		await user.click(step);

		expect(screen.getByRole("log")).toHaveTextContent("formatName() · returns");
		await waitFor(() =>
			expect(stackPanel()).not.toHaveTextContent("formatName()"),
		);
		expect(stackPanel()).toHaveTextContent("greet()");
	});

	it("highlights the line the current step is running", async () => {
		const user = userEvent.setup();
		const { container } = render(<CallStackDemo />);

		const step = screen.getByRole("button", { name: "Step" });
		for (let i = 0; i < 3; i += 1) await user.click(step);

		await waitFor(() =>
			expect(container.querySelector('[data-line="11"]')).toHaveClass(
				"shiki-active-line",
			),
		);
	});

	it("keeps stepping on its own and follows the speed control", () => {
		vi.useFakeTimers();
		render(<CallStackDemo />);

		fireEvent.click(screen.getByRole("button", { name: "Run script" }));
		expect(screen.getByRole("log")).toHaveTextContent("main()");

		act(() => vi.advanceTimersByTime(1000));
		expect(screen.getByRole("log")).toHaveTextContent("greet()");

		fireEvent.click(screen.getByRole("button", { name: "2x" }));
		act(() => vi.advanceTimersByTime(500));
		expect(screen.getByRole("log")).toHaveTextContent("formatName()");
	});
});
