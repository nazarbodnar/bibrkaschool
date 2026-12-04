"use client";

import { deleteGalleryPhoto } from "../../content-actions";

export default function DeletePhotoButton({ id }: { id: string }) {
  return (
    <form action={deleteGalleryPhoto} onSubmit={(event) => {
      if (!window.confirm("Видалити це фото з альбому?")) event.preventDefault();
    }}>
      <input type="hidden" name="id" value={id} />
      <button className="icon-button danger" type="submit" aria-label="Видалити фото">×</button>
    </form>
  );
}
