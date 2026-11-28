import { cookies } from "next/headers";
export const sessionCookie = "rosterflow-session";
export const webOrigin = () => new URL(process.env.ROSTERFLOW_WEB_ORIGIN || process.env.RENDER_EXTERNAL_URL || "http://127.0.0.1:3000").origin;
export const apiOrigin = () => process.env.ROSTERFLOW_API_URL ?? "http://127.0.0.1:4000";
export const cookieOptions = (maxAge: number) => ({ httpOnly: true, sameSite: "lax" as const, secure: webOrigin().startsWith("https:"), path: "/", maxAge });
export async function sessionToken() { return (await cookies()).get(sessionCookie)?.value; }
export const sameOrigin = (request: Request) => request.headers.get("origin") === webOrigin();

