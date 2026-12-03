// @vitest-environment node
import { describe, expect, it } from "vitest";
import { CATEGORY_CONTENT } from "@/lib/tools/category-content";
import { guidePath, getGuides } from "@/lib/guides/guides";
import { getAvailableToolCategories, getTools } from "@/lib/tools/tool-registry";

describe("category content", () => {
  it("covers every available category, and only those", () => {
    expect(Object.keys(CATEGORY_CONTENT).sort()).toEqual(
      getAvailableToolCategories()
        .map((category) => category.id)
        .sort(),
    );
  });

  it("has an intro and a description of a sensible length for each", () => {
    for (const [id, content] of Object.entries(CATEGORY_CONTENT)) {
      expect(content.intro.length, `${id} intro`).toBeGreaterThanOrEqual(80);
      expect(content.metaDescription.length, `${id} description`).toBeGreaterThanOrEqual(80);
      expect(content.metaDescription.length, `${id} description`).toBeLessThanOrEqual(165);
    }
  });

  it("has a title that fits in search results, an about section, and 3 to 5 questions", () => {
    for (const [id, content] of Object.entries(CATEGORY_CONTENT)) {
      const aboutWords = content.about.join(" ").split(/\s+/).length;

      expect(content.seoTitle.length + " | QuicklySorted".length, `${id} title`).toBeLessThanOrEqual(62);
      expect(aboutWords, `${id} about`).toBeGreaterThanOrEqual(80);
      expect(aboutWords, `${id} about`).toBeLessThanOrEqual(250);
      expect(content.faqs.length, `${id} faqs`).toBeGreaterThanOrEqual(3);
      expect(content.faqs.length, `${id} faqs`).toBeLessThanOrEqual(5);

      for (const faq of content.faqs) {
        expect(faq.question.endsWith("?"), `${id}: ${faq.question}`).toBe(true);
        expect(faq.answer.length, `${id}: ${faq.question}`).toBeLessThanOrEqual(420);
      }
    }
  });

  it("gives every category its own title, and links only to pages that exist", () => {
    const entries = Object.values(CATEGORY_CONTENT);
    const guidePaths = getGuides().map((guide) => guidePath(guide));

    expect(new Set(entries.map((content) => content.seoTitle)).size).toBe(entries.length);

    for (const content of entries) {
      if (content.seeAlso) {
        expect([...guidePaths, "/character-limits"]).toContain(content.seeAlso.href);
      }
    }
  });

  it("names the tools it mentions by their real names", () => {
    const text = JSON.stringify(CATEGORY_CONTENT);
    const names = new Set(getTools().map((tool) => tool.name));

    for (const mention of text.matchAll(/the ((?:[A-Z][\w-]*\s?)+(?:Calculator|Converter|Generator|Decoder|Counter|Picker))/g)) {
      expect(names, mention[1]).toContain(mention[1]?.trim());
    }
  });

  it("does not describe tools that do not exist yet", () => {
    const text = JSON.stringify(CATEGORY_CONTENT).toLowerCase();

    for (const promise of ["business day", "time zone difference", "keyword density", "backlink", "rank tracker", "site audit"]) {
      expect(text, promise).not.toContain(promise);
    }
  });
});
