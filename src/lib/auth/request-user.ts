import { getServerClient } from "@/lib/supabase/server";
import type { User } from "@supabase/supabase-js";

function bearerToken(request: Request): string {
  return String(request.headers.get("authorization") ?? "")
    .replace(/^Bearer\s+/i, "")
    .trim();
}

/** Session cookie, sinon JWT envoyé par le client (Safari / course cookies). */
export async function getRequestAuthUser(request: Request): Promise<User | null> {
  const supabase = await getServerClient();
  if (supabase) {
    const { data } = await supabase.auth.getUser();
    if (data.user) return data.user;
    const token = bearerToken(request);
    if (token) {
      const { data: fromJwt } = await supabase.auth.getUser(token);
      if (fromJwt.user) return fromJwt.user;
    }
  }
  return null;
}
