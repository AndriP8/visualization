import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { CodeSplittingDemo } from "../components/bundlers/CodeSplittingDemo";
import { ContentHashDemo } from "../components/bundlers/ContentHashDemo";
import { DevVsProdDemo } from "../components/bundlers/DevVsProdDemo";
import { ModuleGraphDemo } from "../components/bundlers/ModuleGraphDemo";
import { TreeShakingDemo } from "../components/bundlers/TreeShakingDemo";
import { PageHeader } from "../components/shared/PageHeader";

export const Route = createFileRoute("/bundlers")({
	component: BundlersPage,
});

function BundlersPage() {
	return (
		<div className="max-w-6xl mx-auto space-y-8 pb-20">
			<PageHeader
				topic={{ label: "Web", color: "indigo" }}
				title="Bundlers & Tree Shaking"
				subtitle="A bundler turns a graph of modules into files the browser can load. Tree shaking removes code nobody uses; code splitting decides what loads when."
				gradient={{ from: "indigo-400", to: "violet-400" }}
				explanation={{
					content: (
						<div className="space-y-2 text-sm text-zinc-300">
							<p>
								A browser loads JavaScript over the network, so every unused
								export becomes download time. A{" "}
								<span className="text-indigo-300 font-medium">
									module graph
								</span>{" "}
								is the map a bundler builds by starting at the{" "}
								<span className="text-indigo-300 font-medium">entry point</span>{" "}
								— the first module the page loads — and following every import
								statement to the files it reaches. The graph lists candidates;
								tree shaking drops branches nobody uses and code splitting
								defers chunks, so the browser does not fetch every module in the
								original graph.
							</p>
							<p>
								<span className="text-violet-300 font-medium">
									Tree shaking
								</span>{" "}
								removes exports that no reachable code imports, when the code is
								statically analyzable. Static ESM and the package{" "}
								<code className="text-violet-200">sideEffects</code> field give
								the bundler proof; CommonJS and dynamic property access often do
								not. A dynamic access such as{" "}
								<code className="text-violet-200">ui[name]</code> hides the
								export name, so the bundler must keep the whole module. A
								module-level{" "}
								<span className="text-violet-300 font-medium">side effect</span>{" "}
								adds code that must run, but it does not stop unused pure
								exports from being removed.{" "}
								<span className="text-indigo-300 font-medium">
									Code splitting
								</span>{" "}
								cuts the graph into{" "}
								<span className="text-indigo-300 font-medium">chunks</span>,
								separate files loaded on demand, trading fewer initial bytes for
								an extra request later. A{" "}
								<span className="text-violet-300 font-medium">
									content hash
								</span>{" "}
								in a filename changes only when that file's content changes, so
								a long-lived cached copy stays valid while the HTML entry
								revalidates. A dev server optimizes for fast startup and hot
								reload; a production build optimizes for download size and
								caching. Both can emit a source map, a file that maps bundled
								code back to the original modules for debugging.
							</p>
							<p className="text-zinc-400">
								The demos below cover the module graph, tree-shaking limits,
								code splitting, content hashes, and the
								development-versus-production trade-off.
							</p>
						</div>
					),
				}}
			/>

			<motion.div
				initial={{ opacity: 0 }}
				animate={{ opacity: 1 }}
				transition={{ delay: 0.2, duration: 0.4 }}
				className="space-y-8"
			>
				<ModuleGraphDemo />
				<TreeShakingDemo />
				<CodeSplittingDemo />
				<ContentHashDemo />
				<DevVsProdDemo />
			</motion.div>
		</div>
	);
}
