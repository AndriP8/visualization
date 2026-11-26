/// <reference types="@testing-library/jest-dom/vitest" />
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { CredentialsTrapDemo } from "./CredentialsTrapDemo";

describe("CredentialsTrapDemo", () => {
	it("blocks the wildcard with credentials and allows an exact origin", async () => {
		const user = userEvent.setup();
		render(<CredentialsTrapDemo />);

		expect(
			screen.getByText(/^Allowed — the page can read the response\./),
		).toBeInTheDocument();

		await user.click(screen.getByLabelText(/Send credentials/));

		expect(
			screen.getByText(
				/^Blocked — the browser hides the response from the page\./,
			),
		).toBeInTheDocument();
		expect(screen.getByText(/wildcard cannot stand in/)).toBeInTheDocument();

		await user.click(screen.getByRole("button", { name: "Exact origin" }));

		expect(
			screen.getByText(/^Allowed — the page can read the response\./),
		).toBeInTheDocument();
	});
});
