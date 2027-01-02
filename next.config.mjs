// Segment reads belong on the Cloudflare worker (edge cache + D1). Clients that
// call the website host instead cost a Vercel function + Postgres query each,
// so redirect them at Vercel's edge — before any function runs. Reads always
// carry ?imdb_id=; the site's own submissions (POST, JSON body) don't, so they
// still reach the app with their session cookie. (Browser apps on other sites
// can't follow it — no CORS headers on redirects — and should use API_URL.)
// The site's own "View API response" modal sends LIVE_HEADER to keep reading
// the live database here.
const LIVE_HEADER = "x-skipdb-live";
const SITE_HOSTS = ["skipdb.tv", "www.skipdb.tv"];
const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "https://api.skipdb.tv";

/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return SITE_HOSTS.map((host) => ({
      source: "/api/segments",
      has: [
        { type: "host", value: host },
        { type: "query", key: "imdb_id" },
      ],
      missing: [{ type: "header", key: LIVE_HEADER }],
      destination: `${API_URL}/api/segments`,
      permanent: true,
    }));
  },
  // The test suite runs its own `next dev` alongside a normal one in the same
  // checkout — Next.js locks one dev server per distDir, so give the test
  // server a separate build output dir to avoid colliding with it.
  ...(process.env.SKIPDB_TEST_SERVER ? { distDir: ".next-test" } : {}),
  // Self-contained server bundle for the Docker image (see Dockerfile). Off
  // for Vercel, which packages the app its own way.
  ...(process.env.SKIPDB_STANDALONE ? { output: "standalone" } : {}),
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "image.tmdb.org" },
      { protocol: "https", hostname: "artworks.thetvdb.com" },
    ],
  },
};

export default nextConfig;
