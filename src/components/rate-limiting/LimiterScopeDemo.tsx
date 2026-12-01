import { motion } from "motion/react";
import { useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import {
	evaluateScope,
	type LimiterScope,
	type ScopeRequest,
	type ScopeResult,
} from "./limiter";

const LIMIT = 3;

const USERS = [
	{ id: "alice", name: "Alice", ip: "203.0.113.7" },
	{ id: "bob", name: "Bob", ip: "203.0.113.7" },
	{ id: "carol", name: "Carol", ip: "198.51.100.2" },
] as const;

const NETWORKS = [
	{ ip: "203.0.113.7", label: "Office NAT", users: ["alice", "bob"] },
	{ ip: "198.51.100.2", label: "Home", users: ["carol"] },
];

const REQUESTS: ScopeRequest[] = [
	{ id: 1, time: 1, user: "alice", ip: "203.0.113.7" },
	{ id: 2, time: 2, user: "bob", ip: "203.0.113.7" },
	{ id: 3, time: 3, user: "alice", ip: "203.0.113.7" },
	{ id: 4, time: 4, user: "bob", ip: "203.0.113.7" },
	{ id: 5, time: 5, user: "carol", ip: "198.51.100.2" },
	{ id: 6, time: 6, user: "alice", ip: "203.0.113.7" },
	{ id: 7, time: 7, user: "bob", ip: "203.0.113.7" },
	{ id: 8, time: 8, user: "carol", ip: "198.51.100.2" },
	{ id: 9, time: 9, user: "carol", ip: "198.51.100.2" },
];

export function LimiterScopeDemo() {
	const [scope, setScope] = useState<LimiterScope>("ip");

	const evaluation = evaluateScope({ requests: REQUESTS, scope, limit: LIMIT });

	const counterRows = match(scope)
		.with("global", () => [
			{
				key: "global",
				label: "Whole service",
				detail: "Every client shares one budget",
				count: evaluation.counters.global ?? 0,
			},
		])
		.with("ip", () => [
			{
				key: "203.0.113.7",
				label: "203.0.113.7",
				detail: "Alice + Bob · office NAT",
				count: evaluation.counters["203.0.113.7"] ?? 0,
			},
			{
				key: "198.51.100.2",
				label: "198.51.100.2",
				detail: "Carol · home",
				count: evaluation.counters["198.51.100.2"] ?? 0,
			},
		])
		.with("user", () =>
			USERS.map((user) => ({
				key: user.id,
				label: user.name,
				detail: `${user.ip} · own budget`,
				count: evaluation.counters[user.id] ?? 0,
			})),
		)
		.exhaustive();

	const counterScopeLabel = match(scope)
		.with("global", () => "One counter for the service")
		.with("ip", () => "One counter per IP")
		.with("user", () => "One counter per user")
		.exhaustive();

	const scopeNote = match(scope)
		.with(
			"ip",
			() =>
				"Alice and Bob share one counter because they share an IP. The combined traffic hits the limit, so Bob's later requests fail even though Bob alone sent only three. Per-IP limits cannot tell users behind one NAT apart.",
		)
		.with(
			"user",
			() =>
				"Each user gets a separate counter, so all nine requests pass. Per-user limits are fair across accounts, but they do not cap the service as a whole: many accounts can still flood it together.",
		)
		.with(
			"global",
			() =>
				"One counter caps the whole service. The first three requests consume the budget, Alice and Bob take it all, and Carol gets nothing. A global limit protects capacity but lets early clients starve everyone else.",
		)
		.exhaustive();

	return (
		<DemoSection
			title="Demo 4: Limiter scope — who shares the budget"
			description="The same nine requests from three users across two IPs. Change what the limit is counted per and watch which requests pass."
		>
			<div className="space-y-6">
				<div className="flex flex-wrap items-center gap-2">
					<ScopeButton
						active={scope === "ip"}
						label="Per IP"
						onClick={() => setScope("ip")}
					/>
					<ScopeButton
						active={scope === "user"}
						label="Per user"
						onClick={() => setScope("user")}
					/>
					<ScopeButton
						active={scope === "global"}
						label="Global"
						onClick={() => setScope("global")}
					/>
					<span className="text-xs text-zinc-500">
						Limit: {LIMIT} requests per window
					</span>
				</div>

				<div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
					<Stat
						label="Accepted"
						value={evaluation.accepted}
						testId="scope-accepted"
					/>
					<Stat
						label="Rejected"
						value={evaluation.rejected}
						testId="scope-rejected"
					/>
					<Stat label="Requests" value={REQUESTS.length} />
					<Stat label="Counters" value={counterRows.length} />
				</div>

				<div className="grid gap-4 lg:grid-cols-2">
					{NETWORKS.map((network) => (
						<div
							key={network.ip}
							className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4"
						>
							<div className="flex flex-wrap items-center justify-between gap-2">
								<div>
									<h4 className="font-mono text-sm font-semibold text-zinc-200">
										IP {network.ip}
									</h4>
									<p className="text-xs text-zinc-500">{network.label}</p>
								</div>
								<span className="rounded-full bg-zinc-800 px-2 py-0.5 text-xs text-zinc-400">
									{network.users.length}{" "}
									{network.users.length === 1 ? "user" : "users"}
								</span>
							</div>

							<div className="mt-4 space-y-3">
								{USERS.filter((user) => network.users.includes(user.id)).map(
									(user) => {
										const results = evaluation.results.filter(
											(result) => result.user === user.id,
										);
										return (
											<UserRequests
												key={user.id}
												name={user.name}
												results={results}
											/>
										);
									},
								)}
							</div>
						</div>
					))}
				</div>

				<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h4 className="text-sm font-semibold text-zinc-300">
							Counters for this scope
						</h4>
						<span className="text-xs text-zinc-500">{counterScopeLabel}</span>
					</div>
					<div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
						{counterRows.map((row) => (
							<div
								key={row.key}
								className="rounded-lg border border-zinc-800 bg-zinc-900 p-3"
							>
								<div className="flex items-center justify-between gap-2">
									<span className="text-sm font-medium text-zinc-200">
										{row.label}
									</span>
									<span
										className={`font-mono text-sm ${
											row.count >= LIMIT ? "text-rose-300" : "text-emerald-300"
										}`}
									>
										{row.count} / {LIMIT}
									</span>
								</div>
								<p className="mt-1 text-xs text-zinc-500">{row.detail}</p>
								<div className="mt-2 h-1.5 overflow-hidden rounded-full bg-zinc-800">
									<div
										className={`h-full rounded-full ${
											row.count >= LIMIT ? "bg-rose-400" : "bg-emerald-400"
										}`}
										style={{ width: `${(row.count / LIMIT) * 100}%` }}
									/>
								</div>
							</div>
						))}
					</div>
				</div>

				<motion.p
					key={scope}
					initial={{ opacity: 0, y: 4 }}
					animate={{ opacity: 1, y: 0 }}
					role="status"
					className="rounded-lg border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-sm text-blue-100"
				>
					<span className="font-semibold">What changes: </span>
					{scopeNote}
				</motion.p>

				<ShikiCode
					language="javascript"
					showLineNumbers={false}
					className="text-xs"
					code={`function counterKey(request, scope) {
  if (scope === "ip") return request.ip;
  if (scope === "user") return request.user;
  return "global";
}

const key = counterKey(request, scope);
const count = counters.get(key) ?? 0;
if (count < limit) {
  counters.set(key, count + 1);
  allow();
}`}
				/>

				<p className="text-xs text-zinc-500">
					This trace is one window. In production the key includes the window
					start (for example, <code>limit:ip:203.0.113.7:1730000000</code>) and
					expires with it.
				</p>

				<div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-4">
					<div className="flex items-start gap-3">
						<div className="text-2xl">💡</div>
						<div>
							<h4 className="mb-1 font-semibold text-amber-300">
								What to notice
							</h4>
							<p className="text-sm text-zinc-300">
								Scope decides who shares a budget. Per-IP limits are cheap and
								stop one address, but users behind one NAT are punished
								together. Per-user limits are fair across accounts but do not
								cap the service, because many accounts can flood it. A global
								limit protects the service but lets one client consume
								everyone's budget. Real systems often combine scopes, such as a
								per-user limit plus a global ceiling.
							</p>
						</div>
					</div>
				</div>
			</div>
		</DemoSection>
	);
}

interface ScopeButtonProps {
	active: boolean;
	label: string;
	onClick: () => void;
}

function ScopeButton({ active, label, onClick }: ScopeButtonProps) {
	return (
		<button
			type="button"
			aria-pressed={active}
			onClick={onClick}
			className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
				active
					? "border-blue-500/40 bg-blue-500/15 text-blue-200"
					: "border-zinc-800 text-zinc-400 hover:border-zinc-700"
			}`}
		>
			{label}
		</button>
	);
}

interface UserRequestsProps {
	name: string;
	results: ScopeResult[];
}

function UserRequests({ name, results }: UserRequestsProps) {
	const accepted = results.filter((result) => result.accepted).length;

	return (
		<div>
			<div className="flex items-center justify-between gap-2 text-sm">
				<span className="font-medium text-zinc-200">{name}</span>
				<span className="text-xs text-zinc-400">
					{accepted} / {results.length} accepted
				</span>
			</div>
			<div className="mt-2 flex flex-wrap gap-1.5">
				{results.map((result) => (
					<span
						key={result.id}
						title={`Request ${result.id} at ${result.time}s: ${result.accepted ? "accepted" : "rejected"}`}
						className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-xs ${
							result.accepted
								? "border-emerald-500/30 bg-emerald-500/10 text-emerald-200"
								: "border-rose-500/30 bg-rose-500/10 text-rose-200"
						}`}
					>
						<span aria-hidden="true">{result.accepted ? "✓" : "✗"}</span>#
						{result.id}
						<span className="sr-only">
							{result.accepted ? "accepted" : "rejected"}
						</span>
					</span>
				))}
			</div>
		</div>
	);
}

interface StatProps {
	label: string;
	value: string | number;
	testId?: string;
}

function Stat({ label, value, testId }: StatProps) {
	return (
		<div className="rounded-lg border border-zinc-800 bg-zinc-950/60 p-3">
			<div className="text-[11px] uppercase tracking-wider text-zinc-500">
				{label}
			</div>
			<div
				data-testid={testId}
				className="mt-1 font-mono text-lg font-semibold text-zinc-100"
			>
				{value}
			</div>
		</div>
	);
}
