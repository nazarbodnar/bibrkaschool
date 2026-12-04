import { Clock3, Mail, MapPin, Phone } from "lucide-react";
import { db } from "@/lib/db";
import ContactForm from "./ContactForm";

export const metadata = { title: "Контакти", description: "Контактна інформація Бібрського ліцею." };

export default async function ContactPage() {
  const settings = await db.siteSetting.findMany({
    where: { key: { in: ["schoolName", "address", "phone", "email", "hours", "mapsUrl"] } },
  });
  const values = Object.fromEntries(settings.map(({ key, value }) => [key, value]));

  return (
    <main className="inner-page">
      <section className="inner-hero"><p className="eyebrow">МИ НА ЗВ’ЯЗКУ</p><h1>Контакти</h1><p>Зверніться до адміністрації ліцею або надішліть повідомлення.</p></section>
      <section className="section-wrap contact-layout">
        <div className="contact-details">
          <p className="eyebrow">{values.schoolName || "Бібрський опорний ліцей"}</p>
          {values.address && <div><MapPin size={19} /><span><strong>Адреса</strong><p>{values.address}</p></span></div>}
          {values.phone && <div><Phone size={19} /><span><strong>Телефон</strong><a href={`tel:${values.phone.replace(/[^\d+]/g, "")}`}>{values.phone}</a></span></div>}
          {values.email && <div><Mail size={19} /><span><strong>Електронна пошта</strong><a href={`mailto:${values.email}`}>{values.email}</a></span></div>}
          {values.hours && <div><Clock3 size={19} /><span><strong>Графік роботи</strong><p>{values.hours}</p></span></div>}
          {values.mapsUrl && <a className="map-link" href={values.mapsUrl} target="_blank" rel="noreferrer">Відкрити карту ↗</a>}
          {!values.address && !values.phone && !values.email && <p className="content-note">Контактні дані будуть опубліковані після підтвердження адміністрацією.</p>}
        </div>
        <div className="contact-form-card"><p className="eyebrow">НАПИШІТЬ НАМ</p><h2>Надіслати повідомлення</h2><ContactForm /></div>
      </section>
    </main>
  );
}
