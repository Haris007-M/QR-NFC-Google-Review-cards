import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/** One Supabase client per request, shared by the layout, the page and any helper. No network call. */
export const getSupabase = cache(async () => createClient());

/**
 * Use at the top of every admin page and Server Action.
 *
 * Speed notes:
 *  - `cache()` makes the layout and the page share ONE check per request.
 *  - `getClaims()` verifies the session token locally (no round trip when the
 *    project uses Supabase's asymmetric signing keys), instead of `getUser()`.
 *  - the token check and the admin check run in parallel.
 *  - pages start this check and their data queries together (see `Promise.all`
 *    in each page). Row level security already hides all data from non-admins,
 *    so the data can never leak even though both run at once.
 */
export const requireAdmin = cache(async () => {
  const supabase = await getSupabase();
  const [claimsRes, adminRes] = await Promise.all([supabase.auth.getClaims(), supabase.rpc("is_admin")]);

  const claims = claimsRes.data?.claims;
  if (!claims) redirect("/login");
  if (adminRes.error || !adminRes.data) redirect("/login?error=not_admin");

  return { supabase, user: { id: claims.sub, email: claims.email } };
});
