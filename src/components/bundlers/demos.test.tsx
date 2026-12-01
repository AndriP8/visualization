/// <reference types="@testing-library/jest-dom/vitest" />
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CodeSplittingDemo } from "./CodeSplittingDemo";
import { ContentHashDemo } from "./ContentHashDemo";
import { DevVsProdDemo } from "./DevVsProdDemo";
import { TreeShakingDemo } from "./TreeShakingDemo";

vi.mock("../shared/ShikiCode", () => ({
	ShikiCode: ({ code }: { code: string }) => <pre>{code}</pre>,
}));

describe("TreeShakingDemo", () => {
	it("keeps named imports small, dynamic access whole, and side effects bounded", () => {
		render(<TreeShakingDemo />);

		expect(screen.getByText("32 KB shipped of 120 KB")).toBeInTheDocument();

		fireEvent.click(
			screen.getByRole("button", { name: "Dynamic namespace access" }),
		);
		expect(screen.getByText("120 KB shipped of 120 KB")).toBeInTheDocument();

		fireEvent.click(
			screen.getByRole("checkbox", {
				name: "Library registers icons on import",
			}),
		);
		expect(screen.getByText("124 KB shipped of 124 KB")).toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: "Named imports" }));
		expect(screen.getByText("36 KB shipped of 124 KB")).toBeInTheDocument();
		expect(screen.getAllByText("Removed")).toHaveLength(5);
	});
});

describe("CodeSplittingDemo", () => {
	it("switches the notice with the bundle mode and subtracts the loaded chart", () => {
		render(<CodeSplittingDemo />);

		expect(
			screen.getByText(/cuts the first load from 250 KB to 100 KB/),
		).toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: "One bundle" }));

		expect(
			screen.getByText(/One bundle downloads all 250 KB/),
		).toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: "Route chunks" }));
		fireEvent.click(screen.getByRole("button", { name: "Load chart chunk" }));

		expect(screen.getAllByText("100 KB").length).toBeGreaterThan(0);
	});
});

describe("ContentHashDemo", () => {
	it("changes the edited chunk and the HTML entry", () => {
		render(<ContentHashDemo />);

		expect(screen.getByText("0 KB")).toBeInTheDocument();

		fireEvent.click(
			screen.getByRole("button", { name: "Edit the settings module" }),
		);

		expect(screen.getAllByText("30 KB").length).toBeGreaterThan(0);
		expect(screen.getByText("172 KB")).toBeInTheDocument();
		expect(screen.getAllByText("New hash · fetch it")).toHaveLength(1);
		expect(screen.getByText("Revalidate · new hashes")).toBeInTheDocument();
	});
});

describe("DevVsProdDemo", () => {
	it("shows the edit cost for both build modes", () => {
		render(<DevVsProdDemo />);

		fireEvent.click(screen.getByRole("button", { name: "Edit a module" }));

		expect(screen.getByText("48 ms")).toBeInTheDocument();
		expect(screen.getByText("8.2 s")).toBeInTheDocument();
	});
});
