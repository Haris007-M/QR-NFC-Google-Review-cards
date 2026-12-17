import { redirect } from "next/navigation";
import { QrCode } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { LoginForm } from "./LoginForm";
import { signOut } from "./actions";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: isAdmin } = await supabase.rpc("is_admin");
    if (isAdmin) redirect("/admin");
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
            <QrCode className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold">Review Cards</h1>
            <p className="text-sm text-slate-500">Admin sign in</p>
          </div>
        </div>

        {user ? (
          <div className="space-y-4">
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
              {user.email} is signed in but is not an admin.
            </p>
            <form action={signOut}>
              <button className="btn-secondary w-full">Sign out</button>
            </form>
          </div>
        ) : (
          <LoginForm initialError={error === "not_admin" ? "This account is not an admin." : undefined} />
        )}
      </div>
    </main>
  );
}
