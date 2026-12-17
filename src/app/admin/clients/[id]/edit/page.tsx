import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { ClientForm } from "@/components/ClientForm";
import { updateClientAction } from "@/app/admin/actions";
import type { Client } from "@/lib/types";

export default async function EditClientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("clients").select("*").eq("id", id).maybeSingle();
  if (!data) notFound();
  const client = data as Client;

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Edit {client.business_name}</h1>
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
