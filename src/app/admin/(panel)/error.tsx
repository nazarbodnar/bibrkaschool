"use client";

import { useEffect } from "react";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Admin panel error:", error);
  }, [error]);

  return (
    <section className="admin-error">
      <p className="eyebrow">НЕ ВДАЛОСЯ ВИКОНАТИ ДІЮ</p>
      <h1>Зміни не збережено</h1>
      <p>{error.message || "Сталася помилка. Перевірте дані й спробуйте ще раз."}</p>
      <button className="button button-dark" onClick={reset}>Спробувати ще раз</button>
    </section>
  );
}
