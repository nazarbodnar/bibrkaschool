import Link from "next/link";
import { saveContent } from "../../content-actions";
import FileUploadField from "./FileUploadField";
import DeletePhotoButton from "./DeletePhotoButton";
import PageBlocksEditor from "./PageBlocksEditor";
import type { ContentRecord, ContentSection } from "@/lib/admin-content";

function localDate(value?: Date) {
  if (!value) return "";
  const date = new Date(value.getTime() - value.getTimezoneOffset() * 60000);
  return date.toISOString().slice(0, 16);
}

export default function ContentForm({
  section,
  initial,
}: {
  section: ContentSection;
  initial?: ContentRecord;
}) {
  const staff = section === "staff";
  const album = section === "albums";
  const document = section === "documents";
  const event = section === "events";
  const news = section === "news";
  const page = section === "pages";
  const titleLabel = staff ? "Ім’я та прізвище" : album ? "Назва альбому" : "Заголовок";

  return (
    <form action={saveContent} className="editor-form">
      <input type="hidden" name="section" value={section} />
      {initial && <input type="hidden" name="id" value={initial.id} />}
      <div className="form-grid">
        <label className="form-field span-two">
          {titleLabel}
          <input name="title" defaultValue={initial?.title} required maxLength={180} />
        </label>
        {(news || page || event) && (
          <label className="form-field span-two">
            Адреса сторінки
            <input name="slug" defaultValue={initial?.slug} placeholder="створиться-з-заголовка" maxLength={90} />
          </label>
        )}
        {news && (
          <>
            <label className="form-field">
              Категорія
              <input name="category" defaultValue={initial?.category || "Новини"} maxLength={100} />
            </label>
            <label className="form-field">
              Теги (через кому)
              <input name="tags" defaultValue={initial?.tags} maxLength={500} />
            </label>
            <label className="form-field span-two">
              Короткий опис
              <textarea name="excerpt" defaultValue={initial?.excerpt} rows={2} maxLength={500} />
            </label>
            <label className="form-field">
              Запланувати публікацію
              <input type="datetime-local" name="scheduledAt" defaultValue={localDate(initial?.scheduledAt || undefined)} />
            </label>
          </>
        )}
        {(page || event || document || album) && (
          <label className="form-field span-two">
            Короткий опис
            <textarea name="description" defaultValue={initial?.description} rows={2} maxLength={1000} />
          </label>
        )}
        {(news || page) && (
          <label className="form-field span-two">
            {page ? "Основний текст (необов’язково, якщо є блоки)" : "Текст"}
            <textarea name="body" defaultValue={initial?.body} rows={page ? 6 : 12} required={news} maxLength={30000} />
            {page && <small>Використайте конструктор нижче, щоб оформити сторінку блоками.</small>}
          </label>
        )}
        {page && <PageBlocksEditor initialJson={initial?.blocksJson || "[]"} />}
        {event && (
          <>
            <label className="form-field span-two">
              Опис події
              <textarea name="body" defaultValue={initial?.body} rows={7} maxLength={30000} />
            </label>
            <label className="form-field">
              Дата й час
              <input type="datetime-local" name="startsAt" defaultValue={localDate(initial?.startsAt)} required />
            </label>
            <label className="form-field">
              Місце проведення
              <input name="venue" defaultValue={initial?.venue} maxLength={200} />
            </label>
          </>
        )}
        {document && (
          <label className="form-field">
            Категорія
            <input name="category" defaultValue={initial?.category} required maxLength={100} />
          </label>
        )}
        {staff && (
          <>
            <label className="form-field span-two">
              Посада
              <input name="position" defaultValue={initial?.position} required maxLength={150} />
            </label>
            <label className="form-field span-two">
              Коротка біографія
              <textarea name="body" defaultValue={initial?.body} rows={5} maxLength={3000} />
            </label>
          </>
        )}
        {(news || event) && (
          <label className="form-field">
            Статус
            <select name="status" defaultValue={initial?.status || "DRAFT"}>
              <option value="DRAFT">Чернетка</option>
              <option value="PUBLISHED">Опубліковано</option>
              {news && <option value="SCHEDULED">Заплановано</option>}
            </select>
          </label>
        )}
        {page && (
          <>
            <label className="form-checkbox span-two">
              <input type="checkbox" name="showInMenu" defaultChecked={initial?.showInMenu ?? true} />
              <span><strong>Показувати пункт у меню</strong><small>Зніміть позначку, щоб сторінка залишалася доступною за адресою, але зникла з навігації.</small></span>
            </label>
            <label className="form-field">
              Статус
              <select name="status" defaultValue={initial?.status || "DRAFT"}>
                <option value="DRAFT">Чернетка</option>
                <option value="PUBLISHED">Опубліковано</option>
              </select>
            </label>
            <label className="form-field">
              Порядок у меню
              <input type="number" name="sortOrder" defaultValue={initial?.sortOrder ?? 0} min={0} max={10000} />
            </label>
          </>
        )}
        {document && (
          <label className="form-field">
            Статус
            <select name="status" defaultValue={initial?.status || "PUBLISHED"}>
              <option value="DRAFT">Приховано</option>
              <option value="PUBLISHED">Опубліковано</option>
            </select>
          </label>
        )}
        {(staff || album) && (
          <label className="form-field">
            Видимість
            <select name="status" defaultValue={initial?.status || "PUBLISHED"}>
              <option value="PUBLISHED">Видно на сайті</option>
              <option value="DRAFT">Приховано</option>
            </select>
          </label>
        )}
        {(news || event || staff || page) && (
          <FileUploadField
            name={staff ? "coverUrl" : "coverUrl"}
            label={staff ? "Фотографія працівника" : "Обкладинка"}
            value={staff ? initial?.photoUrl : initial?.coverUrl}
            accept="image/jpeg,image/png,image/webp"
          />
        )}
        {document && (
          <FileUploadField
            name="fileUrl"
            label="Файл документа"
            value={initial?.fileUrl}
            accept=".pdf,.doc,.docx,.odt,.xls,.xlsx,.ppt,.pptx"
          />
        )}
        {album && (
          <>
            <FileUploadField
              name="photoUrl"
              label="Додати фото до альбому"
              accept="image/jpeg,image/png,image/webp"
            />
            <label className="form-field span-two">
              Підпис до фото
              <input name="caption" maxLength={180} />
            </label>
            {initial?.photos?.map((photo, index) => (
              <div className="attached-photo" key={`${photo.imageUrl}-${index}`}>
                <span>{photo.caption || photo.imageUrl}</span>
                {initial.photoIds?.[index] && <DeletePhotoButton id={initial.photoIds[index]} />}
              </div>
            ))}
          </>
        )}
      </div>
      <div className="editor-actions">
        <Link className="button button-outline" href={`/admin/${section}`}>Скасувати</Link>
        <button className="button button-dark" type="submit">{initial ? "Зберегти зміни" : "Створити"}</button>
      </div>
    </form>
  );
}
