import type { Metadata } from "next";
import { env } from "@/lib/env";
import { BRAND_DESCRIPTOR, BRAND_NAME, COMPANY_NAME, COMPANY_URL } from "@/lib/site-config";
import type { ToolCategory, ToolDefinition } from "@/types/tool";

export const SITE_NAME = BRAND_NAME;
export const SITE_DESCRIPTION = "Free online tools for everyday tasks. They run in your browser, so nothing is uploaded.";

type JsonLdObject = Record<string, unknown>;

const SCHEMA_CATEGORY_BY_CATEGORY_ID: Readonly<Record<string, string>> = {
  developer: "DeveloperApplication",
};
const DEFAULT_SCHEMA_CATEGORY = "UtilitiesApplication";

export interface BreadcrumbEntry {
  name: string;
  path: string;
}

interface PageMetadataInput {
  description: string;
  keywords?: readonly string[];
  /**
   * True for routes with their own share picture files, such as tool pages. The site-wide
   * picture is then left out, because a picture named here would replace the route's own.
   */
  hasOwnShareImage?: boolean;
  /** When an article was last checked (YYYY-MM-DD). Only used with type "article". */
  modifiedTime?: string;
  path: string;
  title?: string;
  /** "article" for guides and other reading pages; everything else is a "website". */
  type?: "article" | "website";
}

/**
 * The site-wide share picture, drawn by app/opengraph-image.tsx and app/twitter-image.tsx, for
 * pages that have no picture of their own.
 */
const DEFAULT_SHARE_IMAGE = { alt: `${BRAND_NAME}: ${BRAND_DESCRIPTOR}`, height: 630, width: 1200 };

/**
 * Resolves a site-relative path to an absolute URL on the configured site origin.
 */
export function absoluteUrl(path: string): string {
  return new URL(path, env.NEXT_PUBLIC_SITE_URL).toString();
}

/**
 * Builds the metadata every page needs: canonical URL, Open Graph, and Twitter card values,
 * with the site-wide share picture for pages that have none of their own. Omit `title` to
 * inherit the site default title.
 */
export function buildPageMetadata({
  description,
  hasOwnShareImage = false,
  keywords,
  modifiedTime,
  path,
  title,
  type = "website",
}: PageMetadataInput): Metadata {
  // Shared links show this title without the browser's title template, so the brand is added here.
  const socialTitle = title ? `${title} | ${SITE_NAME}` : SITE_NAME;

  return {
    ...(title ? { title } : {}),
    description,
    ...(keywords ? { keywords: [...keywords] } : {}),
    alternates: { canonical: path },
    openGraph: {
      description,
      ...(hasOwnShareImage ? {} : { images: [{ ...DEFAULT_SHARE_IMAGE, url: "/opengraph-image" }] }),
      siteName: SITE_NAME,
      title: socialTitle,
      locale: "en_US",
      url: path,
      ...(type === "article" ? { type, ...(modifiedTime ? { modifiedTime } : {}) } : { type }),
    },
    twitter: {
      card: "summary_large_image",
      description,
      ...(hasOwnShareImage ? {} : { images: [{ ...DEFAULT_SHARE_IMAGE, url: "/twitter-image" }] }),
      title: socialTitle,
    },
  };
}

/** The identifier other entries use to point at the organization, so it is described once. */
function organizationId(): string {
  return `${absoluteUrl("/")}#organization`;
}

/**
 * Describes who is behind the site: QuicklySorted, a product of Wisemen Soft. The logo is a
 * square image large enough for search engines to show.
 */
export function organizationJsonLd(): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@id": organizationId(),
    "@type": "Organization",
    description: SITE_DESCRIPTION,
    logo: absoluteUrl("/apple-icon.png"),
    name: SITE_NAME,
    parentOrganization: { "@type": "Organization", name: COMPANY_NAME, url: COMPANY_URL },
    url: absoluteUrl("/"),
  };
}

/**
 * Describes the site itself for search engines, and links it to its organization.
 */
export function websiteJsonLd(): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    description: SITE_DESCRIPTION,
    inLanguage: "en",
    name: SITE_NAME,
    publisher: { "@id": organizationId() },
    url: absoluteUrl("/"),
  };
}

export interface FaqEntry {
  answer: string;
  question: string;
}

/**
 * Describes a list of questions and answers, enabling FAQ rich results.
 */
export function faqJsonLd(entries: readonly FaqEntry[]): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: entries.map((entry) => ({
      "@type": "Question",
      acceptedAnswer: { "@type": "Answer", text: entry.answer },
      name: entry.question,
    })),
  };
}

/**
 * Describes the page's position in the site hierarchy, enabling breadcrumb rich results.
 */
export function breadcrumbJsonLd(entries: readonly BreadcrumbEntry[]): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: entries.map((entry, index) => ({
      "@type": "ListItem",
      item: absoluteUrl(entry.path),
      name: entry.name,
      position: index + 1,
    })),
  };
}

/**
 * Describes a category page as an ordered list of the tools it contains.
 */
export function toolListJsonLd(
  category: ToolCategory,
  tools: readonly ToolDefinition[],
): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    itemListElement: tools.map((tool, index) => ({
      "@type": "ListItem",
      name: tool.name,
      position: index + 1,
      url: absoluteUrl(`/tools/${tool.slug}`),
    })),
    name: category.name,
    url: absoluteUrl(`/categories/${category.slug}`),
  };
}

/**
 * Describes an ordinary content page, with the date its content was last checked.
 */
export function webPageJsonLd({
  dateModified,
  description,
  name,
  path,
}: {
  dateModified: string;
  description: string;
  name: string;
  path: string;
}): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    dateModified,
    description,
    inLanguage: "en",
    name,
    publisher: { "@id": organizationId() },
    url: absoluteUrl(path),
  };
}

/**
 * Describes a guide as a technical article published by the site, with the date its facts were
 * last checked, so search engines can show how fresh it is.
 */
export function techArticleJsonLd({
  dateModified,
  description,
  headline,
  path,
}: {
  dateModified: string;
  description: string;
  headline: string;
  path: string;
}): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    author: { "@id": organizationId() },
    dateModified,
    description,
    headline,
    inLanguage: "en",
    mainEntityOfPage: absoluteUrl(path),
    publisher: { "@id": organizationId() },
  };
}

/**
 * Describes the categories hub as a collection page that lists every category.
 */
export function categoriesJsonLd(
  categories: readonly ToolCategory[],
  description: string,
): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    description,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: categories.map((category, index) => ({
        "@type": "ListItem",
        name: category.name,
        position: index + 1,
        url: absoluteUrl(`/categories/${category.slug}`),
      })),
    },
    name: "All categories",
    url: absoluteUrl("/categories"),
  };
}

/**
 * Describes a tool as a free web application.
 */
export function toolJsonLd(tool: ToolDefinition): JsonLdObject {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    applicationCategory:
      SCHEMA_CATEGORY_BY_CATEGORY_ID[tool.categoryId] ?? DEFAULT_SCHEMA_CATEGORY,
    browserRequirements: "Requires a modern web browser with JavaScript enabled",
    dateModified: tool.updatedAt,
    description: tool.description,
    inLanguage: "en",
    isAccessibleForFree: true,
    name: tool.name,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    operatingSystem: "Any",
    publisher: { "@id": organizationId() },
    url: absoluteUrl(`/tools/${tool.slug}`),
  };
}
