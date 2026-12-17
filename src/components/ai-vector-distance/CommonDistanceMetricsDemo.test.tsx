import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { CommonDistanceMetricsDemo } from "./CommonDistanceMetricsDemo";

describe("CommonDistanceMetricsDemo", () => {
	it("reports cosine as undefined for a zero-length vector", () => {
		const { container } = render(<CommonDistanceMetricsDemo />);
		const sliders = screen.getAllByRole("slider");

		fireEvent.change(sliders[0], { target: { value: "0" } });
		fireEvent.change(sliders[1], { target: { value: "0" } });

		expect(container.textContent).toContain("θ = undefined");
	});
});
