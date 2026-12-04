import { CalendarDays, MapPin } from "lucide-react";
import Link from "next/link";
import { db } from "@/lib/db";

export const metadata = { title: "Події", description: "Найближчі події та календар ліцею." };

export default async function EventsPage() {
  const events = await db.event.findMany({
    where: { status: "PUBLISHED" },
    orderBy: { startsAt: "asc" },
    take: 100,
  });

  return (
    <main className="inner-page">
      <section className="inner-hero"><p className="eyebrow">КАЛЕНДАР ЛІЦЕЮ</p><h1>Події та <em>зустрічі</em></h1><p>Плани й важливі дати шкільної спільноти.</p></section>
      <section className="section-wrap inner-content">
        {events.length ? <div className="event-list event-list-page">{events.map((event) => (
          <Link className="event-row" href={`/events/${event.slug}`} key={event.id}>
            <div className="event-date"><span>{event.startsAt.toLocaleDateString("uk-UA", { day: "2-digit" })}</span><small>{event.startsAt.toLocaleDateString("uk-UA", { month: "short", year: "numeric" })}</small></div>
            <div><h2>{event.title}</h2><p>{event.description || event.body}</p></div>
            <span className="event-time"><CalendarDays size={16} />{event.startsAt.toLocaleTimeString("uk-UA", { hour: "2-digit", minute: "2-digit" })}</span>
            {event.venue && <span className="event-venue"><MapPin size={15} />{event.venue}</span>}
          </Link>
        ))}</div> : <div className="empty-state public-empty"><h2>Подій поки не заплановано</h2><p>Календар оновлюватиметься адміністрацією ліцею.</p></div>}
      </section>
    </main>
  );
}
