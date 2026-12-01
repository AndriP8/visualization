/// <reference types="@testing-library/jest-dom/vitest" />
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { TokenBucketDemo } from "./TokenBucketDemo";

describe("TokenBucketDemo", () => {
	it("accepts a burst until empty, then rejects and refills one token", async () => {
		const user = userEvent.setup();
		render(<TokenBucketDemo />);

		await user.click(screen.getByRole("button", { name: "Send 5 requests" }));

		expect(screen.getByTestId("token-count")).toHaveTextContent("0 / 5");
		expect(screen.getByTestId("accepted-count")).toHaveTextContent("5");
		expect(screen.getByTestId("rejected-count")).toHaveTextContent("0");

		await user.click(screen.getByRole("button", { name: "Send 1 request" }));
		expect(screen.getByTestId("accepted-count")).toHaveTextContent("5");
		expect(screen.getByTestId("rejected-count")).toHaveTextContent("1");

		await user.click(screen.getByRole("button", { name: "Refill one tick" }));
		expect(screen.getByTestId("token-count")).toHaveTextContent("1 / 5");

		await user.click(screen.getByRole("button", { name: "Send 1 request" }));
		expect(screen.getByTestId("accepted-count")).toHaveTextContent("6");
		expect(screen.getByTestId("rejected-count")).toHaveTextContent("1");
	});
});
