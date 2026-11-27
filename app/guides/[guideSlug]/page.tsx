import { Box, Button, Container, Link, Stack, Typography } from "@mui/material";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { GuideBody } from "@/components/guides/guide-body";
import { PageFrame } from "@/components/layout/page-frame";
import { JsonLd } from "@/components/seo/json-ld";
import { FaqAccordion } from "@/components/ui/faq-accordion";
import { NextLink } from "@/components/ui/next-link";
import { homeCrumb, PageTitle } from "@/components/ui/page-title";
import { RelatedToolLinks } from "@/components/ui/related-tool-links";
import { formatIsoDate } from "@/lib/format-iso-date";
import { getGuideBySlug, getGuides, getMoreGuides, guidePath } from "@/lib/guides/guides";
import { breadcrumbJsonLd, buildPageMetadata, faqJsonLd, organizationJsonLd, techArticleJsonLd } from "@/lib/seo";
import { getToolBySlug } from "@/lib/tools/tool-registry";
import type { ToolDefinition } from "@/types/tool";

interface GuidePageProps {
  params: Promise<{ guideSlug: string }>;
}

/**
 * Prebuilds every guide.
 */
export function generateStaticParams(): Array<{ guideSlug: string }> {
  return getGuides().map((guide) => ({ guideSlug: guide.slug }));
}

/**
 * Uses the guide's own title and description in search results.
 */
export async function generateMetadata({ params }: GuidePageProps): Promise<Metadata> {
  const guide = getGuideBySlug((await params).guideSlug);

  return guide ? buildPageMetadata({
        description: guide.metaDescription,
        modifiedTime: guide.updatedAt,
        path: guidePath(guide),
        title: guide.seoTitle,
        type: "article",
      }) : {};
}

/**
 * A reference guide: the sections, a link to the paired tool and to other tools that help,
 * questions, the sources the facts were checked against with the date they were checked, and
 * links to the other guides.
 */
export default async function GuidePage({ params }: GuidePageProps): Promise<ReactNode> {
  const guide = getGuideBySlug((await params).guideSlug);
  const tool = guide ? getToolBySlug(guide.toolSlug) : undefined;

  if (!guide || !tool) {
    notFound();
  }

  const path = guidePath(guide);
  const relatedTools = guide.relatedTools
    .map((slug) => getToolBySlug(slug))
    .filter((related): related is ToolDefinition => related?.status === "available");

  return (
    <PageFrame>
      <JsonLd
        data={[
          organizationJsonLd(),
          techArticleJsonLd({ dateModified: guide.updatedAt, description: guide.metaDescription, headline: guide.name, path }),
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Guides", path: "/guides" },
            { name: guide.name, path },
          ]),
          faqJsonLd(guide.faqs),
        ]}
      />
      <Container maxWidth="md" sx={{ py: { xs: 4, md: 6 } }}>
        <Stack sx={{ gap: { xs: 4, md: 5 } }}>
          <PageTitle
            breadcrumbs={[{ ...homeCrumb }, { href: "/guides", label: "Guides" }, { label: guide.name }]}
            description={guide.intro}
            title={guide.name}
          />
          <Typography color="text.secondary" sx={{ fontSize: "0.9rem", mt: { xs: -2, md: -3 } }}>
            Checked against the sources below on <time dateTime={guide.updatedAt}>{formatIsoDate(guide.updatedAt)}</time>.
          </Typography>

          <GuideBody sections={guide.sections} />

          <Stack
            sx={{
              alignItems: { sm: "center" },
              bgcolor: "action.hover",
              border: "1px solid",
              borderColor: "divider",
              borderRadius: 2,
              flexDirection: { sm: "row", xs: "column" },
              gap: 2,
              justifyContent: "space-between",
              p: 3,
            }}
          >
            <Box>
              <Typography component="h2" variant="h5">
                {tool.name}
              </Typography>
              <Typography color="text.secondary" sx={{ mt: 0.5 }}>
                {tool.shortDescription}
              </Typography>
            </Box>
            <Button component={NextLink} href={`/tools/${tool.slug}`} sx={{ flexShrink: 0 }} variant="contained">
              {guide.toolAction}
            </Button>
          </Stack>
          <Box sx={{ mt: { xs: -2, md: -3 } }}>
            <RelatedToolLinks headingId="guide-related-tools" tools={relatedTools} />
          </Box>

          <Box aria-labelledby="guide-faq" component="section">
            <Typography component="h2" id="guide-faq" variant="h4">
              Questions
            </Typography>
            <Box sx={{ mt: 2.5 }}>
              <FaqAccordion items={guide.faqs.map((entry, index) => ({ ...entry, id: `guide-faq-${index + 1}` }))} />
            </Box>
          </Box>

          <Box aria-labelledby="guide-sources" component="section">
            <Typography component="h2" id="guide-sources" variant="h5">
              Sources
            </Typography>
            <Box component="ul" sx={{ display: "grid", gap: 0.75, lineHeight: 1.6, mt: 1.5, pl: 3 }}>
              {guide.sources.map((source) => (
                <li key={source.url}>
                  <Link href={source.url} rel="noopener" underline="always">
                    {source.label}
                  </Link>
                </li>
              ))}
            </Box>
          </Box>

          <Box aria-labelledby="guide-more" component="nav">
            <Typography component="h2" id="guide-more" variant="h5">
              More guides
            </Typography>
            <Box component="ul" sx={{ display: "grid", gap: 1.25, listStyle: "none", m: 0, mt: 1.5, p: 0 }}>
              {getMoreGuides(guide).map((other) => (
                <li key={other.slug}>
                  <Link component={NextLink} href={guidePath(other)} sx={{ fontWeight: 600 }} underline="hover">
                    {other.name}
                  </Link>
                  <Typography color="text.secondary" sx={{ fontSize: "0.9rem", lineHeight: 1.6 }}>
                    {other.metaDescription}
                  </Typography>
                </li>
              ))}
            </Box>
            <Link component={NextLink} href="/guides" sx={{ display: "inline-block", mt: 2 }} underline="always">
              All guides and references
            </Link>
          </Box>
        </Stack>
      </Container>
    </PageFrame>
  );
}
