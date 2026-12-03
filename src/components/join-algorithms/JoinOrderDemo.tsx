import { motion } from "motion/react";
import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import { formatRows, JoinStat, JoinTakeaway } from "./JoinTable";
import {
	estimateJoinOrder,
	JOIN_ORDER_STATS,
	type JoinOrder,
} from "./joinCost";

const JOIN_ORDERS: Array<{ id: JoinOrder; label: string; detail: string }> = [
	{
		id: "customers-first",
		label: "Customers → orders → items",
		detail: "Filter first, then join up.",
	},
	{
		id: "orders-first",
		label: "Orders → items → customers",
		detail: "Join the big tables first.",
	},
	{
		id: "items-first",
		label: "Items × customers → orders",
		detail: "No join key: cross product.",
	},
];

const QUERY = `SELECT c.name, o.id, i.id
FROM customers c
JOIN orders o ON o.customer_id = c.id
JOIN order_items i ON i.order_id = o.id
WHERE c.country = 'US';`;

export function JoinOrderDemo() {
	const [order, setOrder] = useState<JoinOrder>("customers-first");
	const plans = JOIN_ORDERS.map((option) => ({
		...option,
		plan: estimateJoinOrder({ stats: JOIN_ORDER_STATS, order: option.id }),
	}));
	const selected = plans.find((option) => option.id === order) ?? plans[0];
	const best = plans.reduce((smallest, candidate) =>
		candidate.plan.maxIntermediate < smallest.plan.maxIntermediate
			? candidate
			: smallest,
	);
	const maxIntermediate = Math.max(
		...plans.map((option) => option.plan.maxIntermediate),
	);

	return (
		<DemoSection
			title="Demo 5: Join Order"
			description="Join customers, orders, and order_items in different orders. The final result stays 250 rows, but the largest intermediate can grow from 50 to 50,000."
		>
			<div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2">
				<JoinStat
					label="Customers"
					value={formatRows(JOIN_ORDER_STATS.totalCustomers)}
					hint={`${JOIN_ORDER_STATS.filteredCustomers} in the US`}
				/>
				<JoinStat
					label="Orders"
					value={formatRows(JOIN_ORDER_STATS.totalOrders)}
					hint={`${JOIN_ORDER_STATS.filteredCustomers * JOIN_ORDER_STATS.ordersPerCustomer} from US customers`}
				/>
				<JoinStat
					label="Order items"
					value={formatRows(JOIN_ORDER_STATS.totalItems)}
					hint={`${JOIN_ORDER_STATS.filteredCustomers * JOIN_ORDER_STATS.ordersPerCustomer * JOIN_ORDER_STATS.itemsPerOrder} for US orders`}
				/>
				<JoinStat
					label="Final result"
					value={formatRows(selected.plan.finalRows)}
					hint={`${JOIN_ORDER_STATS.filteredCustomers} × ${JOIN_ORDER_STATS.ordersPerCustomer} × ${JOIN_ORDER_STATS.itemsPerOrder}`}
				/>
			</div>
			<p className="mb-4 text-[10px] text-zinc-500">
				Example data: 100 customers, 1,000 orders, 5,000 items. Each US customer
				has 5 orders; each order has 5 items.
			</p>

			<div className="grid gap-2 sm:grid-cols-3 mb-4">
				{plans.map((option) => (
					<button
						key={option.id}
						type="button"
						aria-pressed={selected.id === option.id}
						onClick={() => setOrder(option.id)}
						className={`rounded-lg border px-3 py-2 text-left transition-colors ${
							selected.id === option.id
								? "border-emerald-500/40 bg-emerald-600/15"
								: "border-zinc-800 hover:border-zinc-700"
						}`}
					>
						<span className="block text-xs font-medium text-zinc-200">
							{option.label}
						</span>
						<span className="mt-0.5 block text-[10px] text-zinc-500">
							{option.detail}
						</span>
					</button>
				))}
			</div>

			<div className="grid gap-3 md:grid-cols-2">
				<div>
					<h4 className="mb-2 text-sm font-semibold text-zinc-200">
						Steps for this order
					</h4>
					<div className="space-y-1.5">
						{selected.plan.steps.map((step, index) => (
							<motion.div
								layout
								key={`${selected.id}-${step.label}`}
								className="flex items-center gap-2 rounded-md border border-zinc-800 bg-zinc-950/50 px-2 py-2"
							>
								<span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-zinc-700 text-[10px] text-zinc-400">
									{index + 1}
								</span>
								<div className="min-w-0 flex-1">
									<p className="text-xs font-medium text-zinc-200">
										{step.label}
									</p>
									<p className="truncate text-[10px] text-zinc-500">
										{step.detail}
									</p>
								</div>
								<span
									className={`shrink-0 font-mono text-sm ${
										step.kind === "final"
											? "text-teal-300"
											: step.rows > 10_000
												? "text-amber-300"
												: "text-zinc-200"
									}`}
								>
									{formatRows(step.rows)}
								</span>
							</motion.div>
						))}
					</div>
				</div>

				<div>
					<h4 className="mb-2 text-sm font-semibold text-zinc-200">
						Largest intermediate
					</h4>
					<div className="space-y-2">
						{plans.map((option) => (
							<div key={option.id}>
								<div className="flex items-baseline justify-between gap-2 text-[10px]">
									<span
										className={
											option.id === best.id
												? "text-emerald-300"
												: "text-zinc-400"
										}
									>
										{option.label}
										{option.id === best.id ? " · smallest" : ""}
									</span>
									<span className="font-mono text-zinc-300">
										{formatRows(option.plan.maxIntermediate)}
									</span>
								</div>
								<div className="mt-1 h-1.5 overflow-hidden rounded-full bg-zinc-800">
									<motion.div
										animate={{
											width: `${Math.max(2, (option.plan.maxIntermediate / maxIntermediate) * 100)}%`,
										}}
										transition={{ duration: 0.2 }}
										className={`h-full rounded-full ${
											option.id === best.id
												? "bg-emerald-400 text-on-accent"
												: option.id === "items-first"
													? "bg-amber-400/70 text-on-accent"
													: "bg-zinc-500 text-on-accent"
										}`}
									/>
								</div>
							</div>
						))}
					</div>
					<p className="mt-2 text-[10px] text-zinc-500">
						The bars show the largest intermediate before the final join. Every
						order returns the final {formatRows(selected.plan.finalRows)} rows.
					</p>
				</div>
			</div>

			<div className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3 text-xs leading-relaxed text-zinc-300">
				A planner estimates each intermediate size from statistics and joins the
				pair that keeps it small. That is why filtering the 10 US customers
				before joining orders is cheaper. Join order changes the work, not the
				final 250 rows.
			</div>

			<div className="mt-3">
				<ShikiCode
					language="sql"
					code={QUERY}
					showLineNumbers={false}
					className="text-[10px]"
				/>
			</div>

			<JoinTakeaway>
				Join order changes the largest intermediate from 50 to 50,000 rows,
				while the final 250 rows stay the same. Customers-first filters before
				the big joins. Items-first joins two tables with no key and builds a
				cross product. The planner uses estimates to choose the cheap order.
			</JoinTakeaway>
		</DemoSection>
	);
}
