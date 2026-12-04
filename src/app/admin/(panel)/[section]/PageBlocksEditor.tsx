"use client";

import { useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Plus, Trash2 } from "lucide-react";
import { pageBlocksSchema, type PageBlock } from "@/lib/page-blocks";

type NewBlockType = PageBlock["type"];

function createBlock(type: NewBlockType): PageBlock {
  const id = crypto.randomUUID();
  if (type === "heading") return { id, type, enabled: true, text: "" };
  if (type === "article") return { id, type, enabled: true, title: "", text: "" };
  if (type === "image") return { id, type, enabled: true, imageUrl: "", alt: "", caption: "" };
  if (type === "split") return { id, type, enabled: true, title: "", text: "", imageUrl: "", alt: "", imageSide: "left" };
  if (type === "quote") return { id, type, enabled: true, text: "", attribution: "" };
  return { id, type, enabled: true, label: "", url: "" };
}

const blockTitles: Record<NewBlockType, string> = {
  heading: "Заголовок",
  article: "Стаття / текст",
  image: "Фотографія",
  split: "Фото й текст поруч",
  quote: "Цитата",
  link: "Кнопка-посилання",
};

export default function PageBlocksEditor({ initialJson = "[]" }: { initialJson?: string }) {
  const [blocks, setBlocks] = useState<PageBlock[]>(() => pageBlocksSchema.parse(JSON.parse(initialJson || "[]")));
  const [newType, setNewType] = useState<NewBlockType>("heading");
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [uploadMessage, setUploadMessage] = useState("");

  function replaceBlock(updated: PageBlock) {
    setBlocks((current) => current.map((block) => block.id === updated.id ? updated : block));
  }

  function moveBlock(index: number, direction: -1 | 1) {
    setBlocks((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function setImageUrl(id: string, imageUrl: string) {
    setBlocks((current) => current.map((block) =>
      block.id === id && (block.type === "image" || block.type === "split")
        ? { ...block, imageUrl }
        : block,
    ));
  }

  async function uploadImage(block: PageBlock, file?: File) {
    if (!file || (block.type !== "image" && block.type !== "split")) return;
    setUploadingId(block.id);
    setUploadMessage("");
    try {
      const formData = new FormData();
      formData.set("file", file);
      const response = await fetch("/api/upload", { method: "POST", body: formData });
      const result = await response.json() as { url?: string; error?: string };
      if (!response.ok || !result.url) throw new Error(result.error || "Не вдалося завантажити фото.");
      setImageUrl(block.id, result.url);
      setUploadMessage("Фото завантажено.");
    } catch (error) {
      setUploadMessage(error instanceof Error ? error.message : "Не вдалося завантажити фото.");
    } finally {
      setUploadingId(null);
    }
  }

  return (
    <section className="page-block-editor span-two" aria-labelledby="page-blocks-title">
      <div className="page-block-editor-heading">
        <div>
          <h2 id="page-blocks-title">Конструктор сторінки</h2>
          <p>Додавайте потрібні блоки, вмикайте їх і змінюйте порядок.</p>
        </div>
        <span>{blocks.length} / 30</span>
      </div>
      <input type="hidden" name="blocksJson" value={JSON.stringify(blocks)} />
      {blocks.length ? (
        <div className="page-block-editor-list">
          {blocks.map((block, index) => (
            <fieldset className={`page-block-editor-item${block.enabled ? "" : " is-disabled"}`} key={block.id}>
              <div className="page-block-editor-item-heading">
                <label className="page-block-toggle">
                  <input
                    type="checkbox"
                    checked={block.enabled}
                    onChange={(event) => replaceBlock({ ...block, enabled: event.currentTarget.checked })}
                  />
                  <strong>{blockTitles[block.type]}</strong>
                </label>
                <div className="page-block-controls">
                  <button type="button" onClick={() => moveBlock(index, -1)} disabled={index === 0} aria-label="Перемістити блок вище"><ArrowUp size={15} /></button>
                  <button type="button" onClick={() => moveBlock(index, 1)} disabled={index === blocks.length - 1} aria-label="Перемістити блок нижче"><ArrowDown size={15} /></button>
                  <button type="button" onClick={() => setBlocks((current) => current.filter((item) => item.id !== block.id))} aria-label="Видалити блок"><Trash2 size={15} /></button>
                </div>
              </div>

              {block.type === "heading" && (
                <label className="form-field">
                  Текст заголовка
                  <input value={block.text} maxLength={180} onChange={(event) => replaceBlock({ ...block, text: event.currentTarget.value })} />
                </label>
              )}
              {block.type === "article" && (
                <div className="form-grid">
                  <label className="form-field span-two">
                    Підзаголовок
                    <input value={block.title} maxLength={180} onChange={(event) => replaceBlock({ ...block, title: event.currentTarget.value })} />
                  </label>
                  <label className="form-field span-two">
                    Текст статті
                    <textarea value={block.text} rows={6} maxLength={12000} onChange={(event) => replaceBlock({ ...block, text: event.currentTarget.value })} />
                  </label>
                </div>
              )}
              {block.type === "image" && (
                <div className="form-grid">
                  <label className="form-field span-two">
                    Опис фото для доступності
                    <input value={block.alt} maxLength={180} onChange={(event) => replaceBlock({ ...block, alt: event.currentTarget.value })} />
                  </label>
                  <label className="form-field span-two">
                    Підпис до фото
                    <input value={block.caption} maxLength={180} onChange={(event) => replaceBlock({ ...block, caption: event.currentTarget.value })} />
                  </label>
                  <label className="block-image-upload">
                    <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploadingId === block.id} onChange={(event) => void uploadImage(block, event.currentTarget.files?.[0])} />
                    <ImagePlus size={17} />{uploadingId === block.id ? "Завантажуємо…" : "Завантажити фото"}
                  </label>
                  {block.imageUrl && <span className="block-image-path">{block.imageUrl}</span>}
                </div>
              )}
              {block.type === "split" && (
                <div className="form-grid">
                  <label className="form-field span-two">
                    Заголовок
                    <input value={block.title} maxLength={180} onChange={(event) => replaceBlock({ ...block, title: event.currentTarget.value })} />
                  </label>
                  <label className="form-field span-two">
                    Текст поруч із фото
                    <textarea value={block.text} rows={5} maxLength={12000} onChange={(event) => replaceBlock({ ...block, text: event.currentTarget.value })} />
                  </label>
                  <label className="form-field span-two">
                    Опис фото для доступності
                    <input value={block.alt} maxLength={180} onChange={(event) => replaceBlock({ ...block, alt: event.currentTarget.value })} />
                  </label>
                  <label className="form-field">
                    Розташування фото
                    <select value={block.imageSide} onChange={(event) => replaceBlock({ ...block, imageSide: event.currentTarget.value === "right" ? "right" : "left" })}>
                      <option value="left">Ліворуч</option>
                      <option value="right">Праворуч</option>
                    </select>
                  </label>
                  <label className="block-image-upload">
                    <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploadingId === block.id} onChange={(event) => void uploadImage(block, event.currentTarget.files?.[0])} />
                    <ImagePlus size={17} />{uploadingId === block.id ? "Завантажуємо…" : "Завантажити фото"}
                  </label>
                  {block.imageUrl && <span className="block-image-path">{block.imageUrl}</span>}
                </div>
              )}
              {block.type === "quote" && (
                <div className="form-grid">
                  <label className="form-field span-two">
                    Цитата
                    <textarea value={block.text} rows={3} maxLength={1000} onChange={(event) => replaceBlock({ ...block, text: event.currentTarget.value })} />
                  </label>
                  <label className="form-field span-two">
                    Автор або підпис
                    <input value={block.attribution} maxLength={180} onChange={(event) => replaceBlock({ ...block, attribution: event.currentTarget.value })} />
                  </label>
                </div>
              )}
              {block.type === "link" && (
                <div className="form-grid">
                  <label className="form-field">
                    Текст кнопки
                    <input value={block.label} maxLength={180} onChange={(event) => replaceBlock({ ...block, label: event.currentTarget.value })} />
                  </label>
                  <label className="form-field">
                    Адреса (внутрішня або https://)
                    <input value={block.url} maxLength={500} placeholder="/contact" onChange={(event) => replaceBlock({ ...block, url: event.currentTarget.value })} />
                  </label>
                </div>
              )}
            </fieldset>
          ))}
        </div>
      ) : (
        <p className="page-block-empty">Додайте заголовок, текст, фото чи інший блок.</p>
      )}
      <div className="page-block-add">
        <label className="form-field">
          Тип блоку
          <select value={newType} onChange={(event) => setNewType(event.currentTarget.value as NewBlockType)}>
            {Object.entries(blockTitles).map(([type, label]) => <option value={type} key={type}>{label}</option>)}
          </select>
        </label>
        <button className="button button-outline" type="button" onClick={() => setBlocks((current) => [...current, createBlock(newType)])} disabled={blocks.length >= 30}>
          <Plus size={16} />Додати блок
        </button>
      </div>
      {uploadMessage && <p className="page-block-upload-message" role="status">{uploadMessage}</p>}
    </section>
  );
}
