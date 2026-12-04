import Link from "next/link";
import { Search } from "lucide-react";
import { db } from "@/lib/db";

export const metadata = { title: "Пошук по сайту" };

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const query = (await searchParams).q?.trim().slice(0, 100) || "";
  const [news, pages, documents] = query ? await Promise.all([
    db.newsPost.findMany({
      where: {
        AND: [
          { OR: [
            { status: "PUBLISHED", publishedAt: { lte: new Date() } },
            { status: "SCHEDULED", scheduledAt: { lte: new Date() } },
          ] },
          { OR: [{ title: { contains: query } }, { excerpt: { contains: query } }] },
        ],
      },
      take: 20,
    }),
    db.page.findMany({
      where: { status: "PUBLISHED", OR: [{ title: { contains: query } }, { description: { contains: query } }, { body: { contains: query } }] },
      take: 20,
    }),
    db.document.findMany({
      where: { status: "PUBLISHED", OR: [{ title: { contains: query } }, { description: { contains: query } }] },
      take: 20,
    }),
  ]) : [[], [], []];

  return (
    <main className="inner-page">
      <section className="inner-hero"><p className="eyebrow">ЗНАЙТИ НА САЙТІ</p><h1>Пошук</h1></section>
      <section className="section-wrap inner-content">
        <form className="filter-bar"><label className="search-field"><Search size={17} /><input name="q" defaultValue={query} placeholder="Введіть пошуковий запит" /></label><button className="button button-dark">Шукати</button></form>
        {query && <div className="search-results">
          <h2>Результати за запитом «{query}»</h2>
          {[...news.map((item) => ({ title: item.title, description: item.excerpt, href: `/news/${item.slug}`, type: "Новина" })),
            ...pages.map((item) => ({ title: item.title, description: item.description, href: `/pages/${item.slug}`, type: "Сторінка" })),
            ...documents.map((item) => ({ title: item.title, description: item.description, href: item.fileUrl, type: "Документ" }))].map((item) => (
            <Link href={item.href} key={`${item.type}-${item.href}`}><small>{item.type}</small><strong>{item.title}</strong><p>{item.description}</p></Link>
          ))}
          {!news.length && !pages.length && !documents.length && <p className="empty-note">Нічого не знайдено.</p>}
        </div>}
      </section>
    </main>
  );
}
