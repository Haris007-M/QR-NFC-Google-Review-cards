import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { AdminShell } from "@/components/AdminShell";
import { signOut } from "@/app/login/actions";

// Not async on purpose: the shell renders immediately and the page starts loading
// at the same time. Each page checks admin access itself (and RLS protects the data).
export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminShell
      signOut={signOut}
      signedIn={
        <Suspense fallback={<p className="h-4 text-xs text-slate-400">&nbsp;</p>}>
          <SignedInAs />
        </Suspense>
      }
    >
      {children}
    </AdminShell>
  );
}

async function SignedInAs() {
  const { user } = await requireAdmin();
  return <p className="truncate text-xs text-slate-500">{user.email}</p>;
}
