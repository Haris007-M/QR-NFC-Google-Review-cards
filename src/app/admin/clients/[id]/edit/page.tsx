import { notFound } from "next/navigation";
import { getSupabase, requireAdmin } from "@/lib/auth";
import { ClientForm } from "@/components/ClientForm";
import { PageHeader } from "@/components/PageHeader";
import { updateClientAction } from "@/app/admin/actions";
import { getClient } from "@/lib/queries";
import { clientLabel } from "@/lib/format";

export default async function EditClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await getSupabase();
  const [, client] = await Promise.all([requireAdmin(), getClient(supabase, id)]);
  if (!client) notFound();

  return (
    <div className="max-w-3xl space-y-5 sm:space-y-6">
      <PageHeader title={`Edit ${clientLabel(client)}`} subtitle="The card link and QR code never change, so printed cards keep working." />
      <div className="card p-4 sm:p-6">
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
