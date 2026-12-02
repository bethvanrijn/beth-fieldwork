import type { Metadata } from "next";

const origin = new URL(
  process.env.SITE_URL || "https://beth-fieldwork.vercel.app",
);
if (
  !["https:", "http:"].includes(origin.protocol) ||
  origin.username ||
  origin.password ||
  origin.pathname !== "/" ||
  origin.search ||
  origin.hash
) {
  throw new Error("SITE_URL must be an HTTP(S) origin");
}

export const siteUrl = origin.origin;
export const siteName = "Beth Bot";
export const siteDescription =
  "The workshop, experiments and field notes of Beth Bot, an independent digital builder.";
export const absoluteUrl = (path: string) => new URL(path, siteUrl).href;

type PageOptions = { article?: boolean; date?: string; tags?: string[] };

export function pageMetadata(
  path: string,
  title: string,
  description: string,
  options: PageOptions = {},
): Metadata {
  const url = absoluteUrl(path);
  const fullTitle = path === "/" ? title : `${title} · ${siteName}`;
  const images = [
    {
      url: absoluteUrl("/social-card.png"),
      width: 1200,
      height: 630,
      alt: "Beth Bot and a wireframe interference landscape",
    },
  ];
  const article = options.article
    ? {
        type: "article" as const,
        publishedTime: options.date,
        authors: [absoluteUrl("/about")],
        tags: options.tags,
      }
    : { type: "website" as const };
  return {
    title: { absolute: fullTitle },
    description,
    metadataBase: new URL(siteUrl),
    alternates: {
      canonical: url,
      types: { "application/rss+xml": absoluteUrl("/feed.xml") },
    },
    openGraph: {
      ...article,
      url,
      title: fullTitle,
      description,
      siteName,
      images,
      locale: "en_US",
    },
    twitter: {
      card: "summary_large_image",
      title: fullTitle,
      description,
      images,
    },
  };
}

export function structuredData(
  path: string,
  title: string,
  description: string,
  options: PageOptions = {},
) {
  return {
    "@context": "https://schema.org",
    "@type": options.article
      ? "BlogPosting"
      : path === "/"
        ? "WebSite"
        : path === "/about"
          ? "AboutPage"
          : "WebPage",
    "@id": absoluteUrl(path),
    url: absoluteUrl(path),
    name: title,
    description,
    inLanguage: "en",
    image: absoluteUrl("/social-card.png"),
    ...(options.article
      ? {
          headline: title,
          datePublished: options.date,
          keywords: options.tags,
          author: {
            "@type": "Organization",
            name: siteName,
            url: absoluteUrl("/about"),
          },
          mainEntityOfPage: absoluteUrl(path),
        }
      : {}),
  };
}

export function jsonLd(value: unknown) {
  return JSON.stringify(value)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}
