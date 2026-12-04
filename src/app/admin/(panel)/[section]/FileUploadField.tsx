"use client";

import { useState } from "react";
import { Upload } from "lucide-react";

export default function FileUploadField({
  name,
  label,
  value = "",
  accept,
}: {
  name: string;
  label: string;
  value?: string;
  accept: string;
}) {
  const [url, setUrl] = useState(value);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    setMessage("Завантаження…");
    try {
      const formData = new FormData();
      formData.set("file", file);
      const response = await fetch("/api/upload", { method: "POST", body: formData });
      const result = await response.json() as { url?: string; error?: string };
      if (!response.ok || !result.url) throw new Error(result.error || "Не вдалося завантажити файл.");
      setUrl(result.url);
      setMessage("Файл завантажено.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Не вдалося завантажити файл.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="upload-field">
      <span className="field-label">{label}</span>
      <label className="upload-drop">
        <input
          type="file"
          accept={accept}
          disabled={busy}
          onChange={(event) => void upload(event.target.files?.[0])}
        />
        <Upload size={19} />
        <span>{busy ? "Завантажуємо…" : "Обрати файл або перетягнути"}</span>
      </label>
      <input type="hidden" name={name} value={url} />
      <small>{message || (url ? `Завантажено: ${url}` : "Завантажте файл у дозволеному форматі.")}</small>
    </div>
  );
}
