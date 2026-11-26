import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";
import { match } from "ts-pattern";
import { DemoSection } from "../shared/DemoSection";

type Defense = "none" | "samesite" | "token";
type Tone = "attack" | "browser" | "server" | "defense";

interface FlowStep {
	title: string;
	detail: string;
	tone: Tone;
}

const TONE_CLASSES: Record<Tone, string> = {
	attack: "text-rose-300",
	browser: "text-sky-300",
	server: "text-amber-300",
	defense: "text-emerald-300",
};

const DEFENSES: { id: Defense; label: string }[] = [
	{ id: "none", label: "No defense" },
	{ id: "samesite", label: "SameSite=Lax" },
	{ id: "token", label: "CSRF token" },
];

function buildSteps(defense: Defense): FlowStep[] {
	const signIn: FlowStep = {
		title: "The user signs in at bank.example.com",
		detail:
			"The server sets a session cookie. The browser stores it and attaches it to later requests to bank.example.com.",
		tone: "browser",
	};

	if (defense === "samesite") {
		return [
			signIn,
			{
				title: "evil.example runs a cross-site fetch to the bank",
				detail:
					"A POST with a safelisted content type is a simple request, so the browser sends no preflight. This session cookie is SameSite=Lax.",
				tone: "attack",
			},
			{
				title: "The browser sends the POST without the session cookie",
				detail:
					"SameSite=Lax sends the cookie only on top-level navigations with safe methods. A cross-site fetch is neither, so the cookie is withheld.",
				tone: "browser",
			},
			{
				title: "The bank rejects the request",
				detail:
					"No session means no write. The page also cannot read the reply, but the cookie rule already stopped the attack.",
				tone: "defense",
			},
		];
	}

	if (defense === "token") {
		return [
			{
				...signIn,
				detail:
					"The server sets a session cookie and embeds a random CSRF token in the bank's own pages. The server checks that token on every write.",
			},
			{
				title: "evil.example runs the same cross-site fetch",
				detail:
					"The browser will attach the cookie, but the fetch cannot include the CSRF token. The same-origin policy stops evil.example from reading the bank page that contains it.",
				tone: "attack",
			},
			{
				title: "The browser sends the POST with the cookie but no token",
				detail:
					"Assume this session cookie is SameSite=None, so the cookie does travel. The missing token is the barrier.",
				tone: "browser",
			},
			{
				title: "The bank rejects the request",
				detail:
					"The token does not match the value stored in the session. No write happens.",
				tone: "defense",
			},
		];
	}

	return [
		signIn,
		{
			title: "evil.example runs a cross-site fetch to the bank",
			detail:
				"A POST with a safelisted content type is a simple request, so the browser sends no preflight. The page needs no response to trigger the write.",
			tone: "attack",
		},
		{
			title: "The browser sends the POST with the session cookie",
			detail:
				"Assume this session cookie is SameSite=None, so the browser attaches it. The request reaches bank.example.com.",
			tone: "browser",
		},
		{
			title: "The bank processes the transfer",
			detail:
				"The server sees a valid session and performs the write. It cannot tell that evil.example sent the request.",
			tone: "server",
		},
		{
			title: "The page cannot read the response",
			detail:
				"The response has no Access-Control-Allow-Origin for evil.example, so the page cannot read the reply. The write already happened.",
			tone: "browser",
		},
	];
}

export function CorsVsCsrfDemo() {
	const [defense, setDefense] = useState<Defense>("none");
	const [step, setStep] = useState(-1);

	const steps = buildSteps(defense);
	const finished = step === steps.length - 1;
	const outcome = match(defense)
		.with("none", () => ({
			title: "CORS did not protect the write",
			detail:
				"The POST changed data and the browser hid only the response. CORS controls what a page can read, not what a simple request can do.",
			blocked: true,
		}))
		.with("samesite", () => ({
			title: "SameSite protected the write",
			detail:
				"The cookie never left the browser on the cross-site POST, so the server could not authenticate the forged request.",
			blocked: false,
		}))
		.with("token", () => ({
			title: "The CSRF token protected the write",
			detail:
				"The request reached the server with the cookie but could not include the secret token, so the server rejected it.",
			blocked: false,
		}))
		.exhaustive();

	function pickDefense(next: Defense) {
		setDefense(next);
		setStep(-1);
	}

	return (
		<DemoSection
			title="Demo 6: CORS protects reads, not simple writes"
			description="A malicious page sends a cross-origin POST: step through what reaches the server, what the browser hides, and which write-side defense stops it."
		>
			<div className="space-y-5">
				<div>
					<fieldset>
						<legend className="mb-1 text-xs font-semibold uppercase tracking-wider text-zinc-500">
							Write-side defense
						</legend>
						<div className="flex flex-wrap gap-2">
							{DEFENSES.map((item) => (
								<button
									key={item.id}
									type="button"
									onClick={() => pickDefense(item.id)}
									aria-pressed={defense === item.id}
									className={`rounded border px-3 py-1.5 text-sm font-medium transition-colors ${
										defense === item.id
											? "border-rose-500/60 bg-rose-500/20 text-rose-300"
											: "border-zinc-700 bg-zinc-800 text-zinc-300 hover:border-zinc-600"
									}`}
								>
									{item.label}
								</button>
							))}
						</div>
					</fieldset>
				</div>

				<div className="flex flex-wrap items-center justify-between gap-2">
					<p className="text-sm font-semibold text-zinc-300">Attack flow</p>
					<div className="flex gap-2">
						{step === -1 ? (
							<button
								type="button"
								onClick={() => setStep(0)}
								className="rounded border border-rose-500/60 bg-rose-500/20 px-3 py-1.5 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/30"
							>
								Send forged request
							</button>
						) : (
							<>
								{!finished && (
									<button
										type="button"
										onClick={() => setStep((current) => current + 1)}
										className="rounded bg-zinc-700 px-3 py-1.5 text-xs font-medium text-zinc-200 transition-colors hover:bg-zinc-600"
									>
										Next step →
									</button>
								)}
								<button
									type="button"
									onClick={() => setStep(-1)}
									className="rounded bg-zinc-800 px-3 py-1.5 text-xs font-medium text-zinc-400 transition-colors hover:bg-zinc-700"
								>
									Reset
								</button>
							</>
						)}
					</div>
				</div>

				<div className="space-y-2">
					{steps.map((item, index) => (
						<AnimatePresence key={item.title}>
							{index <= step && (
								<motion.div
									initial={{ opacity: 0, x: -12 }}
									animate={{ opacity: 1, x: 0 }}
									className={`rounded-lg border p-3 text-sm ${match(item.tone)
										.with(
											"defense",
											() => "border-emerald-500/40 bg-emerald-500/10",
										)
										.with("server", () => "border-amber-500/40 bg-amber-500/10")
										.otherwise(() => "border-zinc-700 bg-zinc-800")}`}
								>
									<p
										className={`text-xs font-semibold ${TONE_CLASSES[item.tone]}`}
									>
										Step {index + 1}: {item.title}
									</p>
									<p className="mt-1 text-xs text-zinc-400">{item.detail}</p>
								</motion.div>
							)}
						</AnimatePresence>
					))}
				</div>

				{finished && (
					<div
						className={`rounded-lg border p-4 ${
							outcome.blocked
								? "border-red-500/40 bg-red-500/10"
								: "border-emerald-500/40 bg-emerald-500/10"
						}`}
					>
						<p
							className={`text-sm font-semibold ${
								outcome.blocked ? "text-red-300" : "text-emerald-300"
							}`}
						>
							{outcome.title}
						</p>
						<p className="mt-1 text-sm text-zinc-300">{outcome.detail}</p>
					</div>
				)}

				<div className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 text-sm">
					<p className="font-semibold text-rose-300">What to notice</p>
					<p className="mt-1 text-zinc-300">
						CORS controls whether a page can read a response. It does not stop a
						simple cross-site POST from reaching the server.{" "}
						<span className="text-emerald-300">SameSite</span> keeps the session
						cookie off the forged request, and a{" "}
						<span className="text-emerald-300">CSRF token</span> makes the
						request unverifiable without a secret the attacker cannot read.
					</p>
				</div>
			</div>
		</DemoSection>
	);
}
