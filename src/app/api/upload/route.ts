import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";

export const runtime = "nodejs";

const types: Record<string, { extension: string; kind: "image" | "document" }> = {
  "image/jpeg": { extension: ".jpg", kind: "image" },
  "image/png": { extension: ".png", kind: "image" },
  "image/webp": { extension: ".webp", kind: "image" },
  "application/pdf": { extension: ".pdf", kind: "document" },
  "application/msword": { extension: ".doc", kind: "document" },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": { extension: ".docx", kind: "document" },
  "application/vnd.ms-excel": { extension: ".xls", kind: "document" },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": { extension: ".xlsx", kind: "document" },
  "application/vnd.ms-powerpoint": { extension: ".ppt", kind: "document" },
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": { extension: ".pptx", kind: "document" },
  "application/vnd.oasis.opendocument.text": { extension: ".odt", kind: "document" },
};

function hasExpectedSignature(type: string, bytes: Uint8Array) {
  if (type === "image/jpeg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/png") return bytes.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10";
  if (type === "image/webp") return String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP";
  if (type === "application/pdf") return new TextDecoder().decode(bytes.slice(0, 5)) === "%PDF-";
  if (type.includes("openxml") || type.includes("oasis")) {
    return bytes[0] === 0x50 && bytes[1] === 0x4b;
  }
  return type === "application/msword" ||
    type === "application/vnd.ms-excel" ||
    type === "application/vnd.ms-powerpoint";
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Недозволене джерело запиту." }, { status: 403 });
  }
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Необхідно увійти." }, { status: 401 });

  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Оберіть файл для завантаження." }, { status: 400 });
  }

  const type = types[file.type];
  if (!type) return NextResponse.json({ error: "Цей формат файлу не підтримується." }, { status: 415 });
  const maxBytes = type.kind === "image" ? 8 * 1024 * 1024 : 20 * 1024 * 1024;
  if (file.size > maxBytes) {
    return NextResponse.json({ error: "Файл перевищує дозволений розмір." }, { status: 413 });
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!hasExpectedSignature(file.type, bytes)) {
    return NextResponse.json({ error: "Вміст файлу не відповідає заявленому формату." }, { status: 415 });
  }

  const directory = path.join(process.cwd(), "public", "uploads");
  await mkdir(directory, { recursive: true });
  const filename = `${randomUUID()}${type.extension}`;
  await writeFile(path.join(directory, filename), bytes, { flag: "wx" });
  return NextResponse.json({ url: `/uploads/${filename}` }, { status: 201 });
}
