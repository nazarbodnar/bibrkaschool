import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Activity, BookOpen, CalendarDays, FileText, Images, LayoutDashboard,
  LogOut, Settings2, Users,
} from "lucide-react";
import { getSession } from "@/lib/auth";
import { logoutAction } from "../auth-actions";

const navigation = [
  { href: "/admin", label: "Огляд", icon: LayoutDashboard },
  { href: "/admin/news", label: "Новини", icon: BookOpen },
  { href: "/admin/pages", label: "Сторінки", icon: FileText },
  { href: "/admin/events", label: "Події", icon: CalendarDays },
  { href: "/admin/documents", label: "Документи", icon: FileText },
  { href: "/admin/staff", label: "Працівники", icon: Users },
  { href: "/admin/albums", label: "Галерея", icon: Images },
  { href: "/admin/messages", label: "Повідомлення", icon: Activity },
];

export default async function AdminPanelLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await getSession();
  if (!session) redirect("/admin/login");

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link href="/" className="admin-brand">
          <span className="brand-mark">Б</span>
          <span><strong>Бібрка</strong><small>Панель керування</small></span>
        </Link>
        <p className="sidebar-label">РОБОЧИЙ ПРОСТІР</p>
        <nav className="admin-nav" aria-label="Адміністративна навігація">
          {navigation.filter(({ href }) => href !== "/admin/messages" || session.role !== "EDITOR").map(({ href, label, icon: Icon }) => (
            <Link href={href} key={href}>
              <Icon size={18} strokeWidth={1.8} />
              {label}
            </Link>
          ))}
          {session.role !== "EDITOR" && (
            <Link href="/admin/settings"><Settings2 size={18} strokeWidth={1.8} />Налаштування</Link>
          )}
          {session.role === "SUPER_ADMIN" && (
            <Link href="/admin/users"><Users size={18} strokeWidth={1.8} />Користувачі</Link>
          )}
        </nav>
        <div className="sidebar-bottom">
          <div className="admin-user">
            <span className="user-avatar">{session.username.slice(0, 1).toLocaleUpperCase("uk")}</span>
            <span><strong>{session.username}</strong><small>{roleLabel(session.role)}</small></span>
          </div>
          <form action={logoutAction}>
            <button type="submit" className="logout-button"><LogOut size={16} />Вийти</button>
          </form>
        </div>
      </aside>
      <div className="admin-main">
        <header className="admin-topbar">
          <span>Керування сайтом</span>
          <div className="topbar-actions"><Link href="/" target="_blank">Переглянути сайт ↗</Link><form action={logoutAction}><button type="submit">Вийти</button></form></div>
        </header>
        <main className="admin-content">{children}</main>
      </div>
    </div>
  );
}

function roleLabel(role: string) {
  if (role === "SUPER_ADMIN") return "Суперадміністратор";
  if (role === "ADMIN") return "Адміністратор";
  return "Редактор";
}
