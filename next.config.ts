import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  allowedDevOrigins: ["127.0.0.1"],
  async headers() {
    return [{
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "X-Frame-Options", value: "DENY" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
      ],
    }];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    return [
      { source: "/main/home", destination: "/", permanent: true },
      { source: "/main/hist", destination: "/pages/istoriya-zakladu-osvity", permanent: true },
      { source: "/main/sklad/admin", destination: "/pages/administratsiya-litseyu", permanent: true },
      { source: "/main/sklad", destination: "/about", permanent: true },
      { source: "/main/docum", destination: "/documents", permanent: true },
      { source: "/main/docum/rezult", destination: "/pages/rezultatyvnist-roboty", permanent: true },
      { source: "/main/contact", destination: "/contact", permanent: true },
      { source: "/script/photo_gallery/:path*", destination: "/gallery", permanent: true },
      { source: "/main/name", destination: "/pages/ulyana-kravchenko", permanent: true },
      { source: "/main/sklad/work", destination: "/pages/pedahohichna-diialnist", permanent: true },
      { source: "/main/sklad/metod/:path*", destination: "/pages/pedahohichna-diialnist", permanent: true },
      { source: "/istoriya-zakladu-osvity", destination: "/pages/istoriya-zakladu-osvity", permanent: true },
      { source: "/administratsiya-litseyu", destination: "/pages/administratsiya-litseyu", permanent: true },
      { source: "/kontakti", destination: "/contact", permanent: true },
      { source: "/proekt-ntelekt-ukrani", destination: "/pages/proekt-intelekt-ukrainy", permanent: true },
      { source: "/rezultatyvnist-roboty", destination: "/pages/rezultatyvnist-roboty", permanent: true },
    ];
  },
};

export default nextConfig;
