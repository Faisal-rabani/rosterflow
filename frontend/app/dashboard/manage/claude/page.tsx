import { ClaudePanels } from "../../../../components/workspace/claude-panels";

export default function ManagerClaudePage() {
  return (
    <>
      <header className="manager-heading">
        <p className="label">Integrations</p>
        <h1>Claude integration</h1>
      </header>
      <ClaudePanels />
    </>
  );
}
