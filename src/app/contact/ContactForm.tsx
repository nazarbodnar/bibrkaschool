"use client";

import { useActionState } from "react";
import { sendContactMessage } from "./actions";

const initialState = { status: "idle" as const, message: "" };

export default function ContactForm() {
  const [state, action, pending] = useActionState(sendContactMessage, initialState);

  return (
    <form action={action} className="contact-form">
      <label className="honeypot" aria-hidden="true">
        Website
        <input name="website" tabIndex={-1} autoComplete="off" />
      </label>
      <label>Ваше ім’я<input name="name" autoComplete="name" required maxLength={100} /></label>
      <label>Електронна пошта<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
      <label>Повідомлення<textarea name="message" rows={5} required minLength={10} maxLength={3000} /></label>
      {state.message && <p className={state.status === "success" ? "form-success" : "form-error"} role="status">{state.message}</p>}
      <button className="button button-dark" type="submit" disabled={pending}>{pending ? "Надсилаємо…" : "Надіслати повідомлення"}</button>
    </form>
  );
}
