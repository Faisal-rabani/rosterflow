import { type Express } from "express";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { z } from "zod";
import { authorize, mcpUrl, protectedResource } from "./auth.ts";
import { assignmentSchema, availability, db, monthSchema, rosterDetails, saveDraft, workforce, WorkspaceError } from "./rosters.ts";

export function mountMcp(app: Express) {
  app.get("/.well-known/oauth-protected-resource/mcp", (_request, response) => {
    const metadata = protectedResource();
    if (!metadata) { response.sendStatus(503); return; }
    response.json(metadata);
  });

  app.all("/mcp", async (request, response) => {
    try {
      if (request.get("origin") && request.get("origin") !== process.env.MCP_ALLOWED_ORIGIN) {
        response.sendStatus(403);
        return;
      }
      const { organizationId, subject } = await authorize(request.get("authorization"), mcpUrl, "roster:read");
      if (request.method !== "POST") { response.set("Allow", "POST").sendStatus(405); return; }
      const server = new McpServer({ name: "RosterFlow", version: "1.0.0" });
      const result = (data: unknown) => ({ content: [{ type: "text" as const, text: JSON.stringify(data) }] });
      server.registerTool("get_workforce", { description: "Employees, eligibility and process staffing rules for your organization.", inputSchema: { month: monthSchema } },
        async ({ month }) => result(await workforce(organizationId, month)));
      server.registerTool("get_availability", { description: "Open shifts, required staffing and eligible available employee IDs.", inputSchema: { month: monthSchema } },
        async ({ month }) => result(await availability(organizationId, month)));
      server.registerTool("list_rosters", { description: "List roster versions for a month.", inputSchema: { month: monthSchema } },
        async ({ month }) => result(await db.roster.findMany({ where: { organizationId, month }, orderBy: { version: "desc" }, take: 50 })));
      server.registerTool("get_roster", { description: "Get assignments, coverage gaps and conflicts.", inputSchema: { id: z.string().max(100) } },
        async ({ id }) => result(await rosterDetails(organizationId, id)));
      server.registerTool("save_roster_draft", { description: "Validate and save proposed assignments as a new draft. This tool cannot publish.", inputSchema: { month: monthSchema, assignments: z.array(assignmentSchema).max(5000) } },
        async ({ month, assignments }) => {
          try {
            await authorize(request.get("authorization"), mcpUrl, "roster:draft");
            return result(await saveDraft(organizationId, subject, month, assignments, "MCP"));
          } catch (error) {
            return { ...result({ error: error instanceof WorkspaceError ? error.message : "Could not save draft" }), isError: true };
          }
        });
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
      response.once("close", () => { void server.close(); });
      await server.connect(transport);
      await transport.handleRequest(request, response, request.body);
    } catch (error) {
      if (response.headersSent) return;
      const status = error instanceof WorkspaceError ? error.status : 500;
      if (status === 401 && mcpUrl) response.set("WWW-Authenticate", 'Bearer resource_metadata="' + new URL("/.well-known/oauth-protected-resource/mcp", mcpUrl) + '", scope="roster:read roster:draft"');
      response.status(status).json({ error: error instanceof WorkspaceError ? error.message : "MCP request failed" });
    }
  });
}
