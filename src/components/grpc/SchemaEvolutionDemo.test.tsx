/// <reference types="@testing-library/jest-dom/vitest" />
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { SchemaEvolutionDemo } from "./SchemaEvolutionDemo";

vi.mock("../shared/ShikiCode", () => ({
	ShikiCode: ({ code }: { code: string }) => <pre>{code}</pre>,
}));

describe("SchemaEvolutionDemo", () => {
	it("flags a reused tag as breaking, then accepts the reserved removal", () => {
		render(<SchemaEvolutionDemo />);

		expect(screen.getByText("Compatible")).toBeInTheDocument();

		fireEvent.click(
			screen.getByRole("button", { name: "Reuse tag 3 for phone" }),
		);

		expect(screen.getByText("Breaking")).toBeInTheDocument();
		expect(
			screen.getByText(/decodes "ada@example.com" as phone/),
		).toBeInTheDocument();
		expect(screen.queryByText("Compatible")).not.toBeInTheDocument();

		fireEvent.click(
			screen.getByRole("button", { name: "Remove email, reserve 3" }),
		);

		expect(screen.getByText("Compatible")).toBeInTheDocument();
		expect(screen.getByText("3 reserved")).toBeInTheDocument();
		expect(screen.queryByText("Breaking")).not.toBeInTheDocument();
	}, 30000);
});
