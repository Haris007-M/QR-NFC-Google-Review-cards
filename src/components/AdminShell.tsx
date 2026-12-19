import { LogOut, QrCode } from "lucide-react";
import { AdminNav, AdminTabBar } from "@/components/AdminNav";

/**
 * The admin frame. Phones get a slim top bar + a bottom tab bar (thumb reach);
 * desktops get the classic left sidebar. `signedIn` is the "signed in as" line and
 * `signOut` the sign-out form action, passed in so this file stays presentational.
 */
export function AdminShell({
  children,
  signedIn,
  signOut,
}: {
  children: React.ReactNode;
  signedIn: React.ReactNode;
  signOut: () => Promise<void>;
}) {
  return (
    <div className="min-h-screen lg:flex print:block">
      {/* Phone / tablet top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur lg:hidden print:hidden">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <QrCode className="h-4 w-4" />
          </div>
          <span className="font-semibold">Review Cards</span>
        </div>
        <form action={signOut}>
          <button className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-500 active:bg-slate-100" aria-label="Sign out">
            <LogOut className="h-5 w-5" />
          </button>
        </form>
      </header>

      {/* Desktop sidebar */}
      <aside className="hidden border-r border-slate-200 bg-white lg:fixed lg:inset-y-0 lg:flex lg:w-60 lg:flex-col print:hidden">
        <div className="flex items-center gap-2.5 px-5 py-6">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <QrCode className="h-4 w-4" />
          </div>
          <span className="font-semibold">Review Cards</span>
        </div>
        <div className="flex-1 px-3">
          <AdminNav />
        </div>
        <div className="border-t border-slate-200 p-4">
          {signedIn}
          <form action={signOut} className="mt-2">
            <button className="flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900">
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </form>
        </div>
      </aside>

      <main className="min-w-0 flex-1 lg:pl-60 print:pl-0">
        <div className="pb-tabbar mx-auto max-w-7xl px-4 pt-5 sm:px-6 sm:pt-6 lg:px-8 lg:pt-8 lg:pb-8 print:p-0">{children}</div>
      </main>

      <AdminTabBar />
    </div>
  );
}
