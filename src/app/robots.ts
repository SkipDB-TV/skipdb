import type { MetadataRoute } from "next";
import { BASE_URL } from "@/lib/urls";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: "/" },
      // Meta's crawlers fetch every episode page (each one a Vercel function
      // + DB query) and prefetch every link on it. Keep them to titles and the
      // main pages. A crawler that matches its own group ignores the "*" one.
      // (facebookexternalhit, used for link previews, is left alone.)
      {
        userAgent: ["meta-webindexer", "meta-externalagent"],
        allow: "/",
        // /title/<id>/<season>/<episode> — /title/<id> stays crawlable.
        disallow: "/title/*/",
      },
    ],
    sitemap: `${BASE_URL}/sitemap.xml`,
  };
}
