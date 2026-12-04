import Image from "next/image";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, CalendarDays, FileText, MoveUpRight } from "lucide-react";
import { db } from "@/lib/db";

export default async function Home() {
  const now = new Date();
  const [settings, posts, events, documents, aboutPage, gallery] = await Promise.all([
    db.siteSetting.findMany(),
    db.newsPost.findMany({
      where: {
        OR: [
          { status: "PUBLISHED", publishedAt: { lte: now } },
          { status: "SCHEDULED", scheduledAt: { lte: now } },
        ],
      },
      orderBy: { publishedAt: "desc" },
      take: 3,
    }),
    db.event.findMany({
      where: { status: "PUBLISHED", startsAt: { gte: now } },
      orderBy: { startsAt: "asc" },
      take: 2,
    }),
    db.document.findMany({ where: { status: "PUBLISHED" }, orderBy: { updatedAt: "desc" }, take: 3 }),
    db.page.findUnique({ where: { slug: "about" } }),
    db.galleryPhoto.findMany({
      where: { album: { isVisible: true } },
      include: { album: true },
      orderBy: { sortOrder: "asc" },
      take: 4,
    }),
  ]);
  const values = Object.fromEntries(settings.map(({ key, value }) => [key, value]));
  const schoolName = values.schoolName || "Бібрський опорний ліцей імені Уляни Кравченко";

  return (
    <main>
      <section className="hero-section">
        <div className="hero-copy">
          <div className="eyebrow"><span className="eyebrow-line" />БІБРКА · ЛЬВІВСЬКА ОБЛАСТЬ</div>
          <h1>Місце, де<br />зростає <em>майбутнє.</em></h1>
          <p className="hero-description">{values.siteTagline || "Простір знань, відкриттів і спільних цінностей."} {schoolName}.</p>
          <div className="hero-actions">
            <Link href="/about" className="button button-dark">Познайомитися з ліцеєм <ArrowRight size={17} /></Link>
            <Link href="/news" className="text-link">Останні новини <ArrowDownRight size={17} /></Link>
          </div>
          <div className="hero-bottom-note"><span className="gold-dot" />ОФІЦІЙНИЙ САЙТ ЗАКЛАДУ ОСВІТИ</div>
        </div>
        <div className="hero-visual">
          <div className="hero-image-frame">
            <Image
              src="/images/school-community.jpg"
              alt="Спільнота Бібрського ліцею"
              fill
              priority
              sizes="(max-width: 760px) 100vw, 52vw"
              className="hero-image"
            />
            <div className="image-caption"><span>ЗІ ШКІЛЬНОГО ЖИТТЯ</span><span>БІБРКА · ЛЬВІВЩИНА</span></div>
          </div>
          <span className="hero-index">49°38′ N&nbsp; 24°17′ E</span>
          <span className="hero-vertical-label">ЗНАННЯ · ГІДНІСТЬ · РОЗВИТОК</span>
        </div>
        <a className="scroll-cue" href="#about"><span />ГОРТАЙТЕ, ЩОБ ДІЗНАТИСЯ</a>
      </section>

      <section className="intro-section section-wrap" id="about">
        <div className="section-kicker">01 / ПРО НАС</div>
        <div className="intro-main">
          <div>
            <p className="eyebrow">ОСВІТА З ЦІННОСТЯМИ</p>
            <h2>Допомагаємо кожному<br />знайти <em>свій шлях.</em></h2>
          </div>
          <div className="intro-description">
            <p>{aboutPage?.description || "Освітній простір, у якому знання поєднуються з повагою, допитливістю та підтримкою."}</p>
            {aboutPage ? (
              <Link className="underlined-link" href="/about">Більше про ліцей <ArrowRight size={16} /></Link>
            ) : (
              <span className="content-note">Розділ наповнюється адміністрацією ліцею.</span>
            )}
          </div>
        </div>
        <div className="values-grid">
          <article><span>01</span><h3>Знання</h3><p>Основа для самостійного мислення та нових можливостей.</p></article>
          <article><span>02</span><h3>Гідність</h3><p>Повага до кожної людини, її досвіду та голосу.</p></article>
          <article><span>03</span><h3>Спільнота</h3><p>Навчання стає сильнішим, коли ми підтримуємо одне одного.</p></article>
          <article><span>04</span><h3>Відкритість</h3><p>Зрозуміла інформація для учнів, батьків і громади.</p></article>
        </div>
      </section>

      <section className="news-section section-wrap">
        <div className="section-heading">
          <div><div className="section-kicker">02 / ЖИТТЯ ЛІЦЕЮ</div><h2>Новини та <em>історії</em></h2></div>
          <Link className="underlined-link" href="/news">Усі новини <ArrowRight size={16} /></Link>
        </div>
        {posts.length ? (
          <div className="news-grid">
            {posts.map((post, index) => (
              <Link className="news-card" href={`/news/${post.slug}`} key={post.id}>
                <div className={`news-card-image image-tone-${index}`}>
                  {post.coverUrl ? <Image src={post.coverUrl} alt="" fill sizes="(max-width: 760px) 100vw, 33vw" /> : <span className="news-card-mark">Б</span>}
                  <span className="news-category">{post.category}</span>
                </div>
                <div className="news-card-meta"><time>{post.publishedAt?.toLocaleDateString("uk-UA") || ""}</time><span>ЧИТАТИ ↗</span></div>
                <h3>{post.title}</h3>
                <p>{post.excerpt}</p>
              </Link>
            ))}
          </div>
        ) : (
          <div className="empty-public"><span>✦</span><div><h3>Нові історії з’являться тут</h3><p>У цьому розділі публікуватимуться новини ліцею та його спільноти.</p></div></div>
        )}
      </section>

      <section className="events-section">
        <div className="section-wrap">
          <div className="section-heading">
            <div><div className="section-kicker">03 / КАЛЕНДАР</div><h2>Найближчі <em>події</em></h2></div>
            <Link className="underlined-link" href="/events">Усі події <ArrowRight size={16} /></Link>
          </div>
          {events.length ? (
            <div className="event-list">
              {events.map((event) => (
                <Link className="event-row" href={`/events/${event.slug}`} key={event.id}>
                  <div className="event-date"><span>{event.startsAt.toLocaleDateString("uk-UA", { day: "2-digit" })}</span><small>{event.startsAt.toLocaleDateString("uk-UA", { month: "short" })}</small></div>
                  <div><h3>{event.title}</h3><p>{event.description || event.venue}</p></div>
                  <span className="event-time"><CalendarDays size={16} />{event.startsAt.toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" })}</span>
                  <ArrowRight className="event-arrow" size={18} />
                </Link>
              ))}
            </div>
          ) : <p className="empty-note">Найближчі події поки не опубліковані.</p>}
        </div>
      </section>

      <section className="info-section section-wrap">
        <div className="info-copy">
          <div className="section-kicker">04 / ВІДКРИТА ІНФОРМАЦІЯ</div>
          <h2>Усе важливе —<br />у <em>відкритому доступі.</em></h2>
          <p>Освітні документи, звіти та матеріали закладу зібрані в одному розділі й доступні для перегляду.</p>
          <Link className="button button-outline" href="/documents">Перейти до документів <MoveUpRight size={16} /></Link>
        </div>
        <div className="document-preview">
          <div className="document-preview-top"><FileText size={22} /><span>ПУБЛІЧНА ІНФОРМАЦІЯ</span></div>
          {documents.length ? documents.map((document) => (
            <a className="document-row" href={document.fileUrl} key={document.id} target="_blank" rel="noreferrer">
              <span><strong>{document.title}</strong><small>{document.category}</small></span><MoveUpRight size={16} />
            </a>
          )) : (
            <div className="document-empty">
              <strong>Розділ документів</strong>
              <p>Тут будуть розміщені офіційні документи, звіти та матеріали закладу.</p>
            </div>
          )}
          <Link href="/documents" className="document-more">ПЕРЕГЛЯНУТИ ВСЕ <ArrowRight size={15} /></Link>
        </div>
      </section>

      <section className="gallery-section section-wrap">
        <div className="section-heading">
          <div><div className="section-kicker">05 / ФОТОГАЛЕРЕЯ</div><h2>Моменти, що <em>залишаються</em></h2></div>
          <Link className="underlined-link" href="/gallery">Уся галерея <ArrowRight size={16} /></Link>
        </div>
        {gallery.length ? (
          <div className="gallery-strip">
            {gallery.map((photo) => (
              <figure key={photo.id}><Image src={photo.imageUrl} alt={photo.caption || photo.album.title} fill sizes="(max-width: 760px) 75vw, 25vw" /><figcaption>{photo.caption || photo.album.title}</figcaption></figure>
            ))}
          </div>
        ) : (
          <div className="gallery-empty"><span>01 — 04</span><p>Фотогалерея наповнюватиметься світлинами з життя ліцею.</p><Link className="underlined-link" href="/gallery">Переглянути галерею <ArrowRight size={16} /></Link></div>
        )}
      </section>

      <section className="contact-banner">
        <div><p className="eyebrow">Є ЗАПИТАННЯ?</p><h2>Будьмо <em>на зв’язку.</em></h2><p>Напишіть нам або перегляньте контакти закладу.</p></div>
        <Link className="button button-light" href="/contact">Контактна інформація <ArrowRight size={17} /></Link>
      </section>
    </main>
  );
}
