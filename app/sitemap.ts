import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site-config";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/demo", "/waitlist"].map((path) => ({ url: `${SITE.url}${path}` }));
}
