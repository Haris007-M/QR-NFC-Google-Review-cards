import { notFound } from "next/navigation";
import { getSupabase, requireAdmin } from "@/lib/auth";
import { ClientForm } from "@/components/ClientForm";
import { updateClientAction } from "@/app/admin/actions";
import { getClient } from "@/lib/queries";
import { clientLabel } from "@/lib/format";

export default async function EditClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await getSupabase();
  const [, client] = await Promise.all([requireAdmin(), getClient(supabase, id)]);
  if (!client) notFound();

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Edit {clientLabel(client)}</h1>
        <p className="text-sm text-slate-500">The card link and QR code never change, so printed cards keep working.</p>
      </div>
      <div className="card p-6">
        <ClientForm
          action={updateClientAction.bind(null, client.id)}
          client={client}
          submitLabel="Save changes"
          cancelHref={`/admin/clients/${client.id}`}
        />
      </div>
    </div>
  );
}
