/// <reference types="@testing-library/jest-dom/vitest" />
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { LinkInterceptionDemo } from "./LinkInterceptionDemo";
import { NestedRoutesDemo } from "./NestedRoutesDemo";
import { RouteGuardDemo } from "./RouteGuardDemo";
import { ScrollRestorationDemo } from "./ScrollRestorationDemo";

vi.mock("../shared/ShikiCode", () => ({
	ShikiCode: ({ code }: { code: string }) => <pre>{code}</pre>,
}));

describe("client routing demos", () => {
	it("names the page that was actually opened in the scroll demo", () => {
		render(<ScrollRestorationDemo />);

		fireEvent.click(screen.getByRole("button", { name: "Open reference" }));

		expect(
			screen.getByText(/API Reference is a new history entry/),
		).toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: "Back" }));

		expect(screen.getByText(/Restored/)).toBeInTheDocument();
	});

	it("does not report a remount when the active nested route is clicked", () => {
		render(<NestedRoutesDemo />);

		fireEvent.click(screen.getByRole("button", { name: "Open Profile" }));

		expect(screen.getByText("Same route")).toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: "Open Billing" }));

		expect(screen.getByText("Layout reused")).toBeInTheDocument();
		expect(screen.getByText(/mounted 2×/)).toBeInTheDocument();
	});

	it("shows the guard loop after opening /account and toggling the guard", () => {
		render(<RouteGuardDemo />);

		fireEvent.click(screen.getByRole("button", { name: "Open /account" }));

		expect(screen.getByText(/Login page/)).toBeInTheDocument();

		fireEvent.click(
			screen.getByRole("button", { name: "Bug: guard also protects /login" }),
		);

		expect(screen.getByText("Redirect loop")).toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

		expect(screen.getByText(/Account page/)).toBeInTheDocument();
	});

	it("leaves external and middle clicks to the browser", () => {
		render(<LinkInterceptionDemo />);

		fireEvent.click(
			screen.getByRole("button", { name: "External other.example" }),
		);
		fireEvent.click(
			screen.getByRole("link", { name: "External other.example" }),
		);

		expect(screen.getByText(/Browser leaves the app/)).toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: "Internal /docs" }));
		fireEvent(
			screen.getByRole("link", { name: "Internal /docs" }),
			new MouseEvent("auxclick", {
				bubbles: true,
				cancelable: true,
				button: 1,
			}),
		);

		expect(screen.getByText(/Browser opens a new tab/)).toBeInTheDocument();

		fireEvent(
			screen.getByRole("link", { name: "Internal /docs" }),
			new MouseEvent("auxclick", {
				bubbles: true,
				cancelable: true,
				button: 2,
			}),
		);

		expect(
			screen.getByText(/Browser opens the context menu/),
		).toBeInTheDocument();
	});

	it("reports Alt-click as a download", () => {
		render(<LinkInterceptionDemo />);

		fireEvent.click(screen.getByRole("button", { name: "Alt" }));
		fireEvent.click(screen.getByRole("link", { name: "Internal /docs" }));

		expect(screen.getByText(/downloads the target/)).toBeInTheDocument();
	});
});
