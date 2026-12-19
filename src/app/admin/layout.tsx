import { Suspense } from "react";
import { LogOut, QrCode } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { AdminNav } from "@/components/AdminNav";
import { signOut } from "@/app/login/actions";

// Not async on purpose: the shell renders immediately and the page starts loading
// at the same time. Each page checks admin access itself (and RLS protects the data).
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen lg:flex print:block">
      <aside className="print:hidden border-b border-slate-200 bg-white lg:fixed lg:inset-y-0 lg:flex lg:w-60 lg:flex-col lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between gap-3 px-4 py-4 lg:px-5 lg:py-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <QrCode className="h-4 w-4" />
            </div>
            <span className="font-semibold">Review Cards</span>
          </div>
          <form action={signOut} className="lg:hidden">
            <button className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Sign out">
              <LogOut className="h-4 w-4" />
            </button>
          </form>
        </div>
        <div className="px-3 pb-3 lg:flex-1 lg:pb-0">
          <AdminNav />
        </div>
        <div className="hidden border-t border-slate-200 p-4 lg:block">
          <Suspense fallback={<p className="h-4 text-xs text-slate-400">&nbsp;</p>}>
            <SignedInAs />
          </Suspense>
          <form action={signOut} className="mt-2">
            <button className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900">
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </form>
        </div>
      </aside>
      <main className="flex-1 lg:pl-60 print:pl-0">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</div>
      </main>
    </div>
  );
}

async function SignedInAs() {
  const { user } = await requireAdmin();
  return <p className="truncate text-xs text-slate-500">{user.email}</p>;
}
