import { describe, expect, it } from "vitest";
import {
  describeCron,
  formatCronRun,
  joinWords,
  nextCronRuns,
  ordinal,
  parseCron,
  startOfCurrentMinute,
  type CronSchedule,
} from "@/lib/tools/cron-parser";

/**
 * Parses an expression that the test expects to be valid and returns its schedule.
 */
function scheduleOf(expression: string): CronSchedule {
  const result = parseCron(expression);

  if (!result.ok || !("schedule" in result)) {
    throw new Error(`Expected a schedule for ${expression}`);
  }

  return result.schedule;
}

/**
 * Returns the error message for an expression the test expects to be rejected.
 */
function errorOf(expression: string): string {
  const result = parseCron(expression);

  if (result.ok) {
    throw new Error(`Expected ${expression} to be rejected`);
  }

  return result.message;
}

/**
 * Lists the next runs after a fixed instant, in UTC, as ISO strings.
 */
function runsOf(expression: string, from: string, count = 5): string[] {
  return nextCronRuns(scheduleOf(expression), new Date(from), count, "utc").map((run) => run.toISOString());
}

describe("parseCron", () => {
  it("reads the five fields into sorted values", () => {
    const schedule = scheduleOf("0,30 9-17/4 1 jan-mar mon-fri");

    expect(schedule.minute.values).toEqual([0, 30]);
    expect(schedule.hour.values).toEqual([9, 13, 17]);
    expect(schedule.dayOfMonth.values).toEqual([1]);
    expect(schedule.month.values).toEqual([1, 2, 3]);
    expect(schedule.dayOfWeek.values).toEqual([1, 2, 3, 4, 5]);
  });

  it("reads a start with a step as running to the end of the field", () => {
    expect(scheduleOf("5/20 * * * *").minute.values).toEqual([5, 25, 45]);
  });

  it("treats 7 as Sunday, like 0", () => {
    expect(scheduleOf("0 0 * * 7").dayOfWeek.values).toEqual([0]);
    expect(scheduleOf("0 0 * * 5-7").dayOfWeek.values).toEqual([0, 5, 6]);
  });

  it("accepts extra spaces and any letter case", () => {
    expect(scheduleOf("  0   9 * *   MON ").dayOfWeek.values).toEqual([1]);
  });

  it.each([
    ["@yearly", "0 0 1 1 *"],
    ["@annually", "0 0 1 1 *"],
    ["@monthly", "0 0 1 * *"],
    ["@weekly", "0 0 * * 0"],
    ["@daily", "0 0 * * *"],
    ["@midnight", "0 0 * * *"],
    ["@HOURLY", "0 * * * *"],
  ])("expands the %s shortcut", (macro, normalized) => {
    const schedule = scheduleOf(macro);

    expect(schedule.normalized).toBe(normalized);
    expect(schedule.macro).toBe(macro.toLowerCase());
  });

  it("recognises @reboot, which has no times", () => {
    expect(parseCron("@reboot")).toEqual({ ok: true, reboot: true });
  });

  it.each([
    ["", "Enter a cron expression"],
    ["* * * *", "This one has 4"],
    ["0 * * * * *", "If the first field is seconds"],
    ["60 * * * *", "The minute must be from 0 to 59, but it is 60."],
    ["0 24 * * *", "The hour must be from 0 to 23"],
    ["0 0 0 * *", "The day of the month must be from 1 to 31"],
    ["0 0 * 13 *", "The month must be from 1 to 12"],
    ["0 0 * * 8", "The day of the week must be from 0 to 7"],
    ["*/0 * * * *", "must be a whole number of 1 or more"],
    ["0 17-9 * * *", "goes backwards"],
    ["0 0 * foo *", "\"foo\" is not a valid month."],
    ["0 0 ? * MON", "comes from Quartz"],
    ["0 0 L * *", "\"L\" (last day)"],
    ["0 0 * * 5#3", "\"#\""],
    ["0 0 15W * *", "\"W\""],
    ["@fortnightly", "is not a cron shortcut"],
    ["1-2-3 * * * *", "is not a valid minute"],
    ["*/5/2 * * * *", "is not a valid minute"],
  ])("rejects %j with a clear reason", (expression, message) => {
    expect(errorOf(expression)).toContain(message);
  });

  it("rejects an expression that is too long", () => {
    expect(errorOf(`${"1,".repeat(150)}1 * * * *`)).toContain("up to 200 characters");
  });
});

describe("describeCron", () => {
  it.each([
    ["* * * * *", "Every minute."],
    ["*/15 * * * *", "Every 15 minutes."],
    ["*/7 * * * *", "At every 7th minute."],
    ["5 * * * *", "At minute 5 past every hour."],
    ["0 */2 * * *", "At minute 0 past every 2nd hour."],
    ["0 9 * * *", "At 09:00."],
    ["30 8,12,18 * * *", "At 08:30, 12:30 and 18:30."],
    ["0 9 * * 1-5", "At 09:00 on Monday through Friday."],
    ["0 0 * * 0", "At 00:00 on Sunday."],
    ["0 0 1 * *", "At 00:00 on day 1 of the month."],
    ["0 0 1,15 * *", "At 00:00 on days 1 and 15 of the month."],
    ["0 0 1 1 *", "At 00:00 on day 1 of the month in January."],
    ["0 12 * jan-mar *", "At 12:00 in January through March."],
    ["0 0 * */3 *", "At 00:00 in every 3rd month."],
    ["* 9 * * *", "Every minute past hour 9."],
    ["*/10 9-17 * * mon-fri", "Every 10 minutes past hours 9 through 17 on Monday through Friday."],
    ["23 0-20/2 * * *", "At minute 23 past every 2nd hour from 0 through 20."],
    ["0 0 13 * 5", "At 00:00 on day 13 of the month, and also on Friday."],
    ["0 0 */2 * 1", "At 00:00 on every 2nd day of the month, if it is also a Monday."],
    ["0 0 * * mon,wed,fri", "At 00:00 on Monday, Wednesday and Friday."],
    ["0 0 * * 1-5/2", "At 00:00 on every 2nd day from Monday through Friday."],
    ["0,30 * * * *", "At minutes 0 and 30 past every hour."],
    ["0-10,30 * * * *", "At minute 30 and at minutes 0 through 10."],
  ])("describes %s as %j", (expression, description) => {
    expect(describeCron(scheduleOf(expression))).toBe(description);
  });

  it("describes a shortcut by the fields it stands for", () => {
    expect(describeCron(scheduleOf("@weekly"))).toBe("At 00:00 on Sunday.");
  });
});

describe("nextCronRuns", () => {
  const FROM = "2026-12-04T10:07:30.000Z"; // A Friday.

  it("lists the next runs strictly after the given instant", () => {
    expect(runsOf("*/15 * * * *", FROM, 3)).toEqual([
      "2026-12-04T10:15:00.000Z",
      "2026-12-04T10:30:00.000Z",
      "2026-12-04T10:45:00.000Z",
    ]);
  });

  it("does not list a run at the starting instant itself", () => {
    expect(runsOf("0 10 * * *", "2026-12-04T10:00:00.000Z", 1)).toEqual(["2026-12-05T10:00:00.000Z"]);
  });

  it("skips to the next weekday", () => {
    expect(runsOf("0 9 * * 1-5", FROM, 2)).toEqual(["2026-12-07T09:00:00.000Z", "2026-12-08T09:00:00.000Z"]);
  });

  it("runs on either day field when both are restricted", () => {
    // 13 December 2026 is a Sunday; Fridays are 4 (already past 00:00), 11, and 18 December.
    expect(runsOf("0 0 13 * 5", FROM, 3)).toEqual([
      "2026-12-11T00:00:00.000Z",
      "2026-12-13T00:00:00.000Z",
      "2026-12-18T00:00:00.000Z",
    ]);
  });

  it("needs both day fields when one starts with a star", () => {
    // Odd days of the month that are also Mondays.
    expect(runsOf("0 0 */2 * 1", FROM, 2)).toEqual(["2026-12-07T00:00:00.000Z", "2026-12-21T00:00:00.000Z"]);
  });

  it("finds 29 February in the next leap year", () => {
    expect(runsOf("0 0 29 2 *", FROM, 1)).toEqual(["2028-02-29T00:00:00.000Z"]);
  });

  it("returns no runs for a date that never exists", () => {
    expect(runsOf("0 0 30 2 *", FROM)).toEqual([]);
    expect(runsOf("0 0 31 4,6,9,11 *", FROM)).toEqual([]);
  });

  it("stops at the requested count", () => {
    expect(runsOf("* * * * *", FROM, 20)).toHaveLength(20);
  });

  it("works in this device's time zone too", () => {
    const runs = nextCronRuns(scheduleOf("30 6 * * *"), new Date(FROM), 3, "local");

    expect(runs).toHaveLength(3);
    for (const run of runs) {
      expect(run.getHours()).toBe(6);
      expect(run.getMinutes()).toBe(30);
    }
  });
});

describe("helpers", () => {
  it.each([
    [1, "1st"],
    [2, "2nd"],
    [3, "3rd"],
    [4, "4th"],
    [11, "11th"],
    [12, "12th"],
    [13, "13th"],
    [21, "21st"],
    [22, "22nd"],
    [101, "101st"],
  ])("writes %i as %s", (value, text) => {
    expect(ordinal(value)).toBe(text);
  });

  it("joins words with commas and a final and", () => {
    expect(joinWords([])).toBe("");
    expect(joinWords(["a"])).toBe("a");
    expect(joinWords(["a", "b"])).toBe("a and b");
    expect(joinWords(["a", "b", "c"])).toBe("a, b and c");
  });

  it("rounds down to the start of the minute", () => {
    expect(startOfCurrentMinute(new Date("2026-12-04T10:07:30.500Z")).toISOString()).toBe("2026-12-04T10:07:00.000Z");
  });

  it("formats a UTC run with its weekday and zone", () => {
    expect(formatCronRun(new Date("2026-12-07T09:00:00.000Z"), "utc")).toBe("Mon, 7 Dec 2026, 09:00 UTC");
  });
});
