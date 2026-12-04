"use client";

import MyLocationIcon from "@mui/icons-material/MyLocation";
import PublicIcon from "@mui/icons-material/Public";
import { TextField } from "@mui/material";
import type { ReactNode } from "react";
import { useState } from "react";
import { CalculatorLayout } from "@/components/tools/calculator-layout";
import { SelectField } from "@/components/tools/calculator-fields";
import { CalculatorResult, type ResultRow } from "@/components/tools/calculator-result";
import { ModeToggle } from "@/components/tools/mode-toggle";
import { ResetButton } from "@/components/tools/reset-button";
import { ToolWorkspace } from "@/components/tools/tool-workspace";
import { hintFor } from "@/components/ui/field-hint";
import {
  describeCron,
  formatCronRun,
  MAX_CRON_CHARACTERS,
  nextCronRuns,
  parseCron,
  RUN_COUNT_OPTIONS,
  startOfCurrentMinute,
  type CronZone,
} from "@/lib/tools/cron-parser";
import { FONT_MONO } from "@/theme/typography";

/** Schedules people look up most, offered so they can start from one instead of typing. */
const COMMON_SCHEDULES = [
  { label: "Every minute", value: "* * * * *" },
  { label: "Every 5 minutes", value: "*/5 * * * *" },
  { label: "Every 15 minutes", value: "*/15 * * * *" },
  { label: "Every hour, on the hour", value: "0 * * * *" },
  { label: "Every day at midnight", value: "0 0 * * *" },
  { label: "Every weekday at 9:00", value: "0 9 * * 1-5" },
  { label: "Every Sunday at midnight", value: "0 0 * * 0" },
  { label: "First day of every month", value: "0 0 1 * *" },
  { label: "Every 1 January", value: "0 0 1 1 *" },
] as const;

const ZONE_OPTIONS = [
  { icon: <PublicIcon />, label: "UTC", tooltip: "Show run times in Coordinated Universal Time", value: "utc" },
  { icon: <MyLocationIcon />, label: "My time zone", tooltip: "Show run times in this device's time zone", value: "local" },
] as const;

const COUNT_OPTIONS = RUN_COUNT_OPTIONS.map((count) => ({ label: `${count} runs`, value: String(count) }));

interface CronExpressionToolProps {
  /** Returns the current time. Tests pass a fixed one. */
  getNow?: () => Date;
}

interface ShownResult {
  errorMessage: string | null;
  headline?: string;
  rows: ResultRow[];
}

/**
 * Turns the typed expression into the sentence and run times to show.
 */
function toShownResult(expression: string, zone: CronZone, count: number, now: Date): ShownResult {
  const parsed = parseCron(expression);

  if (!parsed.ok) {
    return { errorMessage: parsed.message, rows: [] };
  }

  if ("reboot" in parsed) {
    return {
      errorMessage: null,
      headline: "Once, each time the cron service starts, which is usually when the server boots.",
      rows: [{ label: "Next run", value: "At the next restart" }],
    };
  }

  const { schedule } = parsed;
  const runs = nextCronRuns(schedule, startOfCurrentMinute(now), count, zone);
  const sameAs: ResultRow[] = schedule.macro ? [{ label: "Same as", value: schedule.normalized }] : [];
  const runRows: ResultRow[] =
    runs.length > 0
      ? runs.map((run, index) => ({ label: index === 0 ? "Next run" : `Run ${index + 1}`, value: formatCronRun(run, zone) }))
      : [{ label: "Next run", value: "Never. No date in the calendar matches it." }];

  return { errorMessage: null, headline: describeCron(schedule), rows: [...sameAs, ...runRows] };
}

/**
 * Explains a cron expression in plain English and lists the next times it runs, in UTC or this
 * device's time zone, as you type.
 */
export function CronExpressionTool({ getNow = () => new Date() }: CronExpressionToolProps = {}): ReactNode {
  const [expression, setExpression] = useState("");
  const [zone, setZone] = useState<CronZone>("utc");
  const [count, setCount] = useState("5");
  const shown = expression.trim()
    ? toShownResult(expression, zone, Number(count), getNow())
    : { errorMessage: null, rows: [] };
  const common = COMMON_SCHEDULES.find((schedule) => schedule.value === expression.trim())?.value ?? "";

  /**
   * Clears the expression and goes back to UTC and five runs.
   */
  function handleReset(): void {
    setExpression("");
    setZone("utc");
    setCount("5");
  }

  return (
    <ToolWorkspace
      label="Cron expression parser workspace"
      options={<ModeToggle label="Time zone for run times" onChange={setZone} options={ZONE_OPTIONS} value={zone} />}
      secondaryActions={<ResetButton onClick={handleReset} />}
    >
      <CalculatorLayout
        inputs={
          <>
            <TextField
              fullWidth
              helperText={hintFor("Minute, hour, day of the month, month, and day of the week. Shortcuts such as @daily work too.")}
              id="cron-expression"
              label="Cron expression"
              onChange={(event) => setExpression(event.target.value)}
              placeholder="For example */15 * * * *"
              slotProps={{
                htmlInput: { autoCapitalize: "off", autoComplete: "off", maxLength: MAX_CRON_CHARACTERS, spellCheck: false, sx: { fontFamily: FONT_MONO } },
                inputLabel: { shrink: true },
              }}
              value={expression}
            />
            <SelectField
              id="cron-common"
              label="Or start from a common schedule"
              // The first option is only a prompt, so choosing it keeps what was typed.
              onChange={(value) => value && setExpression(value)}
              options={[{ label: "Choose a schedule", value: "" }, ...COMMON_SCHEDULES]}
              value={common}
            />
            <SelectField id="cron-count" label="How many run times to show" onChange={setCount} options={COUNT_OPTIONS} value={count} />
          </>
        }
        result={
          <CalculatorResult
            emptyMessage="Enter a cron expression, or choose a common schedule, to see what it means and when it runs next."
            errorMessage={shown.errorMessage}
            headline={shown.headline}
            rows={shown.rows}
          />
        }
      />
    </ToolWorkspace>
  );
}
