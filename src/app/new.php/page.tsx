import { notFound, permanentRedirect } from "next/navigation";
import { db } from "@/lib/db";

export default async function LegacyNewsRedirect({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const id = (await searchParams).id;
  if (!id || !/^\d+$/.test(id)) permanentRedirect("/news");

  const post = await db.newsPost.findUnique({ where: { legacyId: id } });
  if (!post) notFound();
  permanentRedirect(`/news/${post.slug}`);
}
