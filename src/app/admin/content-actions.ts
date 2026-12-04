"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin, requireSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { slugify } from "@/lib/slug";
import { isSafePageLink, pageBlocksSchema } from "@/lib/page-blocks";

const sections = ["news", "pages", "events", "documents", "staff", "albums"] as const;
type Section = (typeof sections)[number];
const mediaUrl = z.string().max(500).refine(
  (value) => !value || (/^\/(uploads|images)\/[a-zA-Z0-9._/-]+$/.test(value) && !value.includes("..")),
  "Оберіть завантажений файл із медіатеки.",
);

const text = (formData: FormData, key: string) => {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
};

function getSection(value: string): Section {
  if (sections.includes(value as Section)) return value as Section;
  throw new Error("Unsupported content section.");
}

export async function saveContent(formData: FormData) {
  const session = await requireSession();
  const section = getSection(text(formData, "section"));
  const id = text(formData, "id");
  const title = text(formData, "title");
  const slug = slugify(text(formData, "slug") || title);
  const status = text(formData, "status") || "DRAFT";
  const description = text(formData, "description");
  const body = text(formData, "body");
  const coverUrl = text(formData, "coverUrl");
  let savedId = id;

  if (!title || title.length > 180) throw new Error("Назва обов'язкова (до 180 символів).");
  if (!slug) throw new Error("Не вдалося створити адресу сторінки зі заголовка.");

  if (section === "news") {
    const data = z.object({
      title: z.string().min(1).max(180),
      slug: z.string().min(1).max(90),
      excerpt: z.string().max(500),
      body: z.string().min(1).max(30000),
      category: z.string().max(100),
      tags: z.string().max(500),
      coverUrl: mediaUrl,
      status: z.enum(["DRAFT", "PUBLISHED", "SCHEDULED"]),
      scheduledAt: z.date().nullable(),
    }).parse({
      title, slug, excerpt: text(formData, "excerpt"), body,
      category: text(formData, "category") || "Новини",
      tags: text(formData, "tags"), coverUrl, status,
      scheduledAt: text(formData, "scheduledAt") ? new Date(text(formData, "scheduledAt")) : null,
    });
    const publishedAt = data.status === "PUBLISHED" ? (id ? undefined : new Date()) : null;
    if (id) {
      await db.newsPost.update({
        where: { id },
        data: {
          ...data,
          scheduledAt: data.status === "SCHEDULED" ? data.scheduledAt : null,
          publishedAt,
        },
      });
    } else {
      const post = await db.newsPost.create({
        data: {
          ...data,
          scheduledAt: data.status === "SCHEDULED" ? data.scheduledAt : null,
          publishedAt,
        },
      });
      savedId = post.id;
    }
  } else if (section === "pages") {
    const rawBlocks = text(formData, "blocksJson") || "[]";
    if (rawBlocks.length > 60000) throw new Error("Обсяг блоків сторінки перевищує дозволений ліміт.");
    let parsedBlocks: unknown;
    try {
      parsedBlocks = JSON.parse(rawBlocks);
    } catch {
      throw new Error("Не вдалося прочитати блоки сторінки. Перевірте форму й спробуйте ще раз.");
    }
    const blocks = pageBlocksSchema.parse(parsedBlocks);
    const enabledBlocks = blocks.filter((block) => block.enabled);
    for (const block of enabledBlocks) {
      if (block.type === "heading" && !block.text.trim()) {
        throw new Error("Заповніть увімкнений заголовок або вимкніть цей блок.");
      }
      if (block.type === "article" && !block.text.trim()) {
        throw new Error("Заповніть текст статті або вимкніть цей блок.");
      }
      if (block.type === "image" || block.type === "split") {
        if (!block.imageUrl) throw new Error("Завантажте фото для кожного увімкненого блоку зображення.");
        if (!block.alt.trim()) throw new Error("Додайте опис до фото для доступності.");
        mediaUrl.parse(block.imageUrl);
      }
      if (block.type === "split" && !block.text.trim()) {
        throw new Error("Заповніть текст поруч із фото або вимкніть цей блок.");
      }
      if (block.type === "quote" && !block.text.trim()) {
        throw new Error("Заповніть цитату або вимкніть цей блок.");
      }
      if (block.type === "link" && (!block.label.trim() || !isSafePageLink(block.url))) {
        throw new Error("Для кнопки вкажіть назву й безпечне внутрішнє або HTTPS-посилання.");
      }
    }
    if (!body.trim() && enabledBlocks.length === 0) {
      throw new Error("Додайте основний текст або хоча б один увімкнений блок.");
    }
    const data = z.object({
      title: z.string().min(1).max(180),
      slug: z.string().min(1).max(90),
      description: z.string().max(1000),
      body: z.string().max(30000),
      blocksJson: z.string().max(60000),
      coverUrl: mediaUrl,
      status: z.enum(["DRAFT", "PUBLISHED"]),
      sortOrder: z.coerce.number().int().min(0).max(10000),
      showInMenu: z.boolean(),
    }).parse({
      title, slug, description, body, blocksJson: JSON.stringify(blocks), coverUrl, status,
      sortOrder: text(formData, "sortOrder") || "0",
      showInMenu: formData.get("showInMenu") === "on",
    });
    if (id) await db.page.update({ where: { id }, data });
    else {
      const page = await db.page.create({ data });
      savedId = page.id;
    }
  } else if (section === "events") {
    const startsAt = new Date(text(formData, "startsAt"));
    const data = z.object({
      title: z.string().min(1).max(180),
      slug: z.string().min(1).max(90),
      description: z.string().max(500),
      body: z.string().max(30000),
      venue: z.string().max(200),
      coverUrl: mediaUrl,
      status: z.enum(["DRAFT", "PUBLISHED"]),
      startsAt: z.date(),
    }).parse({
      title, slug, description, body,
      venue: text(formData, "venue"), coverUrl, status, startsAt,
    });
    if (id) await db.event.update({ where: { id }, data });
    else {
      const event = await db.event.create({ data });
      savedId = event.id;
    }
  } else if (section === "documents") {
    const data = z.object({
      title: z.string().min(1).max(180),
      description: z.string().max(1000),
      category: z.string().min(1).max(100),
      fileUrl: mediaUrl.refine((value) => value.startsWith("/uploads/"), "Завантажте документ у медіатеку."),
      status: z.enum(["DRAFT", "PUBLISHED"]),
    }).parse({
      title, description,
      category: text(formData, "category") || "Загальні документи",
      fileUrl: text(formData, "fileUrl"), status,
    });
    if (id) await db.document.update({ where: { id }, data });
    else {
      const document = await db.document.create({ data });
      savedId = document.id;
    }
  } else if (section === "staff") {
    if (session.role === "EDITOR") throw new Error("Недостатньо прав для керування працівниками.");
    const data = z.object({
      name: z.string().min(1).max(150),
      position: z.string().min(1).max(150),
      bio: z.string().max(3000),
      photoUrl: mediaUrl,
      isVisible: z.boolean(),
    }).parse({
      name: text(formData, "title"), position: text(formData, "position"),
      bio: body, photoUrl: coverUrl, isVisible: status === "PUBLISHED",
    });
    if (id) await db.staffMember.update({ where: { id }, data });
    else {
      const staff = await db.staffMember.create({ data });
      savedId = staff.id;
    }
  } else {
    if (session.role === "EDITOR") throw new Error("Недостатньо прав для керування галереєю.");
    const data = z.object({
      title: z.string().min(1).max(180),
      description: z.string().max(1000),
      isVisible: z.boolean(),
    }).parse({ title, description, isVisible: status === "PUBLISHED" });
    const photoUrl = mediaUrl.parse(text(formData, "photoUrl"));
    const caption = text(formData, "caption");
    let albumId = id;
    if (id) await db.galleryAlbum.update({ where: { id }, data });
    else {
      const album = await db.galleryAlbum.create({ data });
      albumId = album.id;
      savedId = album.id;
    }
    if (photoUrl) {
      await db.galleryPhoto.create({
        data: { albumId, imageUrl: photoUrl, caption },
      });
    }
  }

  await db.adminLog.create({
    data: {
      userId: session.userId,
      username: session.username,
      action: id ? "UPDATE" : "CREATE",
      entity: section,
      entityId: savedId || slug,
    },
  });

  revalidatePath("/");
  revalidatePath("/news");
  revalidatePath("/events");
  revalidatePath("/documents");
  revalidatePath("/pages/[slug]", "page");
  redirect(`/admin/${section}?saved=1`);
}

export async function deleteContent(formData: FormData) {
  const session = await requireSession();
  const section = getSection(text(formData, "section"));
  const id = text(formData, "id");
  if (!id) throw new Error("Missing record identifier.");
  if (session.role === "EDITOR" && ["staff", "albums"].includes(section)) {
    throw new Error("Недостатньо прав для видалення цього типу матеріалу.");
  }

  if (section === "news") await db.newsPost.delete({ where: { id } });
  else if (section === "pages") await db.page.delete({ where: { id } });
  else if (section === "events") await db.event.delete({ where: { id } });
  else if (section === "documents") await db.document.delete({ where: { id } });
  else if (section === "staff") await db.staffMember.delete({ where: { id } });
  else await db.galleryAlbum.delete({ where: { id } });

  await db.adminLog.create({
    data: {
      userId: session.userId,
      username: session.username,
      action: "DELETE",
      entity: section,
      entityId: id,
    },
  });

  revalidatePath("/");
  revalidatePath("/news");
  revalidatePath("/events");
  revalidatePath("/documents");
  redirect(`/admin/${section}?deleted=1`);
}

export async function deleteGalleryPhoto(formData: FormData) {
  const session = await requireAdmin();
  const id = z.string().cuid().parse(formData.get("id"));
  const photo = await db.galleryPhoto.findUnique({ where: { id }, select: { albumId: true } });
  if (!photo) throw new Error("Фото не знайдено.");
  await db.galleryPhoto.delete({ where: { id } });
  await db.adminLog.create({
    data: {
      userId: session.userId,
      username: session.username,
      action: "DELETE",
      entity: "gallery-photo",
      entityId: id,
    },
  });
  revalidatePath("/gallery");
  redirect(`/admin/albums/${photo.albumId}?deleted=1`);
}
