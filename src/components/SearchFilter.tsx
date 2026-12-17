import Link from "next/link";
import { Search } from "lucide-react";

export type FilterOption = { value: string; label: string; count?: number };

/** Plain GET form + status tabs — works without JavaScript. */
export function SearchFilter({
  basePath,
  q,
  status,
  options,
}: {
  basePath: string;
  q: string;
  status: string;
  options: FilterOption[];
}) {
  const href = (value: string) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (value !== "all") p.set("status", value);
    const s = p.toString();
    return s ? `${basePath}?${s}` : basePath;
  };

  return (
    <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1">
        {options.map((o) => (
          <Link
            key={o.value}
            href={href(o.value)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              status === o.value ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
            }`}
          >
            {o.label}
            {o.count !== undefined && <span className="ml-1.5 text-xs text-slate-400">{o.count}</span>}
          </Link>
        ))}
      </div>
      <form action={basePath} className="relative w-full lg:w-80">
        {status !== "all" && <input type="hidden" name="status" value={status} />}
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input name="q" defaultValue={q} placeholder="Search name, owner, phone, email…" className="input pl-9" />
      </form>
    </div>
  );
}
