/// <reference types="@testing-library/jest-dom/vitest" />
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReplicationLagDemo } from "./ReplicationLagDemo";

describe("ReplicationLagDemo", () => {
	afterEach(() => {
		vi.useRealTimers();
	});

	it("keeps followers advancing while new writes keep arriving", () => {
		vi.useFakeTimers();
		render(<ReplicationLagDemo />);

		const append = screen.getByRole("button", { name: "Append write" });
		for (let index = 0; index < 3; index += 1) {
			fireEvent.click(append);
			act(() => vi.advanceTimersByTime(800));
		}
		fireEvent.click(append);
		act(() => vi.advanceTimersByTime(100));

		expect(screen.getAllByText("2 behind")).toHaveLength(2);
	});
});
