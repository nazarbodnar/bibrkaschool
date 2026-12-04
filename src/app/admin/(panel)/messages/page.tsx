import { notFound } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { markMessageRead } from "../../message-actions";
import DeleteMessageButton from "./DeleteMessageButton";

export default async function AdminMessagesPage() {
  const session = await getSession();
  if (session?.role === "EDITOR") notFound();
  const messages = await db.contactMessage.findMany({ orderBy: { createdAt: "desc" }, take: 100 });

  return (
    <>
      <div className="admin-page-heading"><div><p className="eyebrow">ЗВОРОТНИЙ ЗВ’ЯЗОК</p><h1>Повідомлення</h1><p>Звернення, надіслані через контактну форму.</p></div></div>
      <section className="admin-card message-list">
        {messages.length ? messages.map((message) => (
          <article className={`message-card ${message.isRead ? "read" : ""}`} key={message.id}>
            <div className="message-heading"><div><strong>{message.name}</strong><a href={`mailto:${message.email}`}>{message.email}</a></div><time>{message.createdAt.toLocaleString("uk-UA")}</time></div>
            <p>{message.message}</p>
            <div className="message-actions">
              {!message.isRead && <form action={markMessageRead}><input type="hidden" name="id" value={message.id} /><button className="button button-outline" type="submit">Позначити прочитаним</button></form>}
              <DeleteMessageButton id={message.id} />
            </div>
          </article>
        )) : <div className="empty-state"><h2>Звернень поки немає</h2><p>Нові повідомлення з контактної форми з’являться тут.</p></div>}
      </section>
    </>
  );
}
