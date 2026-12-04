import "dotenv/config";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { z } from "zod";
import { slugify } from "../src/lib/slug.ts";

const legacyNewsSchema = z.array(z.object({
  id: z.union([z.string(), z.number()]).transform(String).pipe(z.string().regex(/^\d+$/)),
  title: z.string().trim().min(1).max(180),
  body: z.string().trim().min(1).max(30000),
  excerpt: z.string().max(500).optional().default(""),
  category: z.string().max(100).optional().default("Архівні новини"),
  date: z.string().datetime({ offset: true }),
  coverUrl: z.string().max(500).optional().default(""),
}));

const filename = process.argv[2];
if (!filename) {
  console.error("Вкажіть шлях до JSON-файлу експорту: npm run import:news -- path\\to\\news.json");
  process.exitCode = 1;
} else {
  const resolvedPath = path.resolve(filename);
  const input = JSON.parse(await readFile(resolvedPath, "utf8"));
  const entries = legacyNewsSchema.parse(input);
  const legacyIds = new Set(entries.map((entry) => entry.id));
  if (legacyIds.size !== entries.length) throw new Error("Експорт містить повторні ID новин.");
  for (const entry of entries) {
    if (entry.coverUrl && !/^\/(uploads|images)\/[a-zA-Z0-9._/-]+$/.test(entry.coverUrl)) {
      throw new Error(`Для новини ${entry.id} обкладинка має бути локальним шляхом /uploads або /images.`);
    }
  }

  const db = new PrismaClient();
  try {
    for (const entry of entries) {
      const base = slugify(entry.title) || "novyna";
      await db.newsPost.upsert({
        where: { legacyId: entry.id },
        create: {
          legacyId: entry.id,
          title: entry.title,
          slug: `${base}-${entry.id}`,
          excerpt: entry.excerpt,
          body: entry.body,
          category: entry.category,
          coverUrl: entry.coverUrl,
          status: "PUBLISHED",
          publishedAt: new Date(entry.date),
        },
        update: {
          title: entry.title,
          excerpt: entry.excerpt,
          body: entry.body,
          category: entry.category,
          coverUrl: entry.coverUrl,
          status: "PUBLISHED",
          publishedAt: new Date(entry.date),
        },
      });
    }
    console.log(`Імпортовано або оновлено новин: ${entries.length}`);
  } finally {
    await db.$disconnect();
  }
}
