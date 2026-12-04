"use client";

import { useActionState } from "react";
import { loginAction } from "../auth-actions";

const initialState = { error: "" };

export default function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, initialState);

  return (
    <form action={action} className="login-form">
      <label>
        Логін
        <input name="username" autoComplete="username" required maxLength={80} />
      </label>
      <label>
        Пароль
        <input name="password" type="password" autoComplete="current-password" required />
      </label>
      {state.error && <p className="form-error" role="alert">{state.error}</p>}
      <button className="button button-dark" type="submit" disabled={pending}>
        {pending ? "Перевіряємо…" : "Увійти до панелі"}
      </button>
      <p className="login-help">Доступ надає адміністратор закладу.</p>
    </form>
  );
}
