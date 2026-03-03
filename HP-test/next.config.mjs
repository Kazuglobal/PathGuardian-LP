import { fileURLToPath } from "node:url";
import path from "node:path";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

/** @type {import("next").NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  turbopack: { root: rootDir },
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", destination: "/otoden/home.html" },
        { source: "/company", destination: "/otoden/company.html" },
        { source: "/company/", destination: "/otoden/company.html" },
        { source: "/work", destination: "/otoden/work.html" },
        { source: "/work/", destination: "/otoden/work.html" },
        { source: "/people", destination: "/otoden/people.html" },
        { source: "/people/", destination: "/otoden/people.html" },
        { source: "/contact", destination: "/otoden/contact.html" },
        { source: "/contact/", destination: "/otoden/contact.html" },
        { source: "/spotlight", destination: "/otoden/spotlight.html" },
        { source: "/spotlight/", destination: "/otoden/spotlight.html" }
      ]
    };
  }
};

export default nextConfig;
