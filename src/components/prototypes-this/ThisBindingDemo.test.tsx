/// <reference types="@testing-library/jest-dom/vitest" />
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("../shared/ShikiCode", () => ({
	ShikiCode: ({ code }: { code: string }) => <pre>{code}</pre>,
}));

import { ThisBindingDemo } from "./ThisBindingDemo";

describe("ThisBindingDemo", () => {
	it("switches the this reading and rule when the new call site is picked", () => {
		render(<ThisBindingDemo />);

		expect(screen.getByTestId("this-value")).toHaveTextContent("undefined");
		expect(
			screen.getByText(/No receiver at the call site/i),
		).toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: "new" }));

		expect(screen.getByTestId("this-value")).toHaveTextContent("new DemoDog");
		expect(screen.getByText(/new creates an object/i)).toBeInTheDocument();
	}, 15_000);
});
