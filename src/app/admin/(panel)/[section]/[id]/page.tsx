import { notFound } from "next/navigation";
import { contentSections, getContent, isContentSection } from "@/lib/admin-content";
import ContentForm from "../ContentForm";

export default async function EditContentPage({
  params,
}: {
  params: Promise<{ section: string; id: string }>;
}) {
  const { section: rawSection, id } = await params;
  if (!isContentSection(rawSection)) notFound();
  const initial = await getContent(rawSection, id);
  if (!initial) notFound();

  return (
    <>
      <div className="admin-page-heading">
        <div><p className="eyebrow">{contentSections[rawSection].label.toLocaleUpperCase("uk")}</p><h1>Редагування</h1><p>{initial.title}</p></div>
      </div>
      <section className="admin-card editor-card"><ContentForm section={rawSection} initial={initial} /></section>
    </>
  );
}
