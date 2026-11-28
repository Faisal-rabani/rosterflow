import { cookies } from "next/headers";
import { apiOrigin, cookieOptions, sameOrigin, sessionCookie, sessionToken, webOrigin } from "../../../../lib/workspace-session";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  const token = await sessionToken();
  if (token) {
    try {
      const result = await fetch(new URL("/session", apiOrigin()), {
        method: "DELETE", headers: { Authorization: "Bearer " + token }, signal: AbortSignal.timeout(5000), redirect: "error",
      });
      if (!result.ok && result.status !== 401) return new Response("Could not sign out. Try again.", { status: 503 });
    } catch { return new Response("Could not sign out. Try again.", { status: 503 }); }
  }
  (await cookies()).set(sessionCookie, "", cookieOptions(0));
  return Response.redirect(webOrigin() + "/login", 303);
}
