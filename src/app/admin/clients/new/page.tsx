import { requireAdmin } from "@/lib/auth";
import { ClientForm } from "@/components/ClientForm";
import { createClientAction } from "@/app/admin/actions";

export default async function NewClientPage() {
  await requireAdmin();
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Add client</h1>
        <p className="text-sm text-slate-500">
          A unique card link and QR code are created automatically. The client starts as <b>Pending</b> until you confirm their payment.
        </p>
      </div>
      <div className="card p-6">
        <ClientForm action={createClientAction} submitLabel="Create client" cancelHref="/admin/clients" />
      </div>
    </div>
  );
}
