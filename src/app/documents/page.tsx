import { FileDown, FileText } from "lucide-react";
import { db } from "@/lib/db";

export const metadata = { title: "Публічна інформація", description: "Документи та офіційна інформація ліцею." };

export default async function DocumentsPage() {
  const documents = await db.document.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ category: "asc" }, { updatedAt: "desc" }],
  });
  const categories = [...new Set(documents.map((document) => document.category))];

  return (
    <main className="inner-page">
      <section className="inner-hero"><p className="eyebrow">ВІДКРИТІСТЬ І ПРОЗОРІСТЬ</p><h1>Публічна <em>інформація</em></h1><p>Офіційні документи й матеріали для учнів, батьків і громади.</p></section>
      <section className="section-wrap inner-content document-directory">
        {documents.length ? categories.map((category) => (
          <section className="document-category" key={category}>
            <h2>{category}</h2>
            <div>{documents.filter((document) => document.category === category).map((document) => (
              <a className="document-list-item" href={document.fileUrl} key={document.id} target="_blank" rel="noreferrer">
                <span className="document-list-icon"><FileText size={20} /></span>
                <span><strong>{document.title}</strong><small>{document.description || "Офіційний документ"} · оновлено {document.updatedAt.toLocaleDateString("uk-UA")}</small></span>
                <FileDown size={18} />
              </a>
            ))}</div>
          </section>
        )) : <div className="empty-state public-empty"><h2>Документи готуються до публікації</h2><p>Офіційні матеріали буде додано адміністрацією. Сторінка оновлюється з панелі керування.</p></div>}
      </section>
    </main>
  );
}
