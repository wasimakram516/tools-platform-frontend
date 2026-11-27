import { Box, Container, Link, Stack, Typography } from "@mui/material";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { PageFrame } from "@/components/layout/page-frame";
import { JsonLd } from "@/components/seo/json-ld";
import { NextLink } from "@/components/ui/next-link";
import { homeCrumb, PageTitle } from "@/components/ui/page-title";
import { ToolIcon } from "@/components/ui/tool-icon";
import { breadcrumbJsonLd, buildPageMetadata, webPageJsonLd } from "@/lib/seo";
import { getAvailableToolCategories, getBaseToolsByCategory, getTools, getToolVariants } from "@/lib/tools/tool-registry";

const PATH = "/tools";
const TITLE = "All Free Online Tools: The Full List";
/** How many pages a visitor can open, counting each shortcut page, for the description. */
const PAGE_COUNT = getTools().filter((tool) => tool.status === "available").length;
const DESCRIPTION = `Every QuicklySorted tool on one page: ${PAGE_COUNT} free tools for code, images, text, dates, and sums. They run in your browser, with no signup.`;

export const metadata: Metadata = buildPageMetadata({ description: DESCRIPTION, path: PATH, title: TITLE });

/**
 * Every tool and shortcut page, grouped by category, as a plain list of links. It gives each
 * tool a link from a page that the footer of every page links to, so no tool sits deep in the
 * site. A list instead of cards keeps the page light.
 */
export default function AllToolsPage(): ReactNode {
  const groups = getAvailableToolCategories()
    .map((category) => ({ category, tools: getBaseToolsByCategory(category.id) }))
    .filter((group) => group.tools.length > 0);
  const lastUpdated = getTools().map((tool) => tool.updatedAt).sort().at(-1) ?? "";

  return (
    <PageFrame>
      <JsonLd
        data={[
          { ...webPageJsonLd({ dateModified: lastUpdated, description: DESCRIPTION, name: "All tools", path: PATH }), "@type": "CollectionPage" },
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "All tools", path: PATH },
          ]),
        ]}
      />
      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 6 } }}>
        <Stack sx={{ gap: { xs: 4, md: 5 } }}>
          <PageTitle
            breadcrumbs={[{ ...homeCrumb }, { label: "All tools" }]}
            description="Every tool on the site, by category. Shortcuts are pages set up for one common job with the tool above them, such as PNG to JPG."
            title="All tools"
          />
          {groups.map(({ category, tools }) => (
            <Box aria-labelledby={`all-tools-${category.slug}`} component="section" key={category.id}>
              <Typography component="h2" id={`all-tools-${category.slug}`} sx={{ alignItems: "center", display: "flex", gap: 1 }} variant="h4">
                <ToolIcon name={category.icon} sx={{ color: "primary.main" }} />
                <Link component={NextLink} href={`/categories/${category.slug}`} underline="hover">
                  {category.name}
                </Link>
              </Typography>
              <Box component="ul" sx={{ display: "grid", gap: 2, gridTemplateColumns: { md: "1fr 1fr", xs: "minmax(0, 1fr)" }, listStyle: "none", m: 0, mt: 2, p: 0 }}>
                {tools.map((tool) => {
                  const shortcuts = getToolVariants(tool.id);

                  return (
                    <li key={tool.id}>
                      <Link component={NextLink} href={`/tools/${tool.slug}`} sx={{ fontWeight: 700 }} underline="hover">
                        {tool.name}
                      </Link>
                      <Typography color="text.secondary" sx={{ fontSize: "0.92rem", lineHeight: 1.55 }}>
                        {tool.shortDescription}
                      </Typography>
                      {shortcuts.length > 0 ? (
                        <Typography color="text.secondary" component="p" sx={{ fontSize: "0.88rem", lineHeight: 1.7, mt: 0.5 }}>
                          Shortcuts:{" "}
                          {shortcuts.map((shortcut, index) => (
                            <span key={shortcut.id}>
                              {index > 0 ? ", " : null}
                              <Link component={NextLink} href={`/tools/${shortcut.slug}`} underline="always">
                                {shortcut.name}
                              </Link>
                            </span>
                          ))}
                        </Typography>
                      ) : null}
                    </li>
                  );
                })}
              </Box>
            </Box>
          ))}
        </Stack>
      </Container>
    </PageFrame>
  );
}
