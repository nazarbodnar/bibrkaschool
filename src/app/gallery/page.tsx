import Image from "next/image";
import { db } from "@/lib/db";

export const metadata = { title: "Фотогалерея", description: "Світлини з життя шкільної спільноти." };

export default async function GalleryPage() {
  const albums = await db.galleryAlbum.findMany({
    where: { isVisible: true },
    include: { photos: { orderBy: { sortOrder: "asc" } } },
    orderBy: { createdAt: "desc" },
  });

  return (
    <main className="inner-page">
      <section className="inner-hero"><p className="eyebrow">СПІЛЬНІ МОМЕНТИ</p><h1>Фотогалерея</h1><p>Фотографії шкільних подій, проєктів і щоденного життя.</p></section>
      <section className="section-wrap inner-content">
        {albums.length ? albums.map((album) => (
          <section className="album-section" key={album.id}>
            <div className="album-heading"><div><h2>{album.title}</h2><p>{album.description}</p></div><span>{album.photos.length.toString().padStart(2, "0")} ФОТО</span></div>
            <div className="gallery-grid">{album.photos.map((photo) => (
              <figure key={photo.id}><Image src={photo.imageUrl} alt={photo.caption || album.title} fill sizes="(max-width: 700px) 100vw, 33vw" /><figcaption>{photo.caption}</figcaption></figure>
            ))}</div>
          </section>
        )) : <div className="empty-state public-empty"><h2>Альбоми з’являться тут</h2><p>Галерея наповнюється фотографіями, доданими адміністрацією ліцею.</p></div>}
      </section>
    </main>
  );
}
