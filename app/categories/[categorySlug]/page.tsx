import { Container, Stack } from "@mui/material";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { CategoryGuide } from "@/components/categories/category-guide";
import { PageFrame } from "@/components/layout/page-frame";
import { JsonLd } from "@/components/seo/json-ld";
import { CardGrid } from "@/components/ui/card-grid";
import { HiddenHeading } from "@/components/ui/hidden-heading";
import { categoriesCrumb, homeCrumb, PageTitle } from "@/components/ui/page-title";
import { ToolCard } from "@/components/ui/tool-card";
import { ToolIcon } from "@/components/ui/tool-icon";
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd, toolListJsonLd } from "@/lib/seo";
import { getCategoryContent } from "@/lib/tools/category-content";
import {
  getAvailableToolCategories,
  getToolCategoryBySlug,
  getToolsByCategory,
} from "@/lib/tools/tool-registry";

interface CategoryPageProps {
  params: Promise<{ categorySlug: string }>;
}

/**
 * Lowers only the first letter, so a name reads naturally mid-sentence and "SEO" stays upper case.
 */
function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/**
 * Prebuilds every category that has tools; planned categories appear only on the hub.
 */
export function generateStaticParams(): Array<{ categorySlug: string }> {
  return getAvailableToolCategories().map((category) => ({ categorySlug: category.slug }));
}

/**
 * Creates category-specific search metadata from the central registry.
 */
export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { categorySlug } = await params;
  const category = getToolCategoryBySlug(categorySlug);
  const content = category ? getCategoryContent(category.id) : undefined;

  return category
    ? buildPageMetadata({
        description: content?.metaDescription ?? category.description,
        path: `/categories/${category.slug}`,
        title: content?.seoTitle ?? category.name,
      })
    : {};
}

/**
 * Renders one registry-backed tool category.
 */
export default async function CategoryPage({ params }: CategoryPageProps): Promise<ReactNode> {
  const { categorySlug } = await params;
  const category = getToolCategoryBySlug(categorySlug);

  if (!category || category.status !== "available") {
    notFound();
  }

  const tools = getToolsByCategory(category.id);
  const content = getCategoryContent(category.id);

  return (
    <PageFrame>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Categories", path: "/categories" },
            { name: category.name, path: `/categories/${category.slug}` },
          ]),
          toolListJsonLd(category, tools),
          ...(content ? [faqJsonLd(content.faqs)] : []),
        ]}
      />
      <Container maxWidth="xl" sx={{ py: { xs: 5, md: 7 } }}>
        <Stack sx={{ gap: { xs: 4, md: 5 } }}>
          <PageTitle
            breadcrumbs={[
              homeCrumb,
              { ...categoriesCrumb, href: "/categories" },
              { icon: <ToolIcon name={category.icon} sx={{ fontSize: 18 }} />, label: category.name },
            ]}
            description={content?.intro ?? category.description}
            icon={category.icon}
            title={category.name}
          />
          <HiddenHeading>{`Tools in ${category.name}`}</HiddenHeading>
          <CardGrid label={`${category.name} catalog`} preset="catalog">
            {tools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </CardGrid>
          {content ? <CategoryGuide categoryName={lowerFirst(category.name)} content={content} /> : null}
        </Stack>
      </Container>
    </PageFrame>
  );
}
