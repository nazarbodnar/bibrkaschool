import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import LoginForm from "./LoginForm";

export default async function AdminLoginPage() {
  if (await getSession()) redirect("/admin");

  return (
    <main className="login-page">
      <Link className="login-brand" href="/">БІБРКА <span>освітній простір</span></Link>
      <section className="login-card">
        <p className="eyebrow">АДМІНІСТРУВАННЯ</p>
        <h1>Вітаємо з поверненням</h1>
        <p>Увійдіть, щоб керувати матеріалами сайту.</p>
        <LoginForm />
      </section>
      <Link href="/" className="login-back">← Повернутися на сайт</Link>
    </main>
  );
}
