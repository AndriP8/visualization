import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DataLoaderDemo } from "./DataLoaderDemo";
import { JoinVsBatchDemo } from "./JoinVsBatchDemo";
import { NestedNPlusOneDemo } from "./NestedNPlusOneDemo";
import { NPlusOneDemo } from "./NPlusOneDemo";
import { QueryLogDetectorDemo } from "./QueryLogDetectorDemo";

describe("NPlusOneDemo", () => {
	it("replaces ten author lookups with one eager batch", () => {
		render(<NPlusOneDemo />);

		expect(screen.queryByText("11 queries")).not.toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: "Run query plan" }));
		expect(screen.getByText("11 queries")).toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: "Eager loading" }));
		expect(screen.getByText("2 queries")).toBeInTheDocument();
	}, 30000);
});

describe("NestedNPlusOneDemo", () => {
	it("collapses the nested levels to three queries", () => {
		render(<NestedNPlusOneDemo />);

		expect(screen.getByText("41 queries")).toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: "Batch both levels" }));

		expect(screen.getByText("3 queries")).toBeInTheDocument();
	});
});

describe("DataLoaderDemo", () => {
	it("separates coalesced keys from cache hits", () => {
		render(<DataLoaderDemo />);

		expect(screen.getAllByText("1 query").length).toBeGreaterThan(0);
		expect(screen.getAllByText(/0 cache hits/).length).toBeGreaterThan(0);
		expect(screen.getAllByText(/5 coalesced/).length).toBeGreaterThan(0);

		fireEvent.click(screen.getByRole("button", { name: "2 ms" }));

		expect(screen.getAllByText("3 queries").length).toBeGreaterThan(0);
		expect(screen.getAllByText(/5 cache hits/).length).toBeGreaterThan(0);
	});
});

describe("JoinVsBatchDemo", () => {
	it("moves the winner as the one-to-many set grows", () => {
		render(<JoinVsBatchDemo />);

		expect(screen.getByText("Join wins at this size")).toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: "8" }));

		expect(screen.getByText("Batching wins at this size")).toBeInTheDocument();
	});
});

describe("QueryLogDetectorDemo", () => {
	it("clears the candidate when the fixed log is selected", () => {
		render(<QueryLogDetectorDemo />);

		expect(screen.getByText("N+1 candidate found")).toBeInTheDocument();

		fireEvent.click(screen.getByRole("button", { name: "Fixed blog feed" }));

		expect(screen.getByText("No N+1 candidate")).toBeInTheDocument();
	});
});
