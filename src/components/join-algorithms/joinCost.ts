export type JoinAlgorithm = "nested-loop" | "hash" | "merge";

export interface JoinCostInput {
	leftRows: number;
	rightRows: number;
	hasInnerIndex: boolean;
	sortedInputs: boolean;
}

export interface JoinCostEstimate {
	nestedLoop: number;
	hash: number;
	merge: number;
	hashBuildRows: number;
	sortWork: number;
	winners: JoinAlgorithm[];
}

// Comparison sort work estimate: about n * log2(n) row operations.
export function sortCost(rows: number): number {
	if (rows <= 1) return 0;
	return rows * Math.ceil(Math.log2(rows));
}

export function estimateJoinCost(input: JoinCostInput): JoinCostEstimate {
	const nestedLoop = input.hasInnerIndex
		? input.leftRows
		: input.leftRows * input.rightRows;
	const hash = input.leftRows + input.rightRows;
	const sortWork = input.sortedInputs
		? 0
		: sortCost(input.leftRows) + sortCost(input.rightRows);
	const merge = hash + sortWork;

	const lowest = Math.min(nestedLoop, hash, merge);
	const costs: Array<[JoinAlgorithm, number]> = [
		["nested-loop", nestedLoop],
		["hash", hash],
		["merge", merge],
	];

	return {
		nestedLoop,
		hash,
		merge,
		hashBuildRows: Math.min(input.leftRows, input.rightRows),
		sortWork,
		winners: costs
			.filter(([, cost]) => cost === lowest)
			.map(([algorithm]) => algorithm),
	};
}

// ── Join order ──────────────────────────────────────────────────────────────

export type JoinOrder = "customers-first" | "orders-first" | "items-first";

export interface JoinOrderStats {
	totalCustomers: number;
	filteredCustomers: number;
	totalOrders: number;
	totalItems: number;
	ordersPerCustomer: number;
	itemsPerOrder: number;
}

export interface JoinOrderStep {
	label: string;
	detail: string;
	rows: number;
	kind: "start" | "intermediate" | "final";
}

export interface JoinOrderPlan {
	order: JoinOrder;
	steps: JoinOrderStep[];
	maxIntermediate: number;
	finalRows: number;
}

export const JOIN_ORDER_STATS: JoinOrderStats = {
	totalCustomers: 100,
	filteredCustomers: 10,
	totalOrders: 1_000,
	totalItems: 5_000,
	ordersPerCustomer: 5,
	itemsPerOrder: 5,
};

interface JoinOrderInput {
	stats: JoinOrderStats;
	order: JoinOrder;
}

export function estimateJoinOrder({
	stats,
	order,
}: JoinOrderInput): JoinOrderPlan {
	const customerOrders = stats.filteredCustomers * stats.ordersPerCustomer;
	const finalRows = customerOrders * stats.itemsPerOrder;
	const crossRows = stats.totalItems * stats.filteredCustomers;

	const plans: Record<JoinOrder, JoinOrderPlan> = {
		"customers-first": {
			order: "customers-first",
			steps: [
				{
					kind: "start",
					label: "Filter customers",
					detail: "country = 'US'",
					rows: stats.filteredCustomers,
				},
				{
					kind: "intermediate",
					label: "Join orders",
					detail: `${stats.filteredCustomers} customers × ${stats.ordersPerCustomer} orders`,
					rows: customerOrders,
				},
				{
					kind: "final",
					label: "Join order_items",
					detail: `${customerOrders} orders × ${stats.itemsPerOrder} items`,
					rows: finalRows,
				},
			],
			maxIntermediate: customerOrders,
			finalRows,
		},
		"orders-first": {
			order: "orders-first",
			steps: [
				{
					kind: "start",
					label: "Scan orders",
					detail: "all orders",
					rows: stats.totalOrders,
				},
				{
					kind: "intermediate",
					label: "Join order_items",
					detail: `${stats.totalOrders} orders × ${stats.itemsPerOrder} items`,
					rows: stats.totalItems,
				},
				{
					kind: "final",
					label: "Join customers (US)",
					detail: "filter applied last",
					rows: finalRows,
				},
			],
			maxIntermediate: stats.totalItems,
			finalRows,
		},
		"items-first": {
			order: "items-first",
			steps: [
				{
					kind: "start",
					label: "Scan order_items",
					detail: "all items",
					rows: stats.totalItems,
				},
				{
					kind: "intermediate",
					label: "Cross join customers",
					detail: `no join key: ${stats.totalItems} × ${stats.filteredCustomers}`,
					rows: crossRows,
				},
				{
					kind: "final",
					label: "Join orders + filter",
					detail: "join conditions reduce it",
					rows: finalRows,
				},
			],
			maxIntermediate: crossRows,
			finalRows,
		},
	};

	return plans[order];
}
