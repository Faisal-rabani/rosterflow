import Link from "next/link";
import { ClaudePanels } from "../../../components/workspace/claude-panels";

export default function ClaudeIntegrationPage() {
  return (
    <main className="operations">
      <div className="wrap workspace-content">
        <Link href="/dashboard">← Sample workspace</Link>
        <h1>Claude integration</h1>
        <ClaudePanels />
      </div>
    </main>
  );
}
