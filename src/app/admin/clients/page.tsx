import Link from "next/link";
import { Plus } from "lucide-react";
import { getSupabase, requireAdmin } from "@/lib/auth";
import { listClients } from "@/lib/queries";
import { ClientList } from "@/components/ClientList";
import { PageHeader } from "@/components/PageHeader";
import { SearchFilter } from "@/components/SearchFilter";

export default async function ClientsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const supabase = await getSupabase();
  const { q = "" } = await searchParams;
  const [, clients] = await Promise.all([requireAdmin(), listClients(supabase, { q })]);

  return (
    <div className="space-y-5 sm:space-y-6">
      <PageHeader
        title="Clients"
        subtitle="Everyone who bought a review card from you"
        action={
          <Link href="/admin/clients/new" className="btn-primary">
            <Plus className="h-4 w-4" /> Add client
          </Link>
        }
      />
      <SearchFilter basePath="/admin/clients" q={q} />
      <ClientList clients={clients} emptyText={q ? "No clients match your search." : "No clients yet."} />
    </div>
  );
}
