"use client";

import { Trash2 } from "lucide-react";
import { deleteContent } from "../../content-actions";

export default function DeleteButton({
  section,
  id,
}: {
  section: string;
  id: string;
}) {
  return (
    <form
      action={deleteContent}
      onSubmit={(event) => {
        if (!window.confirm("Видалити цей матеріал? Цю дію не можна скасувати.")) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="section" value={section} />
      <input type="hidden" name="id" value={id} />
      <button className="icon-button danger" type="submit" aria-label="Видалити">
        <Trash2 size={16} />
      </button>
    </form>
  );
}
