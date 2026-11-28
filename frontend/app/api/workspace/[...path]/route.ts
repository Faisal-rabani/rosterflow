import { sameOrigin, sessionToken } from "../../../../lib/workspace-session";

async function proxy(request: Request, context: { params: Promise<{ path: string[] }> }) {
  if (request.method !== "GET" && !sameOrigin(request)) return new Response(null, { status: 403 });
  const token = await sessionToken();
  if (!token) return Response.json({ error: "Sign in to access the workspace." }, { status: 401 });
  const { path } = await context.params;
  if (!path.every((segment) => /^[a-zA-Z0-9_-]+$/.test(segment)) ||
    !["rosters", "workforce", "availability", "settings", "pods", "brands", "processes", "employees", "leave", "mcp-token"].includes(path[0])) {
    return new Response(null, { status: 404 });
  }
  const api = process.env.ROSTERFLOW_API_URL ?? "http://127.0.0.1:4000";
  const upstream = new URL("/workspace/" + path.join("/") + new URL(request.url).search, api);
  try {
    const response = await fetch(upstream, {
      method: request.method, cache: "no-store", redirect: "error", signal: AbortSignal.timeout(12000),
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: request.method === "GET" ? undefined : request.body,
      ...(request.method === "GET" ? {} : { duplex: "half" }),
    });
    return new Response(response.body, { status: response.status, headers: {
      "Content-Type": response.headers.get("Content-Type") ?? "application/json", "Cache-Control": "no-store",
    } });
  } catch {
    return Response.json({ error: "The workspace service is unavailable." }, { status: 503 });
  }
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
