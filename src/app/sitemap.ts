import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date();
  return [
    { url: "https://safari-travel-template-delta.vercel.app/", lastModified, changeFrequency: "weekly", priority: 1 },

  ];
}
