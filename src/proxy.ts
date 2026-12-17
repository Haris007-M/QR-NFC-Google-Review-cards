import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // Only the admin area and login need the session. The public /r/* card links stay fast.
  matcher: ["/admin/:path*", "/api/qr/:path*", "/api/cards/:path*", "/login"],
};
