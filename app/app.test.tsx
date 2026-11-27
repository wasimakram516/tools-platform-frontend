import { fireEvent, render, screen, within } from "@testing-library/react";
import type { PropsWithChildren, ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import { AppThemeProvider } from "@/components/providers/app-theme-provider";
import { FAQ_VISIBLE_COUNT } from "@/components/home/faq-section";
import { getGuides, guidePath } from "@/lib/guides/guides";
import { FAQ_ITEMS } from "@/lib/home-content";
import { CONTACT_URL } from "@/lib/site-config";
import ErrorPage from "./error";
import NotFound, { metadata as notFoundMetadata } from "./not-found";
import HomePage, { generateMetadata as generateHomeMetadata } from "./page";

// Rendering the whole home page in jsdom is heavy, so these tests get more time than the default.
vi.setConfig({ testTimeout: 120_000 });

vi.mock("@mui/material-nextjs/v16-appRouter", () => ({
  AppRouterCacheProvider: ({ children }: PropsWithChildren) => children,
}));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

/**
 * Renders a component with the application theme used in production.
 */
function renderWithTheme(component: ReactNode): void {
  render(<AppThemeProvider>{component}</AppThemeProvider>);
}

/**
 * The question buttons in the FAQ, leaving out the "Show more" button.
 */
function questionButtons(faq: HTMLElement): HTMLElement[] {
  return within(faq)
    .getAllByRole("button")
    .filter((button) => button.getAttribute("aria-controls")?.startsWith("faq-") && button.id.endsWith("-header"));
}

describe("application foundation", () => {
  it("renders the platform promise and pillars", () => {
    renderWithTheme(<HomePage />);

    expect(screen.getByRole("heading", { level: 1, name: "Free online tools that run in your browser" })).toBeInTheDocument();
    // The slogan sits under the h1 as text. The footer repeats it, so there are two.
    expect(screen.getAllByText(/get it quick\./i).length).toBeGreaterThan(0);
    expect(screen.getByText(/every tool shows how it handles your data/i)).toBeInTheDocument();
    const browse = screen.getByRole("region", { name: "Browse by category" });

    expect(within(browse).getByRole("link", { name: /all categories/i })).toHaveAttribute("href", "/categories");
  });

  it("explains what the site is, who it is for, why to use it, and answers common questions", () => {
    renderWithTheme(<HomePage />);

    for (const name of [
      "What is QuicklySorted?",
      "What people use it for",
      "Why use QuicklySorted?",
      "Frequently asked questions",
      "Missing a tool?",
    ]) {
      expect(screen.getAllByRole("heading", { name }).length).toBeGreaterThan(0);
    }

    const faq = screen.getByRole("region", { name: "Frequently asked questions" });

    expect(questionButtons(faq)).toHaveLength(FAQ_VISIBLE_COUNT);

    fireEvent.click(within(faq).getByRole("button", { name: `Show more questions (${FAQ_ITEMS.length - FAQ_VISIBLE_COUNT})` }));

    expect(questionButtons(faq)).toHaveLength(FAQ_ITEMS.length);
    expect(within(faq).getByRole("link", { name: "Ask us a question" })).toHaveAttribute("href", CONTACT_URL);
    expect(screen.getByRole("link", { name: "Suggest a tool on wisemensoft.com" })).toHaveAttribute("href", CONTACT_URL);
  });

  it("opens one answer at a time in the FAQ", () => {
    renderWithTheme(<HomePage />);

    const faq = screen.getByRole("region", { name: "Frequently asked questions" });
    const questions = questionButtons(faq);

    expect(questions.every((question) => question.getAttribute("aria-expanded") === "false")).toBe(true);

    fireEvent.click(questions[0] as HTMLElement);
    expect(questions[0]).toHaveAttribute("aria-expanded", "true");

    fireEvent.click(questions[1] as HTMLElement);
    expect(questions[1]).toHaveAttribute("aria-expanded", "true");
    expect(questions[0]).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(questions[1] as HTMLElement);
    expect(questions[1]).toHaveAttribute("aria-expanded", "false");
  });

  it("puts structured data for the site and its FAQ in the page", () => {
    const { container } = render(
      <AppThemeProvider>
        <HomePage />
      </AppThemeProvider>,
    );
    const scripts = Array.from(container.querySelectorAll('script[type="application/ld+json"]'));
    const data = scripts.flatMap((script) => JSON.parse(script.textContent ?? "[]") as { "@type": string }[]);

    expect(data.map((entry) => entry["@type"])).toEqual(expect.arrayContaining(["Organization", "WebSite", "FAQPage"]));
  });

  it("renders the not-found state", () => {
    renderWithTheme(<NotFound />);

    expect(screen.getByRole("heading", { name: /page not found/i })).toBeInTheDocument();
    expect(notFoundMetadata.title).toBe("Page not found");
    expect(notFoundMetadata.robots).toMatchObject({ index: false });
  });

  it("allows retrying after a route error", () => {
    const reset = vi.fn();
    renderWithTheme(<ErrorPage error={new Error("test failure")} reset={reset} />);

    fireEvent.click(screen.getByRole("button", { name: /try again/i }));
    expect(reset).toHaveBeenCalledOnce();
  });
});

describe("home page description", () => {
  it("fits in a search result without being cut off", () => {
    const description = String(generateHomeMetadata().description);

    expect(description.length).toBeGreaterThanOrEqual(80);
    expect(description.length).toBeLessThanOrEqual(165);
  });
});

describe("home page search", () => {
  it("has a search box under the headline that finds tools as you type", () => {
    renderWithTheme(<HomePage />);

    const box = screen.getByRole("combobox", { name: "Search all tools" });

    expect(box).toBeInTheDocument();
    expect(screen.queryAllByRole("option")).toHaveLength(0);

    fireEvent.focus(box);
    expect(screen.getAllByRole("option").length).toBeGreaterThan(0);

    fireEvent.change(box, { target: { value: "make my photo smaller" } });

    expect(screen.getAllByRole("option")[0]).toHaveAttribute("href", "/tools/image-compressor-converter");
  });
});

describe("home page guides", () => {
  it("links to every guide and to the guides page", () => {
    renderWithTheme(<HomePage />);

    const section = within(screen.getByRole("region", { name: "Guides" }));

    for (const guide of getGuides()) {
      expect(section.getByRole("link", { name: new RegExp(`^${guide.name}`) })).toHaveAttribute("href", guidePath(guide));
    }

    expect(section.getByRole("link", { name: "All guides" })).toHaveAttribute("href", "/guides");
  });

  it("finds guides from the search box too", () => {
    renderWithTheme(<HomePage />);

    const box = screen.getByRole("combobox", { name: "Search all tools" });

    fireEvent.focus(box);
    fireEvent.change(box, { target: { value: "regex cheat sheet" } });

    expect(screen.getByRole("option", { name: /^Guide: JavaScript regex cheat sheet/ })).toHaveAttribute("href", "/guides/javascript-regex-cheat-sheet");
  });
});
