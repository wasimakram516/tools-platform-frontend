import { render, screen, within } from "@testing-library/react";
import type { PropsWithChildren, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import CategoryPage, {
  generateMetadata as generateCategoryMetadata,
  generateStaticParams as generateCategoryParams,
} from "@/app/categories/[categorySlug]/page";
import CategoriesPage, { metadata as categoriesMetadata } from "@/app/categories/page";
import ToolPage, {
  generateMetadata as generateToolMetadata,
  generateStaticParams as generateToolParams,
} from "@/app/tools/[toolSlug]/page";
import { AppThemeProvider } from "@/components/providers/app-theme-provider";
import { getCategoryContent } from "@/lib/tools/category-content";
import { getToolContent } from "@/lib/tools/tool-content";
import { RouteError } from "@/components/states/route-error";
import {
  getAvailableToolCategories,
  getToolCategories,
  getTools,
  getToolsByCategory,
} from "@/lib/tools/tool-registry";

vi.mock("@mui/material-nextjs/v16-appRouter", () => ({
  AppRouterCacheProvider: ({ children }: PropsWithChildren) => children,
}));

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
}));

/**
 * Renders route output with the production Material UI theme.
 */
function renderRoute(component: ReactNode): void {
  render(<AppThemeProvider>{component}</AppThemeProvider>);
}

describe("registry-backed routes", () => {
  it("renders the complete initial developer tool category", async () => {
    const page = await CategoryPage({
      params: Promise.resolve({ categorySlug: "developer-tools" }),
    });

    renderRoute(page);

    expect(screen.getByRole("heading", { name: "Developer tools" })).toBeInTheDocument();
    // Only the page body: the footer also links to popular tools, on purpose.
    const toolLinks = within(screen.getByRole("main"))
      .getAllByRole("link")
      .filter((link) => link.getAttribute("href")?.startsWith("/tools/"));

    expect(toolLinks).toHaveLength(getToolsByCategory("developer").length);
    expect(screen.queryByText("Planned")).not.toBeInTheDocument();
  });

  it("explains a category and answers its questions, with FAQ structured data", async () => {
    const page = await CategoryPage({ params: Promise.resolve({ categorySlug: "web-and-seo-tools" }) });
    const content = getCategoryContent("seo");

    const { container } = render(<AppThemeProvider>{page}</AppThemeProvider>);

    // Only the first letter is lowered, so the abbreviation keeps its capitals.
    expect(screen.getByRole("heading", { level: 2, name: "About these web and SEO tools" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Questions about web and SEO tools" })).toBeInTheDocument();
    expect(screen.getByText(content?.faqs[0]?.question ?? "")).toBeInTheDocument();

    const faqData = Array.from(container.querySelectorAll('script[type="application/ld+json"]'))
      .flatMap((script) => JSON.parse(script.textContent ?? "[]") as { "@type": string; mainEntity?: unknown[] }[])
      .find((entry) => entry["@type"] === "FAQPage");

    expect(faqData?.mainEntity).toHaveLength(content?.faqs.length ?? -1);
  });

  it("links a category to a deeper reference when it has one", async () => {
    const page = await CategoryPage({ params: Promise.resolve({ categorySlug: "text-tools" }) });

    renderRoute(page);

    expect(screen.getByRole("link", { name: "Character limits for social posts and search results" })).toHaveAttribute("href", "/character-limits");
  });

  it("renders the categories hub with live and planned categories", () => {
    renderRoute(<CategoriesPage />);

    expect(screen.getByRole("heading", { level: 1, name: "All categories" })).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("link")
        .some((link) => link.getAttribute("href") === "/categories/developer-tools"),
    ).toBe(true);
    expect(screen.queryAllByText("Coming soon")).toHaveLength(
      getToolCategories().filter((category) => category.status === "planned").length,
    );
    expect(screen.getAllByText(/^\d+ tools$/)).toHaveLength(getAvailableToolCategories().length);
  });

  it("does not render a page for a planned category", async () => {
    const planned = getToolCategories().find((category) => category.status === "planned");

    // Once every category is live there is nothing planned left to check.
    if (!planned) {
      return;
    }

    await expect(
      CategoryPage({ params: Promise.resolve({ categorySlug: planned.slug }) }),
    ).rejects.toThrow("NEXT_NOT_FOUND");
  });

  it("renders the JSON tool inside the reusable tool shell", async () => {
    const page = await ToolPage({
      params: Promise.resolve({ toolSlug: "json-formatter" }),
    });

    renderRoute(page);

    expect(screen.getByRole("heading", { name: "JSON Formatter" })).toBeInTheDocument();
    expect(await screen.findByLabelText("JSON formatter workspace", {}, { timeout: 15_000 })).toBeInTheDocument();
    expect(screen.getByText("On this device · background worker")).toBeInTheDocument();
  });

  it.each([
    ["jwt-decoder", ["/guides/jwt-claims"]],
    ["unix-timestamp-converter", ["/guides/excel-date-serial-numbers", "/guides/jwt-claims"]],
    ["sha256-hash-generator", ["/guides/sha-1-vs-sha-256-vs-sha-512"]],
  ])("links %s to the guides about it", async (toolSlug, hrefs) => {
    const page = await ToolPage({ params: Promise.resolve({ toolSlug }) });

    renderRoute(page);

    const links = within(screen.getByRole("navigation", { name: "Guides" })).getAllByRole("link");

    expect(links.map((link) => link.getAttribute("href"))).toEqual(hrefs);
  });

  it("shows no guides line on a tool no guide covers", async () => {
    const page = await ToolPage({ params: Promise.resolve({ toolSlug: "bmi-calculator" }) });

    renderRoute(page);

    expect(screen.queryByRole("navigation", { name: "Guides" })).not.toBeInTheDocument();
  });

  it("shows when a tool page was last updated, as a machine readable date", async () => {
    const page = await ToolPage({
      params: Promise.resolve({ toolSlug: "json-formatter" }),
    });

    renderRoute(page);

    const updated = screen.getByText(/^Last updated/);
    const time = within(updated).getByText(/\d{4}$/);

    expect(time.tagName).toBe("TIME");
    expect(time).toHaveAttribute("datetime", expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/));
  });

  it("gives the categories hub a description that fits in search results, and structured data", () => {
    const { container } = render(
      <AppThemeProvider>
        <CategoriesPage />
      </AppThemeProvider>,
    );
    const description = String(categoriesMetadata.description);
    const types = Array.from(container.querySelectorAll('script[type="application/ld+json"]')).flatMap((script) => {
      const data = JSON.parse(script.textContent ?? "[]") as { "@type": string } | { "@type": string }[];

      return (Array.isArray(data) ? data : [data]).map((entry) => entry["@type"]);
    });

    expect(description.length).toBeGreaterThanOrEqual(80);
    expect(description.length).toBeLessThanOrEqual(165);
    expect(types).toEqual(expect.arrayContaining(["CollectionPage", "BreadcrumbList"]));
  });

  it("renders the Base64 tool inside the reusable tool shell", async () => {
    const page = await ToolPage({
      params: Promise.resolve({ toolSlug: "base64-encoder-decoder" }),
    });

    renderRoute(page);

    expect(screen.getByRole("heading", { name: "Base64 Encoder and Decoder" })).toBeInTheDocument();
    expect(await screen.findByLabelText("Base64 encoder and decoder workspace", {}, { timeout: 15_000 })).toBeInTheDocument();
  });

  it("renders the URL tool inside the reusable tool shell", async () => {
    const page = await ToolPage({
      params: Promise.resolve({ toolSlug: "url-encoder-decoder" }),
    });

    renderRoute(page);

    expect(screen.getByRole("heading", { name: "URL Encoder and Decoder" })).toBeInTheDocument();
    expect(await screen.findByLabelText("URL encoder and decoder workspace", {}, { timeout: 15_000 })).toBeInTheDocument();
  });

  it("renders the UUID tool inside the reusable tool shell", async () => {
    const page = await ToolPage({
      params: Promise.resolve({ toolSlug: "uuid-generator" }),
    });

    renderRoute(page);

    expect(screen.getByRole("heading", { name: "UUID Generator" })).toBeInTheDocument();
    expect(await screen.findByLabelText("UUID generator workspace", {}, { timeout: 15_000 })).toBeInTheDocument();
  });

  it("renders the date and time category with every one of its tools", async () => {
    const page = await CategoryPage({
      params: Promise.resolve({ categorySlug: "date-and-time-tools" }),
    });

    renderRoute(page);

    expect(screen.getByRole("heading", { level: 1, name: "Date and time tools" })).toBeInTheDocument();
    // Only the page body: the footer also links to popular tools, on purpose.
    const toolLinks = within(screen.getByRole("main"))
      .getAllByRole("link")
      .filter((link) => link.getAttribute("href")?.startsWith("/tools/"));

    expect(toolLinks).toHaveLength(getToolsByCategory("datetime").length);
    expect(toolLinks.length).toBeGreaterThan(0);
  });

  it("renders the age calculator inside the reusable tool shell", async () => {
    const page = await ToolPage({
      params: Promise.resolve({ toolSlug: "age-calculator" }),
    });

    renderRoute(page);

    expect(screen.getByRole("heading", { level: 1, name: "Age Calculator" })).toBeInTheDocument();
    expect(await screen.findByLabelText("Age calculator workspace", {}, { timeout: 15_000 })).toBeInTheDocument();
  });

  it("renders the JWT tool inside the reusable tool shell", async () => {
    const page = await ToolPage({
      params: Promise.resolve({ toolSlug: "jwt-decoder" }),
    });

    renderRoute(page);

    expect(screen.getByRole("heading", { name: "JWT Decoder" })).toBeInTheDocument();
    expect(await screen.findByLabelText("JWT decoder workspace", {}, { timeout: 15_000 })).toBeInTheDocument();
  });

  it("generates route params and metadata from the registry", async () => {
    expect(generateCategoryParams()).toEqual(
      getAvailableToolCategories().map((category) => ({ categorySlug: category.slug })),
    );
    expect(generateToolParams()).toEqual(
      getTools()
        .filter((tool) => tool.status === "available")
        .map((tool) => ({ toolSlug: tool.slug })),
    );
    await expect(
      generateCategoryMetadata({
        params: Promise.resolve({ categorySlug: "developer-tools" }),
      }),
    ).resolves.toMatchObject({ title: getCategoryContent("developer")?.seoTitle });
    await expect(
      generateToolMetadata({
        params: Promise.resolve({ toolSlug: "json-formatter" }),
      }),
    ).resolves.toMatchObject({ title: getToolContent("DEV-01")?.seoTitle });

    // Each tool draws its own share picture, so its metadata must not name the site-wide one.
    const toolMetadata = await generateToolMetadata({ params: Promise.resolve({ toolSlug: "json-formatter" }) });

    expect(toolMetadata.openGraph).not.toHaveProperty("images");
  });

  it("renders a reusable recovery state", async () => {
    const reset = vi.fn();
    const user = (await import("@testing-library/user-event")).default.setup();

    renderRoute(<RouteError reset={reset} />);

    expect(screen.getAllByRole("main")).toHaveLength(1);
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(reset).toHaveBeenCalledOnce();
  });
});
