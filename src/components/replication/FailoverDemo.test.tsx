/// <reference types="@testing-library/jest-dom/vitest" />
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { FailoverDemo } from "./FailoverDemo";

describe("FailoverDemo", () => {
	it("keeps every acknowledged write when the leader fails under sync replication", async () => {
		const user = userEvent.setup();
		render(<FailoverDemo />);

		await user.click(screen.getByRole("button", { name: "Sync replication" }));
		await user.click(screen.getByRole("button", { name: "Kill leader" }));
		await user.click(
			screen.getByRole("button", { name: "Promote follower A" }),
		);

		expect(screen.getByText("0 writes lost")).toBeInTheDocument();
		expect(screen.getByText("12 ms")).toBeInTheDocument();
		expect(screen.getByText("Old leader write log")).toBeInTheDocument();
		expect(
			screen.getByText("2 writes behind the new leader"),
		).toBeInTheDocument();
	});

	it("loses acknowledged writes when a lagging follower is promoted under async replication", async () => {
		const user = userEvent.setup();
		render(<FailoverDemo />);

		await user.click(screen.getByRole("button", { name: "Kill leader" }));
		await user.click(
			screen.getByRole("button", { name: "Promote follower A" }),
		);

		expect(screen.getByText("2 writes lost")).toBeInTheDocument();
		expect(screen.queryByText("2 writes behind")).not.toBeInTheDocument();
	});

	it("shows no failover errors until the leader is killed", async () => {
		const user = userEvent.setup();
		render(<FailoverDemo />);

		const card = screen.getByText(
			"Client errors during failover",
		).parentElement;
		expect(card).toHaveTextContent("0");

		await user.click(screen.getByRole("button", { name: "Kill leader" }));
		expect(card).toHaveTextContent("2 writes failed");
	});
});
