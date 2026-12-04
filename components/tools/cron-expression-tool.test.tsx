import { fireEvent, render, screen, within } from "@testing-library/react";
import type { PropsWithChildren } from "react";
import { describe, expect, it, vi } from "vitest";
import { AppThemeProvider } from "@/components/providers/app-theme-provider";
import { CronExpressionTool } from "@/components/tools/cron-expression-tool";

vi.mock("@mui/material-nextjs/v16-appRouter", () => ({
  AppRouterCacheProvider: ({ children }: PropsWithChildren) => children,
}));

/** Friday 4 December 2026, 10:07:30 UTC. */
const NOW = new Date("2026-12-04T10:07:30.000Z");

/**
 * Renders the tool with a fixed clock inside the production theme.
 */
function renderTool(): void {
  render(
    <AppThemeProvider>
      <CronExpressionTool getNow={() => NOW} />
    </AppThemeProvider>,
  );
}

/**
 * Types an expression into the field.
 */
function typeExpression(value: string): void {
  fireEvent.change(screen.getByRole("textbox", { name: "Cron expression" }), { target: { value } });
}

/**
 * Chooses an option in a drop-down, the way a person would.
 */
function choose(label: string, option: string): void {
  fireEvent.mouseDown(screen.getByRole("combobox", { name: label }));
  fireEvent.click(within(screen.getByRole("listbox")).getByRole("option", { name: option }));
}

/**
 * Returns the value shown beside a result label.
 */
function rowValue(label: string): string | null | undefined {
  return screen.getByText(label, { selector: "dt" }).nextElementSibling?.textContent;
}

describe("CronExpressionTool", () => {
  it("asks for an expression before showing anything", () => {
    renderTool();

    expect(screen.getByText(/Enter a cron expression, or choose a common schedule/)).toBeInTheDocument();
  });

  it("describes the expression and lists the next runs in UTC", () => {
    renderTool();
    typeExpression("0 9 * * 1-5");

    expect(screen.getByText("At 09:00 on Monday through Friday.")).toBeInTheDocument();
    expect(rowValue("Next run")).toBe("Mon, 7 Dec 2026, 09:00 UTC");
    expect(rowValue("Run 5")).toBe("Fri, 11 Dec 2026, 09:00 UTC");
  });

  it("fills the field from a common schedule", () => {
    renderTool();
    choose("Or start from a common schedule", "Every 15 minutes");

    expect(screen.getByRole("textbox", { name: "Cron expression" })).toHaveValue("*/15 * * * *");
    expect(screen.getByText("Every 15 minutes.")).toBeInTheDocument();
    expect(rowValue("Next run")).toBe("Fri, 4 Dec 2026, 10:15 UTC");
  });

  it("shows more runs when asked", () => {
    renderTool();
    typeExpression("* * * * *");
    choose("How many run times to show", "20 runs");

    expect(rowValue("Run 20")).toBe("Fri, 4 Dec 2026, 10:27 UTC");
  });

  it("explains a mistake instead of showing a result", () => {
    renderTool();
    typeExpression("0 * * * * *");

    expect(screen.getByRole("alert")).toHaveTextContent("If the first field is seconds");
  });

  it("shows what a shortcut stands for", () => {
    renderTool();
    typeExpression("@daily");

    expect(rowValue("Same as")).toBe("0 0 * * *");
    expect(screen.getByText("At 00:00.")).toBeInTheDocument();
  });

  it("explains @reboot, which has no clock time", () => {
    renderTool();
    typeExpression("@reboot");

    expect(screen.getByText(/each time the cron service starts/)).toBeInTheDocument();
  });

  it("says when a schedule never runs", () => {
    renderTool();
    typeExpression("0 0 30 2 *");

    expect(rowValue("Next run")).toBe("Never. No date in the calendar matches it.");
  });

  it("switches the run times to this device's time zone", () => {
    renderTool();
    typeExpression("0 9 * * 1-5");
    fireEvent.click(screen.getByRole("button", { name: "My time zone" }));

    expect(rowValue("Next run")).not.toContain("UTC");
  });

  it("clears everything with Reset", () => {
    renderTool();
    typeExpression("0 9 * * 1-5");
    fireEvent.click(screen.getByRole("button", { name: /reset/i }));

    expect(screen.getByRole("textbox", { name: "Cron expression" })).toHaveValue("");
  });
});
