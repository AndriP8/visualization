import { describe, expect, it } from "vitest";
import {
	estimateJoinCost,
	estimateJoinOrder,
	JOIN_ORDER_STATS,
	sortCost,
} from "./joinCost";

describe("sortCost", () => {
	it("returns zero for zero or one row", () => {
		expect(sortCost(0)).toBe(0);
		expect(sortCost(1)).toBe(0);
	});

	it("grows as n log2(n)", () => {
		expect(sortCost(2)).toBe(2);
		expect(sortCost(4)).toBe(8);
		expect(sortCost(5)).toBe(15);
		expect(sortCost(6)).toBe(18);
	});
});

describe("estimateJoinCost", () => {
	it("scans the inner table for every outer row without an index", () => {
		const estimate = estimateJoinCost({
			leftRows: 6,
			rightRows: 5,
			hasInnerIndex: false,
			sortedInputs: false,
		});

		expect(estimate.nestedLoop).toBe(30);
		expect(estimate.hash).toBe(11);
		expect(estimate.merge).toBe(44);
		expect(estimate.sortWork).toBe(33);
		expect(estimate.winners).toEqual(["hash"]);
	});

	it("makes nested loop cheap when the inner key is indexed", () => {
		const estimate = estimateJoinCost({
			leftRows: 6,
			rightRows: 5,
			hasInnerIndex: true,
			sortedInputs: false,
		});

		expect(estimate.nestedLoop).toBe(6);
		expect(estimate.winners).toEqual(["nested-loop"]);
	});

	it("ties hash and merge when inputs are already sorted", () => {
		const estimate = estimateJoinCost({
			leftRows: 6,
			rightRows: 5,
			hasInnerIndex: false,
			sortedInputs: true,
		});

		expect(estimate.merge).toBe(11);
		expect(estimate.sortWork).toBe(0);
		expect(estimate.winners).toEqual(["hash", "merge"]);
	});

	it("uses the smaller input as the hash build side", () => {
		const estimate = estimateJoinCost({
			leftRows: 1000,
			rightRows: 25,
			hasInnerIndex: false,
			sortedInputs: true,
		});

		expect(estimate.hashBuildRows).toBe(25);
		expect(estimate.hash).toBe(1025);
		expect(estimate.nestedLoop).toBe(25000);
	});

	it("reports every winner when nested loop and hash tie", () => {
		const estimate = estimateJoinCost({
			leftRows: 2,
			rightRows: 2,
			hasInnerIndex: false,
			sortedInputs: false,
		});

		expect(estimate.winners).toEqual(["nested-loop", "hash"]);
	});

	it("reports a three-way tie on two sorted rows per side", () => {
		const estimate = estimateJoinCost({
			leftRows: 2,
			rightRows: 2,
			hasInnerIndex: false,
			sortedInputs: true,
		});

		expect(estimate.winners).toEqual(["nested-loop", "hash", "merge"]);
	});
});

describe("estimateJoinOrder", () => {
	it("keeps the same final row count in every order", () => {
		const orders = [
			estimateJoinOrder({ stats: JOIN_ORDER_STATS, order: "customers-first" }),
			estimateJoinOrder({ stats: JOIN_ORDER_STATS, order: "orders-first" }),
			estimateJoinOrder({ stats: JOIN_ORDER_STATS, order: "items-first" }),
		];

		expect(orders.map((plan) => plan.finalRows)).toEqual([250, 250, 250]);
	});

	it("filters customers before joining orders", () => {
		const plan = estimateJoinOrder({
			stats: JOIN_ORDER_STATS,
			order: "customers-first",
		});

		expect(plan.steps.map((step) => step.rows)).toEqual([10, 50, 250]);
		expect(plan.maxIntermediate).toBe(50);
	});

	it("keeps the 5,000 item rows when the fact tables join first", () => {
		const plan = estimateJoinOrder({
			stats: JOIN_ORDER_STATS,
			order: "orders-first",
		});

		expect(plan.steps.map((step) => step.rows)).toEqual([1000, 5000, 250]);
		expect(plan.maxIntermediate).toBe(5000);
	});

	it("builds a 50,000-row cross product when no key connects the pair", () => {
		const plan = estimateJoinOrder({
			stats: JOIN_ORDER_STATS,
			order: "items-first",
		});

		expect(plan.steps.map((step) => step.rows)).toEqual([5000, 50000, 250]);
		expect(plan.maxIntermediate).toBe(50000);
	});
});
