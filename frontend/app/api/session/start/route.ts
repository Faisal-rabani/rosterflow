import { cookies } from "next/headers";
import { apiOrigin, cookieOptions, sameOrigin, sessionCookie, webOrigin } from "../../../../lib/workspace-session";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return new Response(null, { status: 403 });
  let signup = false;
  const fail = (code: string) => Response.redirect(webOrigin() + (signup ? "/signup" : "/login") + "?error=" + code, 303);
  try {
    const form = await request.formData();
    signup = form.get("intent") === "signup";
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    if (email.length > 254 || password.length > 256) return fail("signin");
    const result = await fetch(new URL(signup ? "/session/signup" : "/session", apiOrigin()), {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(8000),
      headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }),
    });
    if (result.status === 429) {
      const seconds = Number(result.headers.get("Retry-After"));
      return fail("locked&seconds=" + Math.min(600, Math.max(1, Math.floor(seconds || 300))));
    }
    if (!result.ok) return fail(result.status === 409 ? "duplicate" : result.status >= 500 ? "offline" : signup ? "invalid" : "signin");
    const { token, lifetime } = await result.json();
    (await cookies()).set(sessionCookie, token, cookieOptions(lifetime));
    return Response.redirect(webOrigin() + "/dashboard/manage", 303);
  } catch { return fail("offline"); }
}


