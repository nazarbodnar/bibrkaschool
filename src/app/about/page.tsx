import Image from "next/image";
import { notFound } from "next/navigation";
import PageBlocks from "@/components/PageBlocks";
import { db } from "@/lib/db";
import { pageBlocksSchema } from "@/lib/page-blocks";

export const metadata = { title: "Про ліцей", description: "Історія, цінності та команда Бібрського ліцею." };

export default async function AboutPage() {
  const [page, staff] = await Promise.all([
    db.page.findFirst({ where: { slug: "about", status: "PUBLISHED" } }),
    db.staffMember.findMany({ where: { isVisible: true }, orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }),
  ]);
  if (!page && !staff.length) notFound();
  const parsedBlocks = page ? pageBlocksSchema.parse(JSON.parse(page.blocksJson || "[]")) : [];
  const visibleBlocks = parsedBlocks.filter((block) => block.enabled);

  return (
    <main className="inner-page">
      <section className="inner-hero"><p className="eyebrow">БІБРСЬКИЙ ОПОРНИЙ ЛІЦЕЙ</p><h1>{page?.title || "Про ліцей"}</h1><p>{page?.description || "Історія, цінності та люди, які творять освітнє середовище."}</p></section>
      {page && <>
        {page.coverUrl && <div className="page-cover"><Image src={page.coverUrl} alt="" fill sizes="100vw" /></div>}
        {visibleBlocks.length ? (
          <PageBlocks blocks={visibleBlocks} />
        ) : page.body ? (
          <section className="section-wrap about-body"><div className="section-kicker">ІСТОРІЯ ТА СЬОГОДЕННЯ</div><div className="article-body">{page.body}</div></section>
        ) : null}
      </>}
      <section className="section-wrap staff-section">
        <div className="section-heading"><div><div className="section-kicker">КОМАНДА</div><h2>Працівники <em>ліцею</em></h2></div></div>
        {staff.length ? <div className="staff-grid">{staff.map((member) => (
          <article className="staff-card" key={member.id}>
            <div className="staff-photo">{member.photoUrl ? <Image src={member.photoUrl} alt={member.name} fill sizes="(max-width: 700px) 80vw, 25vw" /> : <span>{member.name.slice(0, 1)}</span>}</div>
            <h3>{member.name}</h3><p>{member.position}</p>{member.bio && <small>{member.bio}</small>}
          </article>
        ))}</div> : <p className="empty-note">Інформацію про працівників буде додано після підтвердження актуальних даних.</p>}
      </section>
    </main>
  );
}
