import { notFound } from "next/navigation";
import { workforceSections } from "../../../../../lib/workforce-sections";
import { WorkforceManager } from "../workforce-manager";

export default async function WorkforceSectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const selected = workforceSections.find(({ key }) => key === section);
  if (!selected) notFound();

  return (
    <>
      <header className="manager-heading">
        <p className="label">Workforce</p>
        <h1>{selected.label}</h1>
        <p>{selected.description}</p>
      </header>
      <WorkforceManager key={selected.key} group={selected.key} />
    </>
  );
}
