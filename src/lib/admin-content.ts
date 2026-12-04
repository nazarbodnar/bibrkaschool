import { db } from "@/lib/db";

export const contentSections = {
  news: { label: "Новини", singular: "новину", publicPath: "/news" },
  pages: { label: "Сторінки", singular: "сторінку", publicPath: "/pages" },
  events: { label: "Події", singular: "подію", publicPath: "/events" },
  documents: { label: "Документи", singular: "документ", publicPath: "/documents" },
  staff: { label: "Працівники", singular: "працівника", publicPath: "/about" },
  albums: { label: "Фотогалерея", singular: "альбом", publicPath: "/gallery" },
} as const;

export type ContentSection = keyof typeof contentSections;
export type ContentRecord = {
  id: string;
  title: string;
  slug?: string;
  status?: string;
  sortOrder?: number;
  showInMenu?: boolean;
  blocksJson?: string;
  summary: string;
  updatedAt: Date;
  description?: string;
  body?: string;
  excerpt?: string;
  category?: string;
  tags?: string;
  coverUrl?: string;
  startsAt?: Date;
  scheduledAt?: Date | null;
  venue?: string;
  fileUrl?: string;
  position?: string;
  photoUrl?: string;
  photos?: { imageUrl: string; caption: string }[];
  photoIds?: string[];
};

export function isContentSection(value: string): value is ContentSection {
  return Object.prototype.hasOwnProperty.call(contentSections, value);
}

export async function listContent(
  section: ContentSection,
  query = "",
  status = "",
): Promise<ContentRecord[]> {
  const term = query.trim().slice(0, 100);
  if (section === "news") {
    return (await db.newsPost.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(term ? { OR: [{ title: { contains: term } }, { excerpt: { contains: term } }] } : {}),
      },
      orderBy: { updatedAt: "desc" },
      take: 250,
    })).map((item) => ({
      id: item.id, title: item.title, slug: item.slug, status: item.status,
      summary: item.category, updatedAt: item.updatedAt,
    }));
  }
  if (section === "pages") {
    return (await db.page.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(term ? { OR: [{ title: { contains: term } }, { description: { contains: term } }] } : {}),
      },
      orderBy: [{ sortOrder: "asc" }, { updatedAt: "desc" }],
      take: 250,
    })).map((item) => ({
      id: item.id, title: item.title, slug: item.slug, status: item.status,
      sortOrder: item.sortOrder, showInMenu: item.showInMenu,
      summary: item.description, updatedAt: item.updatedAt,
    }));
  }
  if (section === "events") {
    return (await db.event.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(term ? { OR: [{ title: { contains: term } }, { description: { contains: term } }] } : {}),
      },
      orderBy: { startsAt: "desc" },
      take: 250,
    })).map((item) => ({
      id: item.id, title: item.title, slug: item.slug, status: item.status,
      summary: item.venue, updatedAt: item.updatedAt,
    }));
  }
  if (section === "documents") {
    return (await db.document.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(term ? { OR: [{ title: { contains: term } }, { description: { contains: term } }] } : {}),
      },
      orderBy: { updatedAt: "desc" },
      take: 250,
    })).map((item) => ({
      id: item.id, title: item.title, status: item.status,
      summary: item.category, updatedAt: item.updatedAt,
    }));
  }
  if (section === "staff") {
    return (await db.staffMember.findMany({
      where: {
        ...(status ? { isVisible: status === "PUBLISHED" } : {}),
        ...(term ? { OR: [{ name: { contains: term } }, { position: { contains: term } }] } : {}),
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      take: 250,
    })).map((item) => ({
      id: item.id, title: item.name, summary: item.position, updatedAt: item.updatedAt,
      status: item.isVisible ? "PUBLISHED" : "DRAFT",
    }));
  }
  return (await db.galleryAlbum.findMany({
    where: {
      ...(status ? { isVisible: status === "PUBLISHED" } : {}),
      ...(term ? { OR: [{ title: { contains: term } }, { description: { contains: term } }] } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 250,
  })).map((item) => ({
    id: item.id, title: item.title, summary: item.description, updatedAt: item.updatedAt,
    status: item.isVisible ? "PUBLISHED" : "DRAFT",
  }));
}

export async function getContent(section: ContentSection, id: string): Promise<ContentRecord | null> {
  if (section === "news") {
    const item = await db.newsPost.findUnique({ where: { id } });
    return item ? { ...item, summary: item.category } : null;
  }
  if (section === "pages") {
    const item = await db.page.findUnique({ where: { id } });
    return item ? { ...item, summary: item.description } : null;
  }
  if (section === "events") {
    const item = await db.event.findUnique({ where: { id } });
    return item ? { ...item, summary: item.venue } : null;
  }
  if (section === "documents") {
    const item = await db.document.findUnique({ where: { id } });
    return item ? { ...item, slug: "", body: "", summary: item.category } : null;
  }
  if (section === "staff") {
    const item = await db.staffMember.findUnique({ where: { id } });
    return item ? {
      id: item.id, title: item.name, position: item.position, body: item.bio,
      photoUrl: item.photoUrl, summary: item.position, updatedAt: item.updatedAt,
      status: item.isVisible ? "PUBLISHED" : "DRAFT",
    } : null;
  }
  const album = await db.galleryAlbum.findUnique({
    where: { id },
    include: { photos: { orderBy: { sortOrder: "asc" } } },
  });
  return album ? {
    id: album.id, title: album.title, description: album.description,
    summary: album.description, updatedAt: album.updatedAt,
    status: album.isVisible ? "PUBLISHED" : "DRAFT",
    photos: album.photos.map(({ imageUrl, caption }) => ({ imageUrl, caption })),
    photoIds: album.photos.map(({ id }) => id),
  } : null;
}
