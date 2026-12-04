import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await db.newsPost.findFirst({
    where: { slug, OR: [
      { status: "PUBLISHED", publishedAt: { lte: new Date() } },
      { status: "SCHEDULED", scheduledAt: { lte: new Date() } },
    ] },
    select: { title: true, excerpt: true, coverUrl: true },
  });
  if (!post) return { title: "Новину не знайдено" };
  return {
    title: post.title,
    description: post.excerpt || post.title,
    openGraph: { title: post.title, description: post.excerpt, images: post.coverUrl ? [post.coverUrl] : [] },
  };
}

export default async function NewsArticle({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = await db.newsPost.findFirst({
    where: { slug, OR: [
      { status: "PUBLISHED", publishedAt: { lte: new Date() } },
      { status: "SCHEDULED", scheduledAt: { lte: new Date() } },
    ] },
  });
  if (!post) notFound();

  const shareUrl = `${process.env.NEXT_PUBLIC_SITE_URL || ""}/news/${post.slug}`;
  return (
    <main className="article-page">
      <article className="article-wrap">
        <Link className="back-link" href="/news">← Усі новини</Link>
        <p className="eyebrow">{post.category} · {post.publishedAt?.toLocaleDateString("uk-UA")}</p>
        <h1>{post.title}</h1>
        {post.excerpt && <p className="article-lead">{post.excerpt}</p>}
        {post.coverUrl && <div className="article-cover"><Image src={post.coverUrl} alt="" fill priority sizes="(max-width: 760px) 100vw, 900px" /></div>}
        <div className="article-body">{post.body}</div>
        <div className="article-share"><span>ПОДІЛИТИСЯ</span><a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`} target="_blank" rel="noreferrer">Facebook ↗</a></div>
      </article>
    </main>
  );
}
