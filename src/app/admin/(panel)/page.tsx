import Link from "next/link";
import { Activity, ArrowUpRight, BookOpen, CalendarDays, FileText, Plus } from "lucide-react";
import { db } from "@/lib/db";

export default async function AdminDashboard() {
  const [news, published, drafts, events, documents, logs] = await Promise.all([
    db.newsPost.count(),
    db.newsPost.count({ where: { status: "PUBLISHED" } }),
    db.newsPost.count({ where: { status: "DRAFT" } }),
    db.event.count(),
    db.document.count(),
    db.adminLog.findMany({ orderBy: { createdAt: "desc" }, take: 6 }),
  ]);

  const metrics = [
    { label: "Усього новин", value: news, icon: BookOpen, tone: "blue" },
    { label: "Опубліковано", value: published, icon: FileText, tone: "green" },
    { label: "Чернетки", value: drafts, icon: FileText, tone: "gold" },
    { label: "Події", value: events, icon: CalendarDays, tone: "violet" },
    { label: "Документи", value: documents, icon: FileText, tone: "blue" },
  ];

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <p className="eyebrow">ПАНЕЛЬ КЕРУВАННЯ</p>
          <h1>Доброго дня!</h1>
          <p>Керуйте інформацією сайту з одного місця.</p>
        </div>
        <Link className="button button-dark" href="/admin/news/new"><Plus size={17} />Створити новину</Link>
      </div>
      <section className="metric-grid" aria-label="Статистика сайту">
        {metrics.map(({ label, value, icon: Icon, tone }) => (
          <article className="metric-card" key={label}>
            <span className={`metric-icon ${tone}`}><Icon size={20} /></span>
            <span className="metric-label">{label}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </section>
      <div className="dashboard-columns">
        <section className="admin-card">
          <div className="card-heading">
            <div><h2>Швидкий старт</h2><p>Додайте актуальну інформацію на сайт</p></div>
          </div>
          <div className="quick-links">
            <QuickLink href="/admin/news/new" title="Нова новина" detail="Повідомте про важливі події" />
            <QuickLink href="/admin/events/new" title="Нова подія" detail="Додайте дату до календаря" />
            <QuickLink href="/admin/documents/new" title="Новий документ" detail="Опублікуйте офіційний файл" />
            <QuickLink href="/admin/pages/new" title="Нова сторінка" detail="Створіть інформаційний розділ" />
          </div>
        </section>
        <section className="admin-card">
          <div className="card-heading">
            <div><h2>Останні дії</h2><p>Журнал змін адміністрації</p></div>
            <Activity size={18} />
          </div>
          {logs.length ? (
            <ul className="activity-list">
              {logs.map((log) => (
                <li key={log.id}>
                  <span className="activity-dot" />
                  <div><strong>{log.username}</strong><p>{actionLabel(log.action)} · {entityLabel(log.entity)}</p></div>
                  <time>{log.createdAt.toLocaleDateString("uk-UA")}</time>
                </li>
              ))}
            </ul>
          ) : <p className="empty-note">Журнал поки порожній. Дії редакторів з’являться тут.</p>}
        </section>
      </div>
      <div className="dashboard-note">
        <span>✦</span>
        <p><strong>Порада.</strong> Перед публікацією перевіряйте точність дат, імен і документів — інформація на сайті має бути актуальною.</p>
        <ArrowUpRight size={17} />
      </div>
    </>
  );
}

function QuickLink({ href, title, detail }: { href: string; title: string; detail: string }) {
  return (
    <Link href={href} className="quick-link">
      <span><strong>{title}</strong><small>{detail}</small></span>
      <ArrowUpRight size={17} />
    </Link>
  );
}

function actionLabel(action: string) {
  return ({ CREATE: "Створено", UPDATE: "Оновлено", DELETE: "Видалено", LOGIN: "Вхід у систему" }[action] ?? action);
}

function entityLabel(entity: string) {
  return ({
    news: "новину", pages: "сторінку", events: "подію", documents: "документ",
    staff: "працівника", albums: "альбом", AdminUser: "обліковий запис",
  }[entity] ?? entity);
}
