import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus } from "lucide-react";
import { contentSections, isContentSection, listContent } from "@/lib/admin-content";
import DeleteButton from "./DeleteButton";

export default async function ContentListPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ saved?: string; deleted?: string }>;
}) {
  const { section: rawSection } = await params;
  if (!isContentSection(rawSection)) notFound();
  const section = rawSection;
  const notice = await searchParams;
  const query = "q" in notice && typeof notice.q === "string" ? notice.q : "";
  const status = "status" in notice && typeof notice.status === "string" ? notice.status : "";
  const items = await listContent(section, query, status);

  return (
    <>
      <div className="admin-page-heading">
        <div>
          <p className="eyebrow">КЕРУВАННЯ КОНТЕНТОМ</p>
          <h1>{contentSections[section].label}</h1>
          <p>Матеріали зберігаються у базі та відображаються на публічному сайті після публікації.</p>
        </div>
        <Link className="button button-dark" href={`/admin/${section}/new`}><Plus size={17} />Додати {contentSections[section].singular}</Link>
      </div>
      {notice.saved && <p className="notice-success" role="status">Зміни збережено.</p>}
      {notice.deleted && <p className="notice-success" role="status">Матеріал видалено.</p>}
      <form className="admin-filter-form" method="get">
        <input name="q" defaultValue={query} placeholder="Пошук за назвою" aria-label="Пошук за назвою" />
        <select name="status" defaultValue={status} aria-label="Фільтрувати за статусом">
          <option value="">Усі статуси</option><option value="PUBLISHED">Опубліковано</option><option value="DRAFT">Чернетки</option>
          {section === "news" && <option value="SCHEDULED">Заплановано</option>}
        </select>
        <button className="button button-outline" type="submit">Фільтрувати</button>
      </form>
      <section className="admin-card table-card">
        {items.length ? (
          <div className="table-scroll">
            <table className="content-table">
              <thead><tr><th>Назва</th><th>Категорія / опис</th><th>Статус</th><th>Оновлено</th><th aria-label="Дії" /></tr></thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <Link className="table-title" href={`/admin/${section}/${item.id}`}>{item.title}</Link>
                      {item.slug && <small>/{section === "news" ? "news" : "pages"}/{item.slug}</small>}
                      {section === "pages" && <small>{item.showInMenu ? "Показується в меню" : "Прихована з меню"}</small>}
                    </td>
                    <td>{item.summary || "—"}</td>
                    <td><span className={`status-pill ${item.status === "PUBLISHED" ? "is-published" : item.status === "SCHEDULED" ? "is-scheduled" : "is-draft"}`}>{item.status === "PUBLISHED" ? "Опубліковано" : item.status === "SCHEDULED" ? "Заплановано" : "Чернетка"}</span></td>
                    <td>{item.updatedAt.toLocaleDateString("uk-UA")}</td>
                    <td><div className="row-actions"><Link href={`/admin/${section}/${item.id}`} className="icon-button" aria-label="Редагувати">↗</Link><DeleteButton section={section} id={item.id} /></div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <span className="empty-icon">✦</span>
            <h2>Тут поки немає матеріалів</h2>
            <p>Створіть перший запис — він з’явиться в цьому списку.</p>
            <Link href={`/admin/${section}/new`} className="button button-outline">Додати матеріал</Link>
          </div>
        )}
      </section>
    </>
  );
}
