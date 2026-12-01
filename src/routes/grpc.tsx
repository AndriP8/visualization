import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { GrpcDeadlineDemo } from "../components/grpc/GrpcDeadlineDemo";
import { GrpcOverHttp2Demo } from "../components/grpc/GrpcOverHttp2Demo";
import { GrpcStreamingDemo } from "../components/grpc/GrpcStreamingDemo";
import { ProtobufVsJsonDemo } from "../components/grpc/ProtobufVsJsonDemo";
import { SchemaEvolutionDemo } from "../components/grpc/SchemaEvolutionDemo";
import { PageHeader } from "../components/shared/PageHeader";

export const Route = createFileRoute("/grpc")({
	component: GrpcPage,
});

function GrpcPage() {
	return (
		<div className="max-w-6xl mx-auto space-y-8">
			<PageHeader
				topic={{ label: "Network", color: "teal" }}
				title="gRPC & Protobuf"
				subtitle="Protobuf replaces JSON text with a binary encoding defined by a .proto schema, and gRPC carries it over HTTP/2. The schema generates stubs, the payload is usually smaller, and streaming is a first-class option."
				gradient={{ from: "teal-400", to: "sky-400" }}
				explanation={{
					content: (
						<div className="space-y-2 text-sm text-zinc-300">
							<p>
								JSON is readable, but every message repeats the field names,
								adds quotes and commas, and must be parsed from text. A
								service-to-service call also needs a contract both sides can
								trust.{" "}
								<span className="text-teal-300 font-medium">Protobuf</span> is a
								schema language for a binary encoding. The schema is the{" "}
								<code className="text-teal-200">.proto</code> file that declares
								each message, and a{" "}
								<span className="text-teal-300 font-medium">field tag</span> is
								the number that identifies a field on the wire — not its name.
							</p>
							<p>
								Protobuf sends the tag and the value, never the field name. gRPC
								is a remote procedure call framework: it puts those messages on{" "}
								<span className="text-teal-300 font-medium">
									HTTP/2 streaming
								</span>{" "}
								connections and offers four call shapes: unary (one request, one
								response), server streaming (one request, many responses),
								client streaming (many requests, one response), and
								bidirectional streaming (both sides send independently). A
								deadline is the absolute time by which a call must finish;
								cancellation is the caller giving up early, with or without a
								deadline. Both propagate to downstream services, so a
								well-behaved server stops work when the caller gives up.
							</p>
							<p className="text-zinc-400">
								<span className="text-sky-300 font-medium">
									Schema evolution
								</span>{" "}
								decides whether old and new clients can still talk. The demos
								compare JSON and Protobuf bytes, show how tags break when
								reused, walk the four streaming modes, trace a deadline through
								a call chain, and show the HTTP/2 headers, data frames, and
								trailers that force browsers to use gRPC-Web — a proxy-backed
								variant that carries the final status in the response body.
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
				<ProtobufVsJsonDemo />
				<SchemaEvolutionDemo />
				<GrpcStreamingDemo />
				<GrpcDeadlineDemo />
				<GrpcOverHttp2Demo />
			</motion.div>
		</div>
	);
}
