"use client";

import { deleteMessage } from "../../message-actions";

export default function DeleteMessageButton({ id }: { id: string }) {
  return (
    <form action={deleteMessage} onSubmit={(event) => {
      if (!window.confirm("Видалити повідомлення?")) event.preventDefault();
    }}>
      <input type="hidden" name="id" value={id} />
      <button className="button button-outline user-delete" type="submit">Видалити</button>
    </form>
  );
}
