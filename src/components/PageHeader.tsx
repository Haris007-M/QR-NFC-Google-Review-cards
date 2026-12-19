/** Page title + one-line help. The action (e.g. "Add client") goes full width under the title on phones. */
export function PageHeader({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{title}</h1>
        {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      </div>
      {action && <div className="flex flex-col sm:block [&>*]:w-full sm:[&>*]:w-auto">{action}</div>}
    </div>
  );
}
