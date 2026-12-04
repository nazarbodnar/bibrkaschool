import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { createAdminUser, updateAdminUser } from "../../users-actions";
import DeleteUserButton from "./DeleteUserButton";

const roleTitles = {
  SUPER_ADMIN: "Суперадміністратор",
  ADMIN: "Адміністратор",
  EDITOR: "Редактор",
};

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; updated?: string; deleted?: string }>;
}) {
  const session = await getSession();
  if (session?.role !== "SUPER_ADMIN") notFound();
  const [users, notice] = await Promise.all([
    db.adminUser.findMany({ orderBy: { createdAt: "asc" } }),
    searchParams,
  ]);

  return (
    <>
      <div className="admin-page-heading"><div><p className="eyebrow">ДОСТУП І БЕЗПЕКА</p><h1>Облікові записи</h1><p>Публічна реєстрація вимкнена. Доступ надає суперадміністратор.</p></div></div>
      {(notice.created || notice.updated || notice.deleted) && <p className="notice-success" role="status">Зміни збережено.</p>}
      <section className="admin-card editor-card user-create-card">
        <h2>Додати адміністратора</h2>
        <form action={createAdminUser} className="user-create-form">
          <label className="form-field">Логін<input name="username" required minLength={3} maxLength={80} pattern="[a-zA-Z0-9._-]+" autoComplete="off" /></label>
          <label className="form-field">Тимчасовий пароль<input name="password" type="password" required minLength={12} maxLength={200} autoComplete="new-password" /></label>
          <label className="form-field">Роль<select name="role" defaultValue="EDITOR"><option value="EDITOR">Редактор</option><option value="ADMIN">Адміністратор</option><option value="SUPER_ADMIN">Суперадміністратор</option></select></label>
          <button className="button button-dark" type="submit">Створити обліковий запис</button>
        </form>
      </section>
      <section className="admin-card user-list-card">
        <h2>Користувачі з доступом</h2>
        {users.map((user) => (
          <div className="user-row" key={user.id}>
            <div className="user-row-identity"><span className="user-avatar">{user.username.slice(0, 1).toLocaleUpperCase("uk")}</span><span><strong>{user.username}</strong><small>Створено {user.createdAt.toLocaleDateString("uk-UA")}{user.id === session.userId ? " · це ви" : ""}</small></span></div>
            <form action={updateAdminUser} className="user-update-form">
              <input type="hidden" name="id" value={user.id} />
              <select name="role" aria-label={`Роль ${user.username}`} defaultValue={user.role}>
                <option value="EDITOR">Редактор</option><option value="ADMIN">Адміністратор</option><option value="SUPER_ADMIN">Суперадміністратор</option>
              </select>
              <input name="password" type="password" placeholder="Новий пароль (за потреби)" minLength={12} maxLength={200} autoComplete="new-password" aria-label={`Змінити пароль для ${user.username}`} />
              <button className="button button-outline" type="submit">Зберегти</button>
            </form>
            <span className="role-label">{roleTitles[user.role as keyof typeof roleTitles]}</span>
            {user.id !== session.userId && <DeleteUserButton id={user.id} />}
          </div>
        ))}
      </section>
    </>
  );
}
