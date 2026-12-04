"use client";

import { deleteAdminUser } from "../../users-actions";

export default function DeleteUserButton({ id }: { id: string }) {
  return (
    <form
      action={deleteAdminUser}
      onSubmit={(event) => {
        if (!window.confirm("Видалити цей обліковий запис?")) event.preventDefault();
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button className="button button-outline user-delete" type="submit">Видалити</button>
    </form>
  );
}
