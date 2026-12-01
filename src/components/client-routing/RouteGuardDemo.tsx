import { useState } from "react";
import { DemoSection } from "../shared/DemoSection";
import { ShikiCode } from "../shared/ShikiCode";
import { type GuardRun, getNextParam, runGuards } from "./routerModel";
import {
	BrowserBar,
	ChoiceButton,
	DemoButton,
	Stat,
	Takeaway,
} from "./routerUi";

const INITIAL_RUN: GuardRun = runGuards("/guide", {
	authenticated: false,
	guardLogin: false,
});

export function RouteGuardDemo() {
	const [authenticated, setAuthenticated] = useState(false);
	const [guardLogin, setGuardLogin] = useState(false);
	const [requested, setRequested] = useState<string | null>(null);
	const [run, setRun] = useState<GuardRun>(INITIAL_RUN);

	const open = (target: string) => {
		const next = runGuards(target, { authenticated, guardLogin });
		setRun(next);
		const redirected =
			next.chain.length > 1 && next.rendered?.split("?")[0] === "/login";
		setRequested(redirected ? target : null);
	};

	const signIn = () => {
		setAuthenticated(true);
		const current = run.rendered ?? "/guide";
		const fallback = current.split("?")[0] === "/login" ? "/" : current;
		setRun(
			runGuards(requested ?? fallback, { authenticated: true, guardLogin }),
		);
		setRequested(null);
	};

	const signOut = () => {
		setAuthenticated(false);
		setRequested(null);
		setRun(runGuards("/guide", { authenticated: false, guardLogin }));
	};

	const toggleGuardLogin = (next: boolean) => {
		setGuardLogin(next);
		setRun(runGuards(run.target, { authenticated, guardLogin: next }));
	};

	const displayedUrl = run.loop
		? (run.chain[run.chain.length - 1] ?? "/guide")
		: (run.rendered ?? "/guide");
	const renderedPath = run.rendered?.split("?")[0];
	const loginTarget =
		renderedPath === "/login" && run.rendered
			? getNextParam(run.rendered)
			: null;

	return (
		<DemoSection
			title="Demo 5: Route guards"
			description="The guard checks the session before rendering /account. When it redirects, it records the intended URL so sign-in can return there. Protect the login route too and a signed-out user cannot reach the form."
		>
			<div className="space-y-6">
				<BrowserBar
					url={displayedUrl}
					label="Guard rendered URL"
					status={authenticated ? "signed in" : "signed out"}
				/>

				<div className="flex flex-wrap gap-2">
					<DemoButton tone="indigo" onClick={() => open("/account")}>
						Open /account
					</DemoButton>
					<DemoButton tone="sky" onClick={() => open("/guide")}>
						Open /guide
					</DemoButton>
					<DemoButton onClick={() => open("/login")}>Open /login</DemoButton>
					{authenticated ? (
						<DemoButton tone="zinc" onClick={signOut}>
							Sign out
						</DemoButton>
					) : (
						<DemoButton tone="emerald" onClick={signIn}>
							Sign in
						</DemoButton>
					)}
				</div>

				<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
					<div className="flex flex-wrap items-center justify-between gap-2">
						<h4 className="text-sm font-semibold text-zinc-300">Guard chain</h4>
						<span className="text-xs text-zinc-500">
							{run.loop ? "Loop detected" : `${run.chain.length} hop(s)`}
						</span>
					</div>
					<ol className="mt-3 flex flex-wrap items-center gap-2">
						{run.chain.map((url, index) => (
							<li
								// biome-ignore lint/suspicious/noArrayIndexKey: a redirect chain can repeat the same URL
								key={`${url}-${index}`}
								className="flex items-center gap-2"
							>
								<span className="break-all rounded-md border border-zinc-700 bg-zinc-900 px-2 py-1 font-mono text-xs text-zinc-300">
									{url}
								</span>
								{index < run.chain.length - 1 && (
									<span className="text-zinc-500">→</span>
								)}
							</li>
						))}
					</ol>
				</div>

				<div className="grid gap-3 sm:grid-cols-3">
					<Stat
						label="Session"
						value={authenticated ? "Signed in" : "Signed out"}
						detail="Demo auth only. A real server owns the session."
					/>
					<Stat
						label="Intended route"
						value={requested ?? "None"}
						detail={
							requested
								? "Preserved in the next query parameter."
								: "No pending redirect."
						}
					/>
					<Stat
						label="Guard loop"
						value={run.loop ? "Yes" : "No"}
						detail={
							run.loop
								? "A guard redirected to a route it also guards."
								: "Every redirect reached a route the guard allows."
						}
					/>
				</div>

				{run.loop ? (
					<div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-rose-100">
						<p className="font-semibold">Redirect loop</p>
						<p className="mt-1 text-sm text-rose-200/90">
							The guard protects /login and redirects it back to /login, so the
							login form can never render. A guard must always allow the page it
							redirects to.
						</p>
						{!authenticated && (
							<p className="mt-2 text-xs text-rose-200/70">
								Sign in would break the loop in this demo, but a real anonymous
								user would be stuck.
							</p>
						)}
					</div>
				) : renderedPath === "/login" ? (
					<div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
						<p className="font-semibold text-amber-100">🔐 Login page</p>
						<p className="mt-1 text-sm text-amber-200/90">
							{run.chain.length > 1
								? "The guard redirected before /account rendered."
								: "You opened /login directly, so no guard ran."}
							{loginTarget ? (
								<>
									{" "}
									After sign-in, it will return to{" "}
									<span className="font-mono text-amber-100">
										{loginTarget}
									</span>
									.
								</>
							) : (
								" No intended URL was recorded, so sign-in falls back to the home page."
							)}
						</p>
						{!authenticated && (
							<p className="mt-2 text-xs text-amber-200/70">
								Use the Sign in button above to simulate a successful session.
							</p>
						)}
					</div>
				) : renderedPath === "/account" ? (
					<div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
						<p className="font-semibold text-emerald-100">🔒 Account page</p>
						<p className="mt-1 text-sm text-emerald-200/90">
							The guard allowed the route because the session exists. The client
							redirect was only a UX step; the server must still reject the
							account request without a valid session.
						</p>
					</div>
				) : (
					<div className="rounded-xl border border-zinc-800 bg-zinc-950/40 p-4">
						<p className="font-semibold text-zinc-200">
							📖 Public route {renderedPath ?? ""}
						</p>
						<p className="mt-1 text-sm text-zinc-400">
							No guard blocks this route. Open /account to see the redirect,
							then toggle the broken guard to see the loop.
						</p>
					</div>
				)}

				<ChoiceButton
					active={guardLogin}
					onClick={() => toggleGuardLogin(!guardLogin)}
				>
					Bug: guard also protects /login
				</ChoiceButton>

				<div className="grid gap-4 lg:grid-cols-2">
					<ShikiCode
						language="javascript"
						code={`if (!session) {
  const next = encodeURIComponent(
    location.pathname + location.search + location.hash,
  );
  return redirect(\`/login?next=\${next}\`);
}

// After a successful sign-in
const target =
  next?.startsWith("/") && !next.startsWith("//") ? next : "/";
return redirect(target);`}
						showLineNumbers={false}
						className="text-xs"
					/>
					<div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm">
						<p className="font-semibold text-rose-100">
							A guard is not authorization
						</p>
						<p className="mt-2 text-rose-200/90">
							Hiding /account in the client only changes what the UI renders. A
							user can edit JavaScript, call the API directly, or replay an old
							response. The server must check the session on every protected
							request.
						</p>
					</div>
				</div>

				<Takeaway tone="rose">
					Guards redirect before rendering and preserve the intended URL. They
					improve navigation UX, but access control belongs on the server.
				</Takeaway>
			</div>
		</DemoSection>
	);
}
