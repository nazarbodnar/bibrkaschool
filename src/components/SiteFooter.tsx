import Link from "next/link";

export default function SiteFooter({
  schoolName,
  email,
  address,
  facebookUrl,
  pages,
}: {
  schoolName: string;
  email: string;
  address: string;
  facebookUrl: string;
  pages: { title: string; slug: string }[];
}) {
  return (
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand">
          <Link className="site-brand" href="/">
            <span className="brand-emblem">Б</span>
            <span className="brand-copy"><strong>Бібрка</strong><small>освітній простір</small></span>
          </Link>
          <p>{schoolName}</p>
        </div>
        <div className="footer-column"><strong>Навігація</strong><Link href="/about">Про ліцей</Link><Link href="/news">Новини</Link><Link href="/events">Події</Link></div>
        <div className="footer-column"><strong>Інформація</strong><Link href="/documents">Публічна інформація</Link><Link href="/gallery">Галерея</Link>{pages.slice(0, 3).map((page) => <Link href={`/pages/${page.slug}`} key={page.slug}>{page.title}</Link>)}<Link href="/contact">Контакти</Link></div>
        <div className="footer-column"><strong>Зв’язок</strong>{email && <a href={`mailto:${email}`}>{email}</a>}{address && <span>{address}</span>}{facebookUrl && <a href={facebookUrl} target="_blank" rel="noreferrer">Facebook ↗</a>}</div>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} {schoolName}</span><Link href="/admin/login">Вхід для адміністрації</Link></div>
    </footer>
  );
}
