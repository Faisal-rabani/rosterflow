"use client";

import { useEffect, useState } from "react";

type TokenStatus = { expiresAt: string; canSaveDrafts: boolean };

export function McpConnection({ endpoint }: { endpoint: string }) {
  const [status, setStatus] = useState<TokenStatus | null>(null);
  const [token, setToken] = useState("");
  const [canSaveDrafts, setCanSaveDrafts] = useState(false);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(true);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch("/api/workspace/mcp-token", { signal: controller.signal });
        if (!response.ok) throw new Error("Could not load connector status.");
        setStatus(await response.json());
      } catch {
        if (!controller.signal.aborted) setMessage("Could not load connector status. Check that the API has been updated.");
      } finally {
        if (!controller.signal.aborted) setPending(false);
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  async function update(revoke: boolean) {
    setPending(true);
    setMessage("");
    try {
      const response = await fetch("/api/workspace/mcp-token", {
        method: revoke ? "DELETE" : "POST",
        headers: { "Content-Type": "application/json" },
        body: revoke ? undefined : JSON.stringify({ canSaveDrafts }),
      });
      if (!response.ok) throw new Error("Could not update the MCP token. Check that you are signed in and the API is up to date.");
      if (revoke) {
        setToken("");
        setStatus(null);
        setMessage("Token revoked.");
      } else {
        const data: TokenStatus & { token: string } = await response.json();
        setToken(data.token);
        setStatus({ expiresAt: data.expiresAt, canSaveDrafts: data.canSaveDrafts });
        setMessage("Token created. Copy it before leaving this page.");
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update the MCP token.");
    } finally { setPending(false); }
  }

  const config = JSON.stringify({ mcpServers: { rosterflow: { type: "http", url: endpoint,
    headers: { Authorization: "Bearer " + "$" + "{ROSTERFLOW_MCP_TOKEN}" },
  } } }, null, 2);
  const active = status && Date.parse(status.expiresAt) > Date.now();

  return (
    <section className="workspace-panel">
      <h2>Connect Claude Code</h2>
      <p>Create an organization-scoped token. It expires after seven days. Creating a new one replaces the previous token.</p>
      {status && <p>{active ? (status.canSaveDrafts ? "Read and save drafts" : "Read only") : "Expired"} · {new Date(status.expiresAt).toLocaleString()}</p>}
      <div className="planner-form">
        <label className="leave-control"><input type="checkbox" checked={canSaveDrafts} onChange={(event) => setCanSaveDrafts(event.target.checked)} disabled={pending} /> Allow saving drafts</label>
        <button className="button" type="button" disabled={pending} onClick={() => void update(false)}>{active ? "Replace token" : "Create token"}</button>
        {status && <button className="version-link" type="button" disabled={pending} onClick={() => void update(true)}>Revoke token</button>}
      </div>
      {message && <p role="status">{message}</p>}
      {token && <div className="planner-form">
        <label>Access token <input type="password" aria-label="MCP access token" readOnly value={token} /></label>
        <button className="version-link" type="button" onClick={() => void navigator.clipboard.writeText(token).then(
          () => setMessage("Token copied."), () => setMessage("Could not copy. Select the token field and copy it manually."),
        )}>Copy token</button>
      </div>}
      <ol>
        <li>Set <code>ROSTERFLOW_MCP_TOKEN</code> in the terminal where you run Claude Code.</li>
        <li>Add this entry to your project’s Claude Code MCP configuration.</li>
        <li>Open Claude Code and use <code>/mcp</code> to check the connection.</li>
      </ol>
      <pre className="mcp-config"><code>{config}</code></pre>
    </section>
  );
}
