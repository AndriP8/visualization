/// <reference types="@testing-library/jest-dom/vitest" />
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OpenTelemetryTraceDemo } from "./OpenTelemetryTraceDemo";
import { PairwiseArenaDemo } from "./PairwiseArenaDemo";
import { PromptRegressionCiDemo } from "./PromptRegressionCiDemo";
import { RagTriadEvaluatorDemo } from "./RagTriadEvaluatorDemo";

vi.mock("../shared/ShikiCode", () => ({
	ShikiCode: ({ code }: { code: string }) => <pre>{code}</pre>,
}));

afterEach(() => {
	vi.useRealTimers();
});

describe("ai evals and observability demos", () => {
	it("does not fabricate scores for custom RAG Triad inputs", () => {
		render(<RagTriadEvaluatorDemo />);

		expect(screen.getByText(/Production Gate: Passed/)).toBeInTheDocument();
		fireEvent.change(screen.getByLabelText("User Query"), {
			target: { value: "A custom question" },
		});

		expect(
			screen.getByText("— Not Evaluated (Static Demo)"),
		).toBeInTheDocument();
		expect(
			screen.getByText(/Custom inputs are not scored here/),
		).toBeInTheDocument();
		expect(
			screen.queryByText(/Production Gate: Passed/),
		).not.toBeInTheDocument();
	});

	it("clears the previous CI run when switching prompt versions", () => {
		vi.useFakeTimers();
		const clearIntervalSpy = vi.spyOn(window, "clearInterval");
		const { unmount } = render(<PromptRegressionCiDemo />);

		fireEvent.click(
			screen.getByRole("button", { name: "v1.0 (Production Baseline)" }),
		);
		fireEvent.click(
			screen.getByRole("button", {
				name: "v2.1 (Fixed: Strict Schema Guard)",
			}),
		);

		expect(clearIntervalSpy).toHaveBeenCalled();
		act(() => {
			vi.advanceTimersByTime(180 * 4);
		});
		expect(screen.getByText("Approved (Merge Ready)")).toBeInTheDocument();

		unmount();
		expect(clearIntervalSpy.mock.calls.length).toBeGreaterThanOrEqual(3);
		clearIntervalSpy.mockRestore();
	});

	it("derives token totals and current semantic attributes from spans", () => {
		render(<OpenTelemetryTraceDemo />);

		expect(screen.getByText("1128")).toBeInTheDocument();
		fireEvent.click(screen.getByRole("button", { name: /Agent\.run\(\)/ }));
		expect(screen.getByText("gen_ai.provider.name")).toBeInTheDocument();
		fireEvent.click(
			screen.getByRole("button", {
				name: /LLM\.generate \(Plan & Tool Call\)/,
			}),
		);
		expect(screen.getByText("gen_ai.usage.input_tokens")).toBeInTheDocument();

		fireEvent.click(
			screen.getByRole("button", { name: "Tool Timeout & Error Recovery" }),
		);
		expect(screen.getByText("1212")).toBeInTheDocument();
	});

	it("records both presentation orders for the judge check", () => {
		vi.useFakeTimers();
		render(<PairwiseArenaDemo />);

		expect(screen.getByText("Not run")).toBeInTheDocument();
		fireEvent.click(
			screen.getByRole("button", { name: "Order: Standard [A then B]" }),
		);
		act(() => {
			vi.advanceTimersByTime(450);
		});

		expect(screen.queryByText("Not run")).not.toBeInTheDocument();
		expect(
			screen.getByText(/Both presentation orders agree/),
		).toBeInTheDocument();
		expect(screen.queryByText("98.4%")).not.toBeInTheDocument();
	});
});
