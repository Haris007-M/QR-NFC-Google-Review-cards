import Link from "next/link";
import { Search } from "lucide-react";

export type FilterOption = { value: string; label: string; count?: number };

/** Plain GET form + optional status tabs — works without JavaScript. Search sits on top on phones. */
export function SearchFilter({
  basePath,
  q,
  status = "all",
  options = [],
  extra = {},
  placeholder = "Search name, phone, email…",
}: {
  basePath: string;
  q: string;
  status?: string;
  options?: FilterOption[];
  extra?: Record<string, string>;
  placeholder?: string;
}) {
  const href = (value: string) => {
    const p = new URLSearchParams(extra);
    if (q) p.set("q", q);
    if (value !== "all") p.set("status", value);
    const s = p.toString();
    return s ? `${basePath}?${s}` : basePath;
  };

  return (
    <div className="flex flex-col gap-3 lg:flex-row-reverse lg:items-center lg:justify-between">
      <form action={basePath} role="search" className="relative w-full lg:w-80">
        {status !== "all" && <input type="hidden" name="status" value={status} />}
        {Object.entries(extra).map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v} />
        ))}
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input type="search" name="q" defaultValue={q} placeholder={placeholder} enterKeyHint="search" autoComplete="off" className="input pl-9" />
      </form>
      {options.length > 0 && (
        <div className="grid auto-cols-fr grid-flow-col gap-1 rounded-xl bg-slate-100 p-1 lg:inline-grid">
          {options.map((o) => (
            <Link
              key={o.value}
              href={href(o.value)}
              className={`flex min-h-10 items-center justify-center rounded-lg px-3 py-1.5 text-center text-sm font-medium whitespace-nowrap transition ${
                status === o.value ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {o.label}
              {o.count !== undefined && <span className="ml-1.5 text-xs text-slate-400">{o.count}</span>}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
