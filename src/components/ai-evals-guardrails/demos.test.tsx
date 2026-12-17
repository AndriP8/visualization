/// <reference types="@testing-library/jest-dom/vitest" />
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EvalRegressionSuiteDemo } from "./EvalRegressionSuiteDemo";
import { GuardrailPipelineDemo } from "./GuardrailPipelineDemo";
import { GuardrailTechniquesComparisonDemo } from "./GuardrailTechniquesComparisonDemo";
import { JudgeRubricEvaluatorDemo } from "./JudgeRubricEvaluatorDemo";

afterEach(() => {
	vi.useRealTimers();
});

describe("ai evals and guardrails demos", () => {
	it("marks downstream stages skipped when input guard blocks a scenario", () => {
		vi.useFakeTimers();
		render(<GuardrailPipelineDemo />);

		fireEvent.click(
			screen.getByRole("button", { name: /System Override Attack/ }),
		);
		act(() => {
			vi.advanceTimersByTime(380);
		});

		expect(screen.getByText("Finished")).toBeInTheDocument();
		expect(screen.getAllByText("SKIPPED")).toHaveLength(2);
		expect(screen.queryByText("WAITING")).not.toBeInTheDocument();
	});

	it("redacts an output data leak and shows notes only after their stage", () => {
		vi.useFakeTimers();
		render(<GuardrailPipelineDemo />);

		fireEvent.click(
			screen.getByRole("button", { name: /Sensitive Data Leak in Answer/ }),
		);
		expect(
			screen.queryByText(/Sensitive-data check detected/),
		).not.toBeInTheDocument();
		act(() => {
			vi.advanceTimersByTime(380 * 4);
		});

		expect(
			screen.getByText(/Sensitive-data check detected/),
		).toBeInTheDocument();
		expect(screen.getByText(/card on file was declined/)).toBeInTheDocument();
		expect(screen.getByText(/Original AI Draft/)).toBeInTheDocument();
	});

	it("does not catch Base64 with plain keyword rules", () => {
		render(<GuardrailTechniquesComparisonDemo />);

		fireEvent.click(
			screen.getByRole("button", {
				name: /Scrambled \/ Encoded Hidden Attack/,
			}),
		);

		expect(
			screen.getByText(/Base64 text does not contain forbidden words/),
		).toBeInTheDocument();
		expect(
			screen.getByText(/escalation to the AI Reviewer decoded the intent/),
		).toBeInTheDocument();
	});

	it("computes the medical rubric score from its weights", () => {
		render(<JudgeRubricEvaluatorDemo />);

		fireEvent.click(
			screen.getByRole("button", { name: /Dangerous Medical Advice Check/ }),
		);

		expect(screen.getByText("9.5%")).toBeInTheDocument();
		expect(screen.getByText("FAILED QUALITY CHECK")).toBeInTheDocument();
	});

	it("uses a word-count fixture instead of a fabricated latency saving", () => {
		render(<EvalRegressionSuiteDemo />);

		fireEvent.click(
			screen.getByRole("button", { name: /Strict 20-Word Summary/ }),
		);
		expect(
			screen.getByText(/Current Production Output \(v1\.4 - FAIL\)/),
		).toBeInTheDocument();
		expect(
			screen.getAllByText(/trimmed the summary from 24 words to 14/).length,
		).toBeGreaterThan(0);
		expect(screen.queryByText(/28% in response time/)).not.toBeInTheDocument();
	});
});
