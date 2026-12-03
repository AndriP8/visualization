import { createFileRoute } from "@tanstack/react-router";
import { motion } from "motion/react";
import { AckFailureDemo } from "../components/message-queues/AckFailureDemo";
import { DeliveryModelDemo } from "../components/message-queues/DeliveryModelDemo";
import { OrderingDemo } from "../components/message-queues/OrderingDemo";
import { OutboxDemo } from "../components/message-queues/OutboxDemo";
import { QueueThroughputDemo } from "../components/message-queues/QueueThroughputDemo";
import { RetryDlqDemo } from "../components/message-queues/RetryDlqDemo";
import { PageHeader } from "../components/shared/PageHeader";

export const Route = createFileRoute("/message-queues")({
	component: MessageQueuesPage,
});

function MessageQueuesPage() {
	return (
		<div className="max-w-6xl mx-auto space-y-8">
			<PageHeader
				topic={{ label: "System Design", color: "blue" }}
				title="Message Queues & Backpressure"
				subtitle="A queue absorbs bursts by letting producers and consumers run at different speeds. It cannot absorb a permanent mismatch."
				gradient={{ from: "blue-400", to: "indigo-400" }}
				explanation={{
					content: (
						<div className="space-y-2 text-sm text-zinc-300">
							<p>
								When service A calls service B directly, B&apos;s speed becomes
								A&apos;s speed. A producer — the service that creates work — has
								to wait for a consumer that does the work, so a slow consumer
								makes every caller slow or failing.
							</p>
							<p>
								A queue is a bounded buffer between the two. The producer adds
								messages, the consumer takes them, and queue depth is the number
								of messages waiting. When the queue is full you have three
								choices: apply{" "}
								<span className="text-blue-300 font-medium">backpressure</span>{" "}
								— slowing the producer while the queue catches up — drop work,
								or add consumers. Acknowledging a message means the consumer
								tells the queue the work is done. Delivery guarantees decide
								what failure does:{" "}
								<span className="text-blue-300 font-medium">at-least-once</span>{" "}
								can deliver the same message twice, so consumers should be
								idempotent — processing a message twice has the same effect as
								processing it once.
							</p>
							<p className="text-zinc-400">
								The demos cover rate mismatch and the full-queue choice, work
								queues versus pub/sub and logs, ordering with partition keys,
								and acknowledgement failure under each guarantee. The last two
								cover retry with backoff into a{" "}
								<span className="text-blue-300 font-medium">
									dead-letter queue
								</span>{" "}
								and the transactional outbox that makes a database write and a
								publish recoverable together.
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
				<QueueThroughputDemo />
				<DeliveryModelDemo />
				<OrderingDemo />
				<AckFailureDemo />
				<RetryDlqDemo />
				<OutboxDemo />

				<section className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6">
					<h3 className="text-lg font-semibold text-zinc-50">
						When a queue helps — and when it does not
					</h3>
					<div className="mt-4 grid gap-6 md:grid-cols-2">
						<div>
							<h4 className="text-sm font-medium text-emerald-300">
								Use a queue when
							</h4>
							<ul className="mt-2 space-y-2 text-sm text-zinc-300">
								<li>
									Traffic arrives in bursts and the consumers need time to catch
									up.
								</li>
								<li>
									Work can finish later, so the producer does not need an answer
									now.
								</li>
								<li>
									A consumer can go offline, and the work must survive until it
									returns.
								</li>
							</ul>
						</div>
						<div>
							<h4 className="text-sm font-medium text-rose-300">
								Do not use a queue to
							</h4>
							<ul className="mt-2 space-y-2 text-sm text-zinc-300">
								<li>
									Hide a permanent capacity problem. If the average produce rate
									exceeds total consumer capacity, the queue fills and stays
									full.
								</li>
								<li>
									Replace a synchronous response the caller genuinely needs now.
								</li>
								<li>
									Promise exactly-once effects. Use at-least-once delivery plus
									an idempotent consumer to get effectively once.
								</li>
							</ul>
						</div>
					</div>
				</section>
			</motion.div>
		</div>
	);
}
