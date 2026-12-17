import type { ClientStatus } from "@/lib/types";
import { daysUntil } from "@/lib/format";

const STYLES: Record<ClientStatus, string> = {
  active: "bg-emerald-50 text-emerald-700 ring-emerald-600/20",
  pending: "bg-amber-50 text-amber-800 ring-amber-600/20",
  deactivated: "bg-red-50 text-red-700 ring-red-600/20",
};
const DOTS: Record<ClientStatus, string> = {
  active: "bg-emerald-500",
  pending: "bg-amber-500",
  deactivated: "bg-red-500",
};
const LABELS: Record<ClientStatus, string> = { active: "Active", pending: "Pending", deactivated: "Deactivated" };

export function StatusBadge({ status }: { status: ClientStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${STYLES[status]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${DOTS[status]}`} />
      {LABELS[status]}
    </span>
  );
}

/** Small hint under a due date: "in 5 days", "due today", "3 days overdue". */
export function DueHint({ date, status }: { date: string | null; status: ClientStatus }) {
  const d = daysUntil(date);
  if (d === null || status !== "active") return null;
  if (d < 0) return <span className="text-xs font-medium text-red-600">{-d} day{d === -1 ? "" : "s"} overdue</span>;
  if (d === 0) return <span className="text-xs font-medium text-amber-700">Due today</span>;
  if (d <= 7) return <span className="text-xs font-medium text-amber-700">in {d} day{d === 1 ? "" : "s"}</span>;
  return <span className="text-xs text-slate-500">in {d} days</span>;
}
