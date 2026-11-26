import type { HeaderLine } from "./preflight";

interface HeaderListProps {
	title: string;
	headers: HeaderLine[];
}

export function HeaderList({ title, headers }: HeaderListProps) {
	return (
		<div className="min-w-0">
			<p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-500">
				{title}
			</p>
			{headers.length === 0 ? (
				<p className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-500">
					No CORS headers
				</p>
			) : (
				<dl className="space-y-1 rounded-lg border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs">
					{headers.map((header) => (
						<div
							key={`${header.name}-${header.value}`}
							className="flex flex-wrap gap-x-2"
						>
							<dt className="text-rose-300">{header.name}:</dt>
							<dd className="break-all text-zinc-300">{header.value}</dd>
						</div>
					))}
				</dl>
			)}
		</div>
	);
}
