/// <reference types="@testing-library/jest-dom/vitest" />
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { GrpcOverHttp2Demo } from "./GrpcOverHttp2Demo";
import { GrpcStreamingDemo } from "./GrpcStreamingDemo";

vi.mock("../shared/ShikiCode", () => ({
	ShikiCode: ({ code }: { code: string }) => <pre>{code}</pre>,
}));

describe("GrpcStreamingDemo", () => {
	it("reveals one message at a time", () => {
		render(<GrpcStreamingDemo />);

		expect(screen.getAllByText("sent")).toHaveLength(1);
		expect(screen.getAllByText("waiting").length).toBeGreaterThan(0);

		fireEvent.click(screen.getByRole("button", { name: "Next message" }));

		expect(screen.getAllByText("sent")).toHaveLength(2);
	});
});

describe("GrpcOverHttp2Demo", () => {
	it("sends one request message for the server stream", () => {
		render(<GrpcOverHttp2Demo />);

		expect(screen.getByText("Request message 1")).toBeInTheDocument();
		expect(screen.queryByText("Request message 2")).not.toBeInTheDocument();
		expect(screen.getByText("Response message 2")).toBeInTheDocument();
	});
});
