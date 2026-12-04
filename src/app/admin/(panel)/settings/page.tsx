import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { saveSettings } from "../../settings-actions";

export default async function SettingsPage() {
  const session = await getSession();
  if (session?.role === "EDITOR") notFound();

  const settings = await db.siteSetting.findMany();
  const values = Object.fromEntries(settings.map(({ key, value }) => [key, value]));

  return (
    <>
      <div className="admin-page-heading">
        <div><p className="eyebrow">НАЛАШТУВАННЯ</p><h1>Інформація про заклад</h1><p>Контактні дані відображаються на публічному сайті.</p></div>
      </div>
      <section className="admin-card editor-card">
        <form action={saveSettings} className="editor-form">
          <div className="form-grid">
            <label className="form-field span-two">Повна назва закладу<input name="schoolName" defaultValue={values.schoolName} required maxLength={180} /></label>
            <label className="form-field span-two">Слоган на головній<input name="siteTagline" defaultValue={values.siteTagline} maxLength={180} /></label>
            <label className="form-field span-two">Адреса<input name="address" defaultValue={values.address} maxLength={300} /></label>
            <label className="form-field">Телефон<input name="phone" defaultValue={values.phone} maxLength={80} /></label>
            <label className="form-field">Електронна пошта<input type="email" name="email" defaultValue={values.email} maxLength={254} /></label>
            <label className="form-field span-two">Графік роботи<input name="hours" defaultValue={values.hours} maxLength={300} /></label>
            <label className="form-field">Facebook URL<input type="url" name="facebookUrl" defaultValue={values.facebookUrl} /></label>
            <label className="form-field">Посилання на карту<input type="url" name="mapsUrl" defaultValue={values.mapsUrl} /></label>
          </div>
          <div className="editor-actions"><button className="button button-dark" type="submit">Зберегти налаштування</button></div>
        </form>
      </section>
    </>
  );
}
