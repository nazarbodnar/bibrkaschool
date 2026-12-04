import Image from "next/image";
import { notFound } from "next/navigation";
import PageBlocks from "@/components/PageBlocks";
import { db } from "@/lib/db";
import { pageBlocksSchema } from "@/lib/page-blocks";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = await db.page.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: { title: true, description: true },
  });
  return page ? { title: page.title, description: page.description || page.title } : { title: "Сторінку не знайдено" };
}

export default async function ContentPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [page, staff] = await Promise.all([
    db.page.findFirst({ where: { slug, status: "PUBLISHED" } }),
    slug === "administratsiya-litseyu"
      ? db.staffMember.findMany({
          where: { isVisible: true },
          orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        })
      : Promise.resolve([]),
  ]);
  if (!page) notFound();
  const parsedBlocks = pageBlocksSchema.parse(JSON.parse(page.blocksJson || "[]"));
  const visibleBlocks = parsedBlocks.filter((block) => block.enabled);

  return (
    <main className="inner-page">
      <section className="inner-hero"><p className="eyebrow">ІНФОРМАЦІЯ ДЛЯ СПІЛЬНОТИ</p><h1>{page.title}</h1><p>{page.description}</p></section>
      {page.coverUrl && <div className="page-cover"><Image src={page.coverUrl} alt="" fill sizes="100vw" /></div>}
      {visibleBlocks.length ? (
        <PageBlocks blocks={visibleBlocks} />
      ) : page.body ? (
        <section className="section-wrap about-body"><div className="article-body">{page.body}</div></section>
      ) : null}
      {slug === "administratsiya-litseyu" && (
        <section className="section-wrap staff-section">
          <div className="section-heading"><div><div className="section-kicker">КЕРІВНИЦТВО ТА ФАХІВЦІ</div><h2>Команда <em>ліцею</em></h2></div></div>
          {staff.length ? <div className="staff-grid">{staff.map((member) => (
            <article className="staff-card" key={member.id}>
              <div className="staff-photo">{member.photoUrl ? <Image src={member.photoUrl} alt={member.name} fill sizes="(max-width: 700px) 80vw, 25vw" /> : <span>{member.name.slice(0, 1)}</span>}</div>
              <h3>{member.name}</h3>
              <p>{member.position}</p>
            </article>
          ))}</div> : <p className="empty-note">Склад адміністрації буде додано після перевірки.</p>}
        </section>
      )}
    </main>
  );
}
