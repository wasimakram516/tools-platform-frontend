import { render, screen, within } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { describe, expect, it, vi } from "vitest";
import { AppThemeProvider } from "@/components/providers/app-theme-provider";
import { SiteFooter } from "@/components/layout/site-footer";
import { ABOUT_SEO_TITLE } from "@/lib/about-content";
import { getAvailableToolCategories, getTools } from "@/lib/tools/tool-registry";
import { metadata as aboutMetadata } from "./about/page";
import AllToolsPage, { metadata } from "./tools/page";

vi.mock("@mui/material-nextjs/v16-appRouter", () => ({
  AppRouterCacheProvider: ({ children }: PropsWithChildren) => children,
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

describe("all tools page", () => {
  it("fits in search results", () => {
    expect(String(metadata.title).length + " | QuicklySorted".length).toBeLessThanOrEqual(62);
    expect(String(metadata.description).length).toBeGreaterThanOrEqual(80);
    expect(String(metadata.description).length).toBeLessThanOrEqual(155);
    expect(metadata.alternates?.canonical).toBe("/tools");
  });

  it("links every live tool and shortcut page once, and every category", () => {
    render(
      <AppThemeProvider>
        <AllToolsPage />
      </AppThemeProvider>,
    );

    const main = within(screen.getByRole("main"));
    const toolHrefs = main
      .getAllByRole("link")
      .map((link) => link.getAttribute("href") ?? "")
      .filter((href) => href.startsWith("/tools/"));
    const live = getTools().filter((tool) => tool.status === "available");

    expect(toolHrefs.sort()).toEqual(live.map((tool) => `/tools/${tool.slug}`).sort());

    for (const category of getAvailableToolCategories()) {
      expect(main.getByRole("link", { name: category.name })).toHaveAttribute("href", `/categories/${category.slug}`);
    }

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("is linked from the footer of every page", () => {
    render(
      <AppThemeProvider>
        <SiteFooter />
      </AppThemeProvider>,
    );

    expect(screen.getByRole("link", { name: "All tools" })).toHaveAttribute("href", "/tools");
  });
});

describe("about page title", () => {
  it("does not repeat the brand in the browser tab", () => {
    expect(aboutMetadata.title).toBe(ABOUT_SEO_TITLE);
    expect(ABOUT_SEO_TITLE.length + " | QuicklySorted".length).toBeLessThanOrEqual(62);
  });
});
