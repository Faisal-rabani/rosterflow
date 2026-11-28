const apiBase = process.env.ROSTERFLOW_API_URL ?? "http://127.0.0.1:4000";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  try {
    const upstream = await fetch(new URL("/rosters?" + params, apiBase), {
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    return Response.json(await upstream.json(), { status: upstream.status });
  } catch {
    return Response.json({ error: "The scheduling service is unavailable. Try again shortly." }, { status: 503 });
  }
}
