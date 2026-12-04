import type { Metadata } from "next";
import { Manrope, Playfair_Display } from "next/font/google";
import { db } from "@/lib/db";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import "./globals.css";

export const dynamic = "force-dynamic";

const manrope = Manrope({ subsets: ["cyrillic", "latin"], variable: "--font-sans" });
const playfair = Playfair_Display({
  subsets: ["cyrillic", "latin"],
  weight: ["400", "500"],
  variable: "--font-display",
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "Бібрський опорний ліцей імені Уляни Кравченко",
    template: "%s · Бібрський ліцей",
  },
  description: "Офіційний сайт Бібрського опорного ліцею імені Уляни Кравченко.",
  openGraph: {
    type: "website",
    locale: "uk_UA",
    siteName: "Бібрський опорний ліцей імені Уляни Кравченко",
  },
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [settings, menuPages] = await Promise.all([
    db.siteSetting.findMany({
      where: { key: { in: ["schoolName", "address", "email", "facebookUrl"] } },
    }),
    db.page.findMany({
      where: { status: "PUBLISHED", showInMenu: true },
      orderBy: { sortOrder: "asc" },
      select: { title: true, slug: true },
    }),
  ]);
  const values = Object.fromEntries(settings.map(({ key, value }) => [key, value]));
  const schoolName = values.schoolName || "Бібрський опорний ліцей імені Уляни Кравченко";
  const extraPages = menuPages.filter(({ slug }) => ![
    "about",
    "uchnyam",
    "batkam",
    "administratsiya-litseyu",
    "istoriya-zakladu-osvity",
    "ulyana-kravchenko",
  ].includes(slug));

  return (
    <html lang="uk" className={`${manrope.variable} ${playfair.variable}`} data-scroll-behavior="smooth">
      <body>
        <SiteHeader schoolName={schoolName} pages={menuPages} />
        {children}
        <SiteFooter
          schoolName={schoolName}
          email={values.email || ""}
          address={values.address || ""}
          facebookUrl={values.facebookUrl || ""}
          pages={extraPages}
        />
      </body>
    </html>
  );
}
