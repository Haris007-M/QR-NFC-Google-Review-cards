import type { LucideIcon } from "lucide-react";

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = "slate",
  hint,
}: {
  label: string;
  value: string | number;
  icon: LucideIcon;
  tone?: "slate" | "emerald" | "amber" | "red" | "indigo";
  hint?: string;
}) {
  const tones = {
    slate: "bg-slate-100 text-slate-600",
    emerald: "bg-emerald-50 text-emerald-600",
    amber: "bg-amber-50 text-amber-600",
    red: "bg-red-50 text-red-600",
    indigo: "bg-indigo-50 text-indigo-600",
  };
  return (
    <div className="card min-w-0 p-3.5 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-xs font-medium text-slate-500 sm:text-sm">{label}</p>
        <div className={`hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg sm:flex ${tones[tone]}`}>
          <Icon className="h-4.5 w-4.5" />
        </div>
      </div>
      <p className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 sm:mt-3 sm:text-2xl">{value}</p>
      {hint && <p className="mt-0.5 truncate text-xs text-slate-500 sm:mt-1">{hint}</p>}
    </div>
  );
}
