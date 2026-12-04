import { notFound } from "next/navigation";
import { contentSections, isContentSection } from "@/lib/admin-content";
import ContentForm from "../ContentForm";

export default async function NewContentPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!isContentSection(section)) notFound();

  return (
    <>
      <div className="admin-page-heading">
        <div><p className="eyebrow">{contentSections[section].label.toLocaleUpperCase("uk")}</p><h1>Створити матеріал</h1></div>
      </div>
      <section className="admin-card editor-card"><ContentForm section={section} /></section>
    </>
  );
}
