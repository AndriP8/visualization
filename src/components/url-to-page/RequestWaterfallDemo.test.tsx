/// <reference types="@testing-library/jest-dom/vitest" />
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { RequestWaterfallDemo } from "./RequestWaterfallDemo";

describe("RequestWaterfallDemo", () => {
	it("removes the DNS and handshake bars but keeps redirects when the connection is reused", async () => {
		const user = userEvent.setup();
		render(<RequestWaterfallDemo />);

		expect(screen.getByText("DNS lookup")).toBeInTheDocument();
		expect(screen.getByText("TCP handshake")).toBeInTheDocument();
		expect(screen.getByText("TLS 1.3 handshake")).toBeInTheDocument();
		expect(screen.getByText("Redirects")).toBeInTheDocument();
		const summary = screen.getByText(/First byte at/);
		expect(summary).toHaveTextContent("600 ms");

		await user.click(screen.getByRole("button", { name: "Reused connection" }));

		expect(screen.queryByText("DNS lookup")).not.toBeInTheDocument();
		expect(screen.queryByText("TCP handshake")).not.toBeInTheDocument();
		expect(screen.queryByText("TLS 1.3 handshake")).not.toBeInTheDocument();
		expect(screen.getByText("Redirects")).toBeInTheDocument();
		expect(summary).toHaveTextContent("400 ms");
		expect(summary).toHaveTextContent("200 ms saved");
	});
});
