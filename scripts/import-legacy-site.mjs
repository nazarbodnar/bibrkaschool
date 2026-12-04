import "dotenv/config";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { slugify } from "../src/lib/slug.ts";

const sourceOrigin = "http://bibrka-school.org.ua";
const outputDirectory = path.join(process.cwd(), "public", "uploads", "legacy");
const db = new PrismaClient();
const failures = [];
const assetPromises = new Map();

function decodeEntities(value) {
  const named = {
    amp: "&", apos: "'", gt: ">", lt: "<", nbsp: " ", quot: "\"",
    copy: "©", hellip: "…", laquo: "«", ldquo: "“", lsquo: "‘",
    mdash: "—", ndash: "–", raquo: "»", rdquo: "”", rsquo: "’",
  };
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, entity) => {
    if (entity[0] === "#") {
      const codePoint = entity[1].toLowerCase() === "x"
        ? Number.parseInt(entity.slice(2), 16)
        : Number.parseInt(entity.slice(1), 10);
      return Number.isFinite(codePoint) ? String.fromCodePoint(codePoint) : match;
    }
    return named[entity.toLowerCase()] ?? match;
  });
}

function plainText(html) {
  return decodeEntities(
    html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<(?:br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/td|\/table|\/section|\/article)\b[^>]*>/gi, "\n")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\u00a0/g, " ")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function oldSiteUrl(value) {
  try {
    const url = new URL(value, sourceOrigin);
    if (url.hostname !== "bibrka-school.org.ua" || url.protocol !== "http:") return null;
    return url;
  } catch {
    return null;
  }
}

async function fetchText(url) {
  const response = await fetch(url, {
    headers: { "user-agent": "BibrkaSchoolContentMigration/1.0" },
    signal: AbortSignal.timeout(25000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  if (new URL(response.url).hostname !== "bibrka-school.org.ua") {
    throw new Error("Сайт перенаправив запит на інший домен.");
  }
  return response.text();
}

function mapLimit(items, limit, task) {
  let nextIndex = 0;
  return Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (nextIndex < items.length) {
      const index = nextIndex++;
      await task(items[index], index);
    }
  }));
}

function fileExtension(url) {
  try {
    return path.extname(decodeURIComponent(url.pathname)).toLowerCase();
  } catch {
    return path.extname(url.pathname).toLowerCase();
  }
}

function hasExpectedSignature(extension, bytes) {
  if (extension === ".jpg" || extension === ".jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (extension === ".png") {
    return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  }
  if (extension === ".webp") {
    return bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP";
  }
  if (extension === ".pdf") return bytes.toString("ascii", 0, 5) === "%PDF-";
  if ([".doc", ".xls", ".ppt"].includes(extension)) {
    return bytes.subarray(0, 8).equals(Buffer.from([208, 207, 17, 224, 161, 177, 26, 225]));
  }
  if ([".docx", ".xlsx", ".pptx", ".odt"].includes(extension)) {
    return bytes[0] === 0x50 && bytes[1] === 0x4b;
  }
  return false;
}

async function readLimited(response, maxBytes) {
  const length = Number(response.headers.get("content-length"));
  if (Number.isFinite(length) && length > maxBytes) {
    throw new Error(`Файл завеликий: ${length} байтів.`);
  }
  if (!response.body) throw new Error("Сайт повернув порожній файл.");

  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      throw new Error(`Файл перевищує ліміт ${maxBytes} байтів.`);
    }
    chunks.push(Buffer.from(value));
  }
  return Buffer.concat(chunks, total);
}

async function downloadAsset(rawUrl, kind) {
  const url = oldSiteUrl(rawUrl);
  if (!url) return "";
  const extension = fileExtension(url);
  const imageTypes = [".jpg", ".jpeg", ".png", ".webp"];
  const documentTypes = [".pdf", ".doc", ".docx", ".odt", ".xls", ".xlsx", ".ppt", ".pptx"];
  if (!(kind === "image" ? imageTypes : documentTypes).includes(extension)) return "";

  const cacheKey = `${kind}:${url.href}`;
  if (!assetPromises.has(cacheKey)) {
    assetPromises.set(cacheKey, (async () => {
      const response = await fetch(url, {
        headers: { "user-agent": "BibrkaSchoolContentMigration/1.0" },
        signal: AbortSignal.timeout(25000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      if (new URL(response.url).hostname !== "bibrka-school.org.ua") {
        throw new Error("Файл перенаправлено на інший домен.");
      }

      const maxBytes = kind === "image" ? 8 * 1024 * 1024 : 20 * 1024 * 1024;
      const bytes = await readLimited(response, maxBytes);
      if (!hasExpectedSignature(extension, bytes)) {
        throw new Error("Сигнатура файла не відповідає його розширенню.");
      }

      const digest = createHash("sha256").update(url.href).digest("hex").slice(0, 24);
      const filename = `legacy-${digest}${extension}`;
      await mkdir(outputDirectory, { recursive: true });
      await writeFile(path.join(outputDirectory, filename), bytes, { flag: "wx" }).catch(async (error) => {
        if (error.code !== "EEXIST") throw error;
      });
      return `/uploads/legacy/${filename}`;
    })());
  }

  try {
    return await assetPromises.get(cacheKey);
  } catch (error) {
    failures.push(`${url.href}: ${error.message}`);
    return "";
  }
}

function anchors(html) {
  const found = [];
  for (const match of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi)) {
    const href = match[1].match(/\bhref\s*=\s*(["'])(.*?)\1/i)?.[2];
    if (href) found.push({ href: decodeEntities(href), text: plainText(match[2]) });
  }
  return found;
}

function images(html) {
  const found = [];
  for (const match of html.matchAll(/<img\b([^>]*)>/gi)) {
    const src = match[1].match(/\bsrc\s*=\s*(["'])(.*?)\1/i)?.[2];
    if (src) found.push(decodeEntities(src));
  }
  return [...new Set(found)];
}

function extractNews(html, legacyId) {
  const heading = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
  if (!heading) throw new Error("Не знайдено заголовок статті.");

  const title = plainText(heading[1]).replace(/\s+/g, " ").trim();
  let articleHtml = html.slice(heading.index + heading[0].length);
  const end = articleHtml.search(/<a\b[^>]*>\s*(?:всі новини|all news)\s*<\/a>/i);
  if (end >= 0) articleHtml = articleHtml.slice(0, end);
  articleHtml = articleHtml.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ");
  const body = plainText(articleHtml);
  const dateArea = plainText(html.slice(Math.max(0, heading.index - 800), heading.index));
  const dateMatch = dateArea.match(/(\d{1,2}:\d{2})\s+(\d{1,2})\.(\d{2})\.(\d{4})/);
  if (!title || !body || !dateMatch) throw new Error("Не вдалося прочитати заголовок, текст або дату.");

  const [, time, day, month, year] = dateMatch;
  const publishedAt = new Date(`${year}-${month}-${day}T${time}:00+02:00`);
  if (Number.isNaN(publishedAt.getTime())) throw new Error("Дата статті некоректна.");

  const sourceImages = images(articleHtml)
    .map((raw) => oldSiteUrl(raw)?.href)
    .filter(Boolean);

  return {
    id: legacyId,
    title: title.slice(0, 180),
    body: body.length > 30000
      ? `${body.slice(0, 29920)}\n\n[Текст обрізано до ліміту CMS.]`
      : body,
    excerpt: body.replace(/\s+/g, " ").slice(0, 300),
    publishedAt,
    sourceImages,
  };
}

async function importPagesAndSettings() {
  const pages = [
    {
      title: "Про ліцей",
      slug: "about",
      description: "Відомості про структуру, освітнє середовище та життя ліцею.",
      sortOrder: 1,
      body: `Повна назва: Бібрський опорний ліцей імені Уляни Кравченко Бібрської міської ради Львівського району Львівської області. Скорочена назва затверджена рішенням XVII позачергової сесії VIII скликання Бібрської міської ради № 3558 від 22 грудня 2021 року.

До складу закладу входить Любешківська філія. Учні приїжджають із Бібрки та сіл Волове, Залісся, Кологори, Лани, Любешка, Малі Ланки, П'ятничани, Серники, Стрілки, Соколівка, Ходорківці й Шпильчино. Відстань до Львова — близько 22 км.

У ліцеї є класні кімнати, спортивний зал, обладнані кабінети, майстерні, бібліотека, коворкінговий і мультимедійний кабінети, спортивний комплекс, картинна галерея та історико-краєзнавчий музей Уляни Кравченко.

У 2026–2027 навчальному році в ліцеї навчаються 823 учні: 786 в опорному ліцеї та 37 у філії; функціонує 35 класів. Для 1–4 класів зазначено 254 учні, для 5–9 — 426, для 10–11 — 143.

У закладі працюють 88 педагогічних працівників разом із філією: 75 в опорному ліцеї та 13 у філії. Серед них 51 педагог вищої категорії, 11 — першої, 3 — другої, 4 спеціалісти; педагогічні звання «учитель-методист» мають 17 педагогів, «старший учитель» — 32.`,
    },
    {
      title: "Історія закладу освіти",
      slug: "istoriya-zakladu-osvity",
      description: "Ключові дати з історії школи в Бібрці.",
      sortOrder: 10,
      body: `Перша письмова згадка про школу в Бібрці датується 1742 роком; тоді школа діяла при церкві.

У 1789 році громада листувалася з державними установами щодо відкриття школи світського типу. Таку школу відкрили 1793 року, а з 1796 року вона стала трирічною нормальною школою. У 1875 році заклад отримав статус головної повітової чотирикласної школи.

Новий шкільний будинок відкрили навесні 1881 року. Того ж року до Бібрки приїхала вчителювати Уляна Кравченко. У 1893 році школа стала шестикласною, а з 1910 року хлопців і дівчат навчали окремо.

Сьогодні ліцей продовжує освітні традиції громади та зберігає пам’ять про людей, які розвивали школу в Бібрці.`,
    },
    {
      title: "Адміністрація ліцею",
      slug: "administratsiya-litseyu",
      description: "Керівництво та фахівці ліцею.",
      sortOrder: 11,
      body: "Команда ліцею забезпечує організацію освітнього процесу та підтримку учнів і родин.",
    },
    {
      title: "Уляна Кравченко та музейна кімната",
      slug: "ulyana-kravchenko",
      description: "Матеріали про музейну кімнату, присвячену патронесі ліцею.",
      sortOrder: 12,
      body: `Уляна Кравченко — патронеса Бібрського опорного ліцею. Музейна кімната, створена з нагоди 150-річчя від дня її народження, та віртуальна експозиція, відкрита до 65-х роковин її смерті у 2012 році, знайомлять із її життям і творчістю.

Експозиція висвітлює її вчительську й літературну діяльність, зокрема бібрський період життя, та містить матеріали з історії українського шкільництва.`,
    },
    {
      title: "Проєкт «Інтелект України»",
      slug: "proekt-intelekt-ukrainy",
      description: "Навчальні проєкти й заняття в межах програми «Інтелект України».",
      sortOrder: 13,
      body: `У межах проєкту «Інтелект України» відбувалися уроки «Я досліджую світ», математичні олімпіади й конкурси, учнівські проєкти та математичні ігри.

Серед навчальних матеріалів — дослідницькі заняття, творчі завдання та командні активності.`,
    },
    {
      title: "Результативність роботи",
      slug: "rezultatyvnist-roboty",
      description: "Результати учнівських олімпіад і конкурсів за навчальними роками.",
      sortOrder: 14,
      body: "У цьому розділі зібрані результати участі учнів у предметних олімпіадах, мовно-літературних конкурсах та інших інтелектуальних змаганнях.",
    },
    {
      title: "Педагогічна діяльність",
      slug: "pedahohichna-diialnist",
      description: "Предметні методичні спільноти та професійна діяльність педагогів.",
      sortOrder: 15,
      body: `Педагогічні спільноти працюють за напрямами української та англійської мов, історії, математики, географії, біології, фізики, трудового навчання й спорту.

У розділі можна публікувати методичні розробки, освітні проєкти й матеріали для колег.`,
    },
  ];

  let pageCount = 0;
  for (const page of pages) {
    const existing = await db.page.findUnique({ where: { slug: page.slug } });
    if (!existing) {
      await db.page.create({ data: { ...page, status: "PUBLISHED" } });
      pageCount += 1;
    } else if (
      existing.body.includes("Розділ готується до наповнення") ||
      existing.body.includes("Архівні матеріали проєкту будуть перенесені") ||
      existing.body.includes("Джерело: http://bibrka-school.org.ua/")
    ) {
      await db.page.update({
        where: { id: existing.id },
        data: { ...page, status: "PUBLISHED" },
      });
      pageCount += 1;
    }
  }

  const settings = [
    ["address", "м. Бібрка, вул. Уляни Кравченко, 2, Львівський район, Львівська область"],
    ["email", "bibrkazsh@gmail.com"],
    ["mapsUrl", "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("м. Бібрка, вул. Уляни Кравченко, 2")],
  ];
  for (const [key, value] of settings) {
    await db.siteSetting.upsert({
      where: { key },
      create: { key, value },
      update: {},
    });
  }

  const staff = [
    ["Гавінська Галина Михайлівна", "Керівник ліцею", "havinska2021.jpg"],
    ["Шпак Оксана Степанівна", "Заступник керівника ліцею", "tumchycsyn_oksana.jpg"],
    ["Чабан Василина Михайлівна", "Заступник керівника ліцею", "chaban_v.jpg"],
    ["Ковальчук Марія Романівна", "Заступник керівника з виховної роботи", "Kovalcuk__Maria__Romanivna_zavuc_istoria-Pravka.jpg"],
    ["Юзва Віра Іванівна", "Завідувач Любешківської філії", "juzva_v.jpg"],
    ["Ануфрієва Олександра Василівна", "Заступник керівника з господарської роботи", "anufrieva.jpg"],
    ["Яценко Богдана Євгенівна", "Практичний психолог", "jacenko__b.jpg"],
    ["Кохалик Тетяна Зіновіївна", "Соціальний педагог", "kurus42710903_479052245915252_6340693973232779264_n.png"],
    ["Закаляк Христина Андріївна", "Педагог-організатор", ""],
  ];
  let staffCount = 0;
  for (const [index, [name, position, photoName]] of staff.entries()) {
    const existing = await db.staffMember.findFirst({ where: { name } });
    if (existing) continue;
    const photoUrl = photoName
      ? await downloadAsset(`/ckfinder/userfiles_new/images/${photoName}`, "image")
      : "";
    await db.staffMember.create({
      data: { name, position, photoUrl, isVisible: true, sortOrder: index + 1 },
    });
    staffCount += 1;
  }

  console.log(`Сторінки додано/оновлено: ${pageCount}; працівників додано: ${staffCount}.`);
}

async function importNews() {
  const archivePages = Array.from({ length: 9 }, (_, index) =>
    index === 0 ? `${sourceOrigin}/new.php` : `${sourceOrigin}/new.php?p=${index}`,
  );
  const ids = new Set();
  await mapLimit(archivePages, 3, async (url) => {
    try {
      const html = await fetchText(url);
      for (const anchor of anchors(html)) {
        const target = oldSiteUrl(new URL(anchor.href, url).href);
        if (!target || !target.pathname.endsWith("/new.php")) continue;
        const id = target.searchParams.get("id");
        if (id && /^\d+$/.test(id)) ids.add(id);
      }
    } catch (error) {
      failures.push(`${url}: ${error.message}`);
    }
  });

  let imported = 0;
  await mapLimit([...ids], 4, async (legacyId) => {
    if (await db.newsPost.findUnique({ where: { legacyId } })) return;
    const url = `${sourceOrigin}/new.php?id=${legacyId}`;
    try {
      const html = await fetchText(url);
      const item = extractNews(html, legacyId);
      let coverUrl = "";
      for (const imageUrl of item.sourceImages) {
        coverUrl = await downloadAsset(imageUrl, "image");
        if (coverUrl) break;
      }
      const base = slugify(item.title).slice(0, 80) || "novyna";
      await db.newsPost.create({
        data: {
          legacyId,
          title: item.title,
          slug: `${base}-${legacyId}`,
          excerpt: item.excerpt,
          body: item.body,
          category: "Новини",
          coverUrl,
          status: "PUBLISHED",
          publishedAt: item.publishedAt,
        },
      });
      imported += 1;
    } catch (error) {
      failures.push(`${url}: ${error.message}`);
    }
  });

  console.log(`Новин імпортовано: ${imported} з ${ids.size} знайдених в архіві.`);
}

function documentExtension(url) {
  return [".pdf", ".doc", ".docx", ".odt", ".xls", ".xlsx", ".ppt", ".pptx"].includes(fileExtension(url));
}

async function importDocuments() {
  const documentLinks = new Map();
  const resultsUrl = `${sourceOrigin}/rezultatyvnist-roboty`;
  try {
    const html = await fetchText(resultsUrl);
    for (const anchor of anchors(html)) {
      const url = oldSiteUrl(anchor.href);
      if (!url || !documentExtension(url)) continue;
      documentLinks.set(url.href, {
        title: anchor.text || path.basename(url.pathname),
        category: "Результативність",
      });
    }
  } catch (error) {
    failures.push(`${resultsUrl}: ${error.message}`);
  }

  const sitemapUrl = `${sourceOrigin}/sitemap.xml`;
  try {
    const sitemap = await fetchText(sitemapUrl);
    for (const [, location] of sitemap.matchAll(/<loc>([\s\S]*?)<\/loc>/gi)) {
      const url = oldSiteUrl(decodeEntities(location.trim()));
      if (!url || !documentExtension(url)) continue;
      if (!documentLinks.has(url.href)) {
        documentLinks.set(url.href, {
          title: path.basename(url.pathname),
          category: "Архівні документи",
        });
      }
    }
  } catch (error) {
    failures.push(`${sitemapUrl}: ${error.message}`);
  }

  let imported = 0;
  await mapLimit([...documentLinks.entries()], 4, async ([sourceUrl, item]) => {
    const fileUrl = await downloadAsset(sourceUrl, "document");
    if (!fileUrl || await db.document.findFirst({ where: { fileUrl } })) return;
    await db.document.create({
      data: {
        title: item.title.slice(0, 180),
        description: "Перевірте актуальність документа перед публікацією.",
        category: item.category,
        fileUrl,
        status: "DRAFT",
      },
    });
    imported += 1;
  });
  console.log(`Документи завантажено до CRM як чернетки: ${imported} з ${documentLinks.size} знайдених посилань.`);
}

async function importAlbums() {
  const sourcePages = [
    { title: "Музейна кімната Уляни Кравченко", url: `${sourceOrigin}/main/name/` },
    { title: "Проєкт «Інтелект України»", url: `${sourceOrigin}/proekt-ntelekt-ukrani` },
    { title: "Екологічні ініціативи", url: `${sourceOrigin}/script/photo_gallery/gallery_ec.php` },
    { title: "Учнівські проєкти", url: `${sourceOrigin}/script/photo_gallery/gallery_proekt.php` },
  ];

  let albumCount = 0;
  let photoCount = 0;
  for (const source of sourcePages) {
    try {
      const html = await fetchText(source.url);
      let album = await db.galleryAlbum.findFirst({ where: { title: source.title } });
      if (!album) {
        album = await db.galleryAlbum.create({
          data: {
            title: source.title,
            description: "Фотографії з життя ліцею. Перевірте підписи й видимість перед публікацією.",
            isVisible: false,
          },
        });
        albumCount += 1;
      }

      const imageUrls = images(html)
        .map((raw) => oldSiteUrl(raw)?.href)
        .filter((url) => url && [".jpg", ".jpeg", ".png", ".webp"].includes(fileExtension(new URL(url))))
        .slice(0, 60);
      for (const [index, imageUrl] of imageUrls.entries()) {
        const localUrl = await downloadAsset(imageUrl, "image");
        if (!localUrl || await db.galleryPhoto.findFirst({ where: { albumId: album.id, imageUrl: localUrl } })) continue;
        await db.galleryPhoto.create({
          data: {
            albumId: album.id,
            imageUrl: localUrl,
            caption: `Світлина ${index + 1}`,
            sortOrder: index + 1,
          },
        });
        photoCount += 1;
      }
    } catch (error) {
      failures.push(`${source.url}: ${error.message}`);
    }
  }
  console.log(`Прихованих архівних альбомів додано: ${albumCount}; фото: ${photoCount}.`);
}

try {
  await importPagesAndSettings();
  await importNews();
  await importDocuments();
  await importAlbums();
  console.log(`Завантажені файли: ${assetPromises.size}.`);
  if (failures.length) {
    console.warn(`Не вдалося перенести ${failures.length} джерел/файлів:`);
    for (const failure of failures.slice(0, 40)) console.warn(`- ${failure}`);
    if (failures.length > 40) console.warn(`... та ще ${failures.length - 40}.`);
  }
} finally {
  await db.$disconnect();
}
