import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const event = await db.event.findFirst({ where: { slug, status: "PUBLISHED" } });
  return event ? { title: event.title, description: event.description } : { title: "Подію не знайдено" };
}

export default async function EventDetail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const event = await db.event.findFirst({ where: { slug, status: "PUBLISHED" } });
  if (!event) notFound();

  return (
    <main className="article-page">
      <article className="article-wrap">
        <Link className="back-link" href="/events">← Усі події</Link>
        <p className="eyebrow">{event.startsAt.toLocaleString("uk-UA")} {event.venue && `· ${event.venue}`}</p>
        <h1>{event.title}</h1>
        {event.description && <p className="article-lead">{event.description}</p>}
        <div className="article-body">{event.body || event.description}</div>
      </article>
    </main>
  );
}
