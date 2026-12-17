import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Use at the top of every admin page and Server Action.
 * Verifies the session with Supabase Auth and checks the admin_users table.
 */
export async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: isAdmin, error } = await supabase.rpc("is_admin");
  if (error || !isAdmin) redirect("/login?error=not_admin");

  return { supabase, user };
}
