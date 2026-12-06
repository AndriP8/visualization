import {
	createRootRoute,
	Link,
	Outlet,
	useRouterState,
} from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { ThemeToggle } from "../components/shared/ThemeToggle";

const NAV_GROUPS = [
	{
		title: "General",
		items: [{ to: "/" as const, label: "Home", icon: "🏠" }],
	},
	{
		title: "React",
		items: [
			{ to: "/reconciliation" as const, label: "Reconciliation", icon: "🌳" },
			{ to: "/react-state" as const, label: "State & Re-renders", icon: "⚡" },
			{
				to: "/react-concurrent" as const,
				label: "Concurrent Features",
				icon: "⚛️",
			},
			{ to: "/state-machines" as const, label: "State Machines", icon: "🤖" },
			{
				to: "/react-server-components" as const,
				label: "Server Components",
				icon: "🌊",
			},
		],
	},
	{
		title: "JavaScript",
		items: [
			{
				to: "/closure-scope" as const,
				label: "Closure & Scope",
				icon: "🔍",
			},
			{
				to: "/js-memory" as const,
				label: "Memory & GC",
				icon: "🧠",
			},
			{
				to: "/event-loop" as const,
				label: "Event Loop",
				icon: "🔄",
			},
			{
				to: "/web-workers" as const,
				label: "Web Workers",
				icon: "⚙️",
			},
			{
				to: "/async-patterns" as const,
				label: "Async Patterns",
				icon: "⏳",
			},
			{
				to: "/prototypes-this" as const,
				label: "Prototypes & this",
				icon: "🧬",
			},
		],
	},
	{
		title: "Browser",
		items: [
			{
				to: "/critical-rendering-path" as const,
				label: "Critical Rendering Path",
				icon: "🎨",
			},
			{
				to: "/web-performance-metrics" as const,
				label: "Web Perf Metrics",
				icon: "📊",
			},
			{
				to: "/resource-priority" as const,
				label: "Resource Priority",
				icon: "🚦",
			},
			{
				to: "/dom-events" as const,
				label: "DOM Event Propagation",
				icon: "🫧",
			},
			{
				to: "/web-components" as const,
				label: "Web Components",
				icon: "🧩",
			},
			{
				to: "/service-workers" as const,
				label: "Service Workers",
				icon: "📴",
			},
			{
				to: "/browser-storage" as const,
				label: "Browser Storage",
				icon: "💾",
			},
		],
	},
	{
		title: "Web",
		items: [
			{
				to: "/rendering-strategies" as const,
				label: "Rendering Strategies",
				icon: "🌍",
			},
			{
				to: "/hydration" as const,
				label: "Hydration & Islands",
				icon: "💧",
			},
			{
				to: "/client-routing" as const,
				label: "Client-Side Routing",
				icon: "🗺️",
			},
			{
				to: "/bundlers" as const,
				label: "Bundlers & Tree Shaking",
				icon: "🧰",
			},
		],
	},
	{
		title: "Database",
		items: [
			{
				to: "/database-indexing" as const,
				label: "Database Indexing",
				icon: "🗄️",
			},
			{
				to: "/database-transactions" as const,
				label: "Transactions & Isolation",
				icon: "🔒",
			},
			{
				to: "/sql-execution-order" as const,
				label: "SQL Execution Order",
				icon: "📋",
			},
			{
				to: "/database-query-flow" as const,
				label: "Query Engine Flow",
				icon: "⚙️",
			},
			{
				to: "/join-algorithms" as const,
				label: "Join Algorithms",
				icon: "🤝",
			},
			{
				to: "/n-plus-one" as const,
				label: "N+1 Queries",
				icon: "🔂",
			},
			{
				to: "/wal-crash-recovery" as const,
				label: "WAL & Crash Recovery",
				icon: "🧾",
			},
		],
	},
	{
		title: "System Design",
		items: [
			{
				to: "/caching-strategies" as const,
				label: "Caching Strategies",
				icon: "🏗️",
			},
			{
				to: "/api-patterns" as const,
				label: "API Patterns",
				icon: "🔌",
			},
			{
				to: "/load-balancing" as const,
				label: "Load Balancing",
				icon: "⚖️",
			},
			{
				to: "/message-queues" as const,
				label: "Message Queues",
				icon: "📬",
			},
			{
				to: "/replication" as const,
				label: "Replication & Failover",
				icon: "🪞",
			},
			{
				to: "/rate-limiting" as const,
				label: "Rate Limiting",
				icon: "⏱️",
			},
		],
	},
	{
		title: "Data Structures",
		items: [
			{ to: "/stacks-queues" as const, label: "Stacks & Queues", icon: "📚" },
			{ to: "/trees" as const, label: "Trees", icon: "🌳" },
			{ to: "/heaps" as const, label: "Heaps & Priority Queues", icon: "⛰️" },
			{ to: "/graphs" as const, label: "Graphs", icon: "🕸️" },
			{
				to: "/hash-tables" as const,
				label: "Hash Tables",
				icon: "#️",
			},
			{
				to: "/linked-lists" as const,
				label: "Linked Lists",
				icon: "🔗",
			},
		],
	},
	{
		title: "Network",
		items: [
			{
				to: "/http-versions" as const,
				label: "HTTP/1.1 vs HTTP/2",
				icon: "🌐",
			},
			{
				to: "/webrtc" as const,
				label: "WebRTC",
				icon: "📡",
			},
			{
				to: "/url-to-page" as const,
				label: "From URL to First Byte",
				icon: "🛰️",
			},
			{
				to: "/grpc" as const,
				label: "gRPC & Protobuf",
				icon: "📦",
			},
		],
	},
	{
		title: "Web Security",
		items: [
			{
				to: "/auth-flows" as const,
				label: "Auth Flows",
				icon: "🔐",
			},
			{
				to: "/xss-csrf" as const,
				label: "XSS & CSRF",
				icon: "🛡️",
			},
			{
				to: "/cors" as const,
				label: "CORS & Same-Origin",
				icon: "🚧",
			},
		],
	},
	{
		title: "AI Engineering",
		items: [
			{
				to: "/ai-prompt-engineering" as const,
				label: "Prompt Engineering",
				icon: "✍️",
			},
			{
				to: "/ai-chunking" as const,
				label: "Chunking Strategies",
				icon: "✂️",
			},
			{
				to: "/ai-embeddings" as const,
				label: "Vector Embeddings",
				icon: "🧭",
			},
			{
				to: "/ai-vector-distance" as const,
				label: "Vector Distance",
				icon: "📏",
			},
			{
				to: "/ai-vector-search" as const,
				label: "Vector Search",
				icon: "🔍",
			},
			{
				to: "/ai-rag" as const,
				label: "RAG Pipeline",
				icon: "📚",
			},
			{
				to: "/ai-fine-tuning" as const,
				label: "Fine-Tuning vs. RAG",
				icon: "⚖️",
			},
			{
				to: "/ai-tool-calling" as const,
				label: "Tool Calling",
				icon: "🔧",
			},
			{
				to: "/ai-agent-loops" as const,
				label: "Agent Loops",
				icon: "🔄",
			},
			{
				to: "/ai-structured-output" as const,
				label: "Structured Output",
				icon: "📐",
			},
			{
				to: "/ai-streaming" as const,
				label: "Streaming & SSE",
				icon: "🌊",
			},
			{
				to: "/ai-prompt-injection" as const,
				label: "Prompt Injection",
				icon: "🛡️",
			},
			{
				to: "/ai-evals-observability" as const,
				label: "Evals & Observability",
				icon: "🚥",
			},
			{
				to: "/ai-evals-guardrails" as const,
				label: "Evaluation & Guardrails",
				icon: "🛡️",
			},
		],
	},
] as const;

export const Route = createRootRoute({
	component: RootLayout,
});

function RootLayout() {
	const [sidebarOpen, setSidebarOpen] = useState(false);
	const pathname = useRouterState({ select: (s) => s.location.pathname });
	const navRef = useRef<HTMLElement>(null);

	useEffect(() => {
		const active = navRef.current?.querySelector<HTMLAnchorElement>(
			`a[href="${pathname}"]`,
		);
		active?.scrollIntoView?.({ block: "nearest" });
	}, [pathname]);

	return (
		<div className="min-h-screen bg-zinc-950 text-zinc-100">
			{/* Mobile overlay */}
			{sidebarOpen && (
				<button
					type="button"
					className="fixed inset-0 bg-black/60 z-30 lg:hidden cursor-default"
					onClick={() => setSidebarOpen(false)}
					aria-label="Close sidebar"
				/>
			)}

			{/* Sidebar */}
			<aside
				className={`
					fixed top-0 left-0 z-40 h-screen w-64
					bg-zinc-900 border-r border-zinc-800
					flex flex-col
					transition-transform duration-300
					${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
				`}
			>
				<div className="p-5 border-b border-zinc-800">
					<div className="flex items-center justify-between gap-2">
						<h1 className="text-lg font-bold bg-linear-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">
							⚡ Under the Hood
						</h1>
						<ThemeToggle />
					</div>
					<p className="text-xs text-zinc-500 mt-1">
						See every layer come alive
					</p>
				</div>

				<nav ref={navRef} className="flex-1 p-3 space-y-6 overflow-y-auto">
					{NAV_GROUPS.map((group) => (
						<div key={group.title}>
							<h3 className="px-3 mb-2 text-xs font-semibold text-zinc-500 uppercase tracking-wider">
								{group.title}
							</h3>
							<div className="space-y-1">
								{group.items.map((item) => (
									<Link
										key={item.to}
										to={item.to}
										className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors text-zinc-400 hover:text-zinc-50 hover:bg-zinc-800/70"
										activeProps={{
											className:
												"flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors bg-violet-500/10 text-violet-300 border border-violet-500/20",
										}}
										onClick={() => setSidebarOpen(false)}
									>
										<span className="text-base">{item.icon}</span>
										<span>{item.label}</span>
									</Link>
								))}
							</div>
						</div>
					))}
				</nav>

				<div className="p-4 border-t border-zinc-800 text-xs text-zinc-600">
					Built for learning
				</div>
			</aside>

			{/* Main content */}
			<div className="flex flex-col min-h-screen lg:pl-64">
				{/* Mobile header */}
				<header className="lg:hidden sticky top-0 z-20 bg-zinc-900/80 backdrop-blur border-b border-zinc-800 px-4 py-3 flex items-center gap-3">
					<button
						type="button"
						onClick={() => setSidebarOpen(true)}
						className="p-1.5 rounded-md hover:bg-zinc-800 transition-colors"
					>
						<svg
							width="20"
							height="20"
							viewBox="0 0 20 20"
							fill="none"
							stroke="currentColor"
							strokeWidth="2"
						>
							<title>Menu</title>
							<path d="M3 5h14M3 10h14M3 15h14" />
						</svg>
					</button>
					<span className="text-sm font-semibold bg-linear-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">
						⚡ Under the Hood
					</span>
					<div className="ml-auto">
						<ThemeToggle />
					</div>
				</header>

				<main className="flex-1 p-6 lg:p-8 overflow-y-auto">
					<Outlet />
				</main>
			</div>
		</div>
	);
}
