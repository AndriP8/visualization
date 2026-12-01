/// <reference types="@testing-library/jest-dom/vitest" />
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ModuleGraphDemo } from "./ModuleGraphDemo";

describe("ModuleGraphDemo", () => {
	it("removes modules only reachable through unused exports", () => {
		render(<ModuleGraphDemo />);

		expect(screen.getByText("9 of 9")).toBeInTheDocument();
		expect(screen.getByText("134 KB")).toBeInTheDocument();
		expect(screen.queryAllByText("Removed")).toHaveLength(0);

		fireEvent.click(
			screen.getByRole("button", { name: "Turn tree shaking on" }),
		);

		expect(screen.getByText("7 of 9")).toBeInTheDocument();
		expect(screen.getByText("42 KB")).toBeInTheDocument();
		expect(screen.getByText("92 KB")).toBeInTheDocument();
		expect(screen.getAllByText("Removed")).toHaveLength(2);
		expect(screen.getByText("editor.tsx")).toBeInTheDocument();
	});
});
