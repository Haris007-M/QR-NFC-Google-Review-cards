import { getSupabase, requireAdmin } from "@/lib/auth";
import { ClientForm } from "@/components/ClientForm";
import { createClientAction } from "@/app/admin/actions";

export default async function NewClientPage() {
  const supabase = await getSupabase();
  const [, { data }] = await Promise.all([
    requireAdmin(),
    supabase.from("cards").select("id, code, batch").is("client_id", null).order("code").limit(300),
  ]);
  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Add client</h1>
        <p className="text-sm text-slate-500">
          Save who bought from you. Pick one of your pre-printed blank cards, or let a new card be created.
        </p>
      </div>
      <div className="card p-6">
        <ClientForm action={createClientAction} freeCards={data ?? []} submitLabel="Create client" cancelHref="/admin/clients" />
      </div>
    </div>
  );
}
