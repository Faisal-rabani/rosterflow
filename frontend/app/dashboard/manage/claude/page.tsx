import { apiOrigin } from "../../../../lib/workspace-session";
import { McpConnection } from "../../../../components/workspace/mcp-connection";
import { ClaudePanels } from "../../../../components/workspace/claude-panels";

export default function ManagerClaudePage() {
  return (
    <>
      <header className="manager-heading">
        <p className="label">Integrations</p>
        <h1>Claude integration</h1>
      </header>
      <McpConnection endpoint={new URL("/mcp", apiOrigin()).toString()} />
      <ClaudePanels />
    </>
  );
}
