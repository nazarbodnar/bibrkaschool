import Link from "next/link";
import { Search } from "lucide-react";

type PublicPageLink = { title: string; slug: string };

export default function SiteHeader({
  schoolName,
  pages,
}: {
  schoolName: string;
  pages: PublicPageLink[];
}) {
  const pageBySlug = new Map(pages.map((page) => [page.slug, page]));
  const aboutPages = ["about", "administratsiya-litseyu", "istoriya-zakladu-osvity", "ulyana-kravchenko"]
    .map((slug) => pageBySlug.get(slug))
    .filter((page): page is PublicPageLink => Boolean(page));
  const extraPages = pages.filter(({ slug }) => ![
    "about",
    "uchnyam",
    "batkam",
    "administratsiya-litseyu",
    "istoriya-zakladu-osvity",
    "ulyana-kravchenko",
  ].includes(slug));
  const studentsPage = pageBySlug.get("uchnyam");
  const parentsPage = pageBySlug.get("batkam");
  const pageHref = (slug: string) => slug === "about" ? "/about" : `/pages/${slug}`;

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="site-brand" href="/" aria-label={`${schoolName} — головна`}>
          <span className="brand-emblem">Б</span>
          <span className="brand-copy"><strong>Бібрка</strong><small>освітній простір</small></span>
        </Link>
        <nav className="desktop-nav" aria-label="Головна навігація">
          {aboutPages.length > 0 && (
            <details className="nav-more">
              <summary>Про ліцей</summary>
              <div>{aboutPages.map((page) => <Link href={pageHref(page.slug)} key={page.slug}>{page.title}</Link>)}</div>
            </details>
          )}
          <Link href="/news">Новини</Link>
          <Link href="/events">Події</Link>
          <Link href="/documents">Публічна інформація</Link>
          {studentsPage && <Link href={pageHref(studentsPage.slug)}>{studentsPage.title}</Link>}
          {parentsPage && <Link href={pageHref(parentsPage.slug)}>{parentsPage.title}</Link>}
          <Link href="/gallery">Галерея</Link>
          {extraPages.length > 0 && (
            <details className="nav-more">
              <summary>Ще</summary>
              <div>{extraPages.map((page) => <Link href={pageHref(page.slug)} key={page.slug}>{page.title}</Link>)}</div>
            </details>
          )}
        </nav>
        <Link href="/search" className="search-link" aria-label="Пошук по сайту"><Search size={17} /></Link>
        <Link href="/contact" className="header-contact">Контакти <span>↗</span></Link>
        <details className="mobile-menu">
          <summary aria-label="Відкрити навігацію"><span /><span /></summary>
          <nav aria-label="Мобільна навігація">
            {aboutPages.map((page) => <Link href={pageHref(page.slug)} key={page.slug}>{page.title}</Link>)}
            <Link href="/news">Новини</Link>
            <Link href="/events">Події</Link>
            <Link href="/documents">Публічна інформація</Link>
            {studentsPage && <Link href={pageHref(studentsPage.slug)}>{studentsPage.title}</Link>}
            {parentsPage && <Link href={pageHref(parentsPage.slug)}>{parentsPage.title}</Link>}
            <Link href="/gallery">Галерея</Link>
            <Link href="/contact">Контакти</Link>
            <Link href="/search">Пошук</Link>
            {extraPages.map((page) => <Link href={pageHref(page.slug)} key={page.slug}>{page.title}</Link>)}
          </nav>
        </details>
      </div>
    </header>
  );
}
