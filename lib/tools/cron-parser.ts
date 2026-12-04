/**
 * Reads a standard five-field cron expression (the crontab format used by Linux cron, GitHub
 * Actions, Kubernetes CronJobs, and most hosting schedulers), describes it in plain English, and
 * lists the next times it runs. Everything here is pure, so it is tested without a browser.
 */

export const MAX_CRON_CHARACTERS = 200;
export const RUN_COUNT_OPTIONS = [5, 10, 20] as const;

export type CronZone = "local" | "utc";
export type CronFieldKey = "dayOfMonth" | "dayOfWeek" | "hour" | "minute" | "month";

/** One comma-separated piece of a field: a single value, a range, or either with a step. */
export interface CronPart {
  end: number;
  start: number;
  step: number;
  /** The piece began with "*", so it covers the whole field before any step. */
  wildcard: boolean;
}

export interface CronField {
  key: CronFieldKey;
  parts: readonly CronPart[];
  /** The field as written, such as "1-5". */
  text: string;
  /** Every value the field allows, sorted. Sunday is always 0. */
  values: readonly number[];
}

export interface CronSchedule {
  dayOfMonth: CronField;
  dayOfWeek: CronField;
  /** The shortcut it was written as, such as "@daily", or null. */
  macro: string | null;
  hour: CronField;
  minute: CronField;
  month: CronField;
  /** The five fields the expression stands for, such as "0 0 * * *" for "@daily". */
  normalized: string;
}

export type CronParseResult =
  | { ok: true; schedule: CronSchedule }
  | { ok: true; reboot: true }
  | { ok: false; message: string };

interface FieldSpec {
  key: CronFieldKey;
  label: string;
  max: number;
  min: number;
  /** Three-letter names accepted in place of numbers, starting at `min`. */
  names?: readonly string[];
}

const MONTH_NAMES = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"] as const;
const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;

const FIELD_SPECS: readonly FieldSpec[] = [
  { key: "minute", label: "minute", max: 59, min: 0 },
  { key: "hour", label: "hour", max: 23, min: 0 },
  { key: "dayOfMonth", label: "day of the month", max: 31, min: 1 },
  { key: "month", label: "month", max: 12, min: 1, names: MONTH_NAMES.map((name) => name.slice(0, 3).toLowerCase()) },
  // 7 is accepted as Sunday, as in most cron versions.
  { key: "dayOfWeek", label: "day of the week", max: 7, min: 0, names: DAY_NAMES.map((name) => name.slice(0, 3).toLowerCase()) },
];

/** The shortcuts most cron versions accept, and the five fields each stands for. */
export const CRON_MACROS: Readonly<Record<string, string>> = {
  "@annually": "0 0 1 1 *",
  "@daily": "0 0 * * *",
  "@hourly": "0 * * * *",
  "@midnight": "0 0 * * *",
  "@monthly": "0 0 1 * *",
  "@weekly": "0 0 * * 0",
  "@yearly": "0 0 1 1 *",
};

/** Characters from Quartz, Spring, and AWS cron that standard cron does not understand. */
const NON_STANDARD_HINTS: ReadonlyArray<{ pattern: RegExp; message: string }> = [
  { pattern: /\?/, message: "\"?\" comes from Quartz and AWS cron. Standard cron uses \"*\" instead." },
  { pattern: /#/, message: "\"#\" (such as 5#3 for the third Friday) comes from Quartz and is not part of standard cron." },
  { pattern: /(^|[\s,/-])\d*L(\b|$)|\bLW\b/i, message: "\"L\" (last day) comes from Quartz and is not part of standard cron." },
  { pattern: /\d+W\b/i, message: "\"W\" (nearest weekday) comes from Quartz and is not part of standard cron." },
];

const WHOLE_NUMBER = /^\d+$/;
/** How far ahead to look for runs. Eight years covers 29 February even across 2100. */
const SEARCH_DAYS = 366 * 8 + 2;
const MS_PER_MINUTE = 60_000;
const MS_PER_DAY = 86_400_000;

/**
 * Reads one value of a field: a number, or a three-letter name for months and days.
 */
function readValue(token: string, spec: FieldSpec): number | string {
  const lower = token.toLowerCase();
  const nameIndex = spec.names?.indexOf(lower) ?? -1;

  if (nameIndex >= 0) {
    return nameIndex + spec.min;
  }

  if (!WHOLE_NUMBER.test(token)) {
    return `"${token}" is not a valid ${spec.label}.`;
  }

  const value = Number(token);

  if (value < spec.min || value > spec.max) {
    return `The ${spec.label} must be from ${spec.min} to ${spec.max}, but it is ${value}.`;
  }

  return value;
}

/**
 * Reads one comma-separated piece of a field, such as "*", "5", "1-5", "*\/15", or "10-40/5".
 */
function readPart(piece: string, spec: FieldSpec): CronPart | string {
  const [base = "", stepText, extra] = piece.split("/");

  if (extra !== undefined || base === "") {
    return `"${piece}" is not a valid ${spec.label}.`;
  }

  let step = 1;

  if (stepText !== undefined) {
    if (!WHOLE_NUMBER.test(stepText) || Number(stepText) === 0) {
      return `The step in "${piece}" must be a whole number of 1 or more.`;
    }

    step = Number(stepText);
  }

  if (base === "*") {
    return { end: spec.max, start: spec.min, step, wildcard: true };
  }

  const [startText = "", endText, rangeExtra] = base.split("-");

  if (rangeExtra !== undefined) {
    return `"${piece}" is not a valid ${spec.label}.`;
  }

  const start = readValue(startText, spec);

  if (typeof start === "string") {
    return start;
  }

  if (endText === undefined) {
    // "5/15" means from 5 to the end of the field, every 15th.
    return { end: stepText === undefined ? start : spec.max, start, step, wildcard: false };
  }

  const end = readValue(endText, spec);

  if (typeof end === "string") {
    return end;
  }

  if (end < start) {
    return `The range "${base}" goes backwards. Write the smaller ${spec.label} first, such as ${endText}-${startText}, or list both ends.`;
  }

  return { end, start, step, wildcard: false };
}

/**
 * Lists the values a part allows. For the day of the week, 7 becomes 0 (Sunday).
 */
function partValues(part: CronPart, key: CronFieldKey): number[] {
  const values: number[] = [];

  for (let value = part.start; value <= part.end; value += part.step) {
    values.push(key === "dayOfWeek" && value === 7 ? 0 : value);
  }

  return values;
}

/**
 * Reads one of the five fields.
 */
function readField(text: string, spec: FieldSpec): CronField | string {
  const parts: CronPart[] = [];

  for (const piece of text.split(",")) {
    const part = readPart(piece, spec);

    if (typeof part === "string") {
      return part;
    }

    parts.push(part);
  }

  const values = [...new Set(parts.flatMap((part) => partValues(part, spec.key)))].sort((a, b) => a - b);

  return { key: spec.key, parts, text, values };
}

/**
 * Explains a wrong number of fields, pointing out the common case of a seconds field.
 */
function fieldCountMessage(count: number): string {
  const base = `A cron expression has 5 fields: minute, hour, day of the month, month, and day of the week. This one has ${count}.`;

  return count === 6 || count === 7
    ? `${base} If the first field is seconds (as in Quartz, Spring, or AWS), remove it. If the last is a year, remove that.`
    : base;
}

/**
 * Parses a cron expression or one of the @ shortcuts.
 */
export function parseCron(input: string): CronParseResult {
  const expression = input.trim().replace(/\s+/g, " ");

  if (!expression) {
    return { message: "Enter a cron expression, such as */15 * * * *.", ok: false };
  }

  if (expression.length > MAX_CRON_CHARACTERS) {
    return { message: `A cron expression here can be up to ${MAX_CRON_CHARACTERS} characters.`, ok: false };
  }

  const lower = expression.toLowerCase();

  if (lower === "@reboot") {
    return { ok: true, reboot: true };
  }

  if (lower.startsWith("@")) {
    const normalized = CRON_MACROS[lower];

    if (!normalized) {
      return { message: `"${expression}" is not a cron shortcut. The shortcuts are ${Object.keys(CRON_MACROS).join(", ")}, and @reboot.`, ok: false };
    }

    return withSchedule(normalized, lower);
  }

  return withSchedule(expression, null);
}

/**
 * Parses five fields into a schedule, or explains what is wrong.
 */
function withSchedule(expression: string, macro: string | null): CronParseResult {
  const hint = NON_STANDARD_HINTS.find(({ pattern }) => pattern.test(expression));

  if (hint) {
    return { message: hint.message, ok: false };
  }

  const texts = expression.split(" ");

  if (texts.length !== FIELD_SPECS.length) {
    return { message: fieldCountMessage(texts.length), ok: false };
  }

  const fields: CronField[] = [];

  for (const [index, spec] of FIELD_SPECS.entries()) {
    const field = readField(texts[index] ?? "", spec);

    if (typeof field === "string") {
      return { message: field, ok: false };
    }

    fields.push(field);
  }

  const [minute, hour, dayOfMonth, month, dayOfWeek] = fields as [CronField, CronField, CronField, CronField, CronField];

  return { ok: true, schedule: { dayOfMonth, dayOfWeek, hour, macro, minute, month, normalized: expression } };
}

/* -------------------------------------------------------------------------------------------- */
/* Matching days                                                                                 */
/* -------------------------------------------------------------------------------------------- */

/**
 * True when a field was written starting with "*". Cron uses this to decide how the two day
 * fields combine (see `matchesDay`).
 */
function startsWithStar(field: CronField): boolean {
  return field.text.startsWith("*");
}

/**
 * Whether a calendar day matches the day of the month, month, and day of the week.
 *
 * When both day fields are restricted (neither starts with "*"), cron runs on days that match
 * either one, not both. "0 0 13 * 5" runs on every 13th and on every Friday. This is how Vixie
 * cron, cronie, and most schedulers behave.
 */
function matchesDay(schedule: CronSchedule, day: { date: number; month: number; weekday: number }): boolean {
  if (!schedule.month.values.includes(day.month)) {
    return false;
  }

  const dateMatches = schedule.dayOfMonth.values.includes(day.date);
  const weekdayMatches = schedule.dayOfWeek.values.includes(day.weekday);

  return startsWithStar(schedule.dayOfMonth) || startsWithStar(schedule.dayOfWeek)
    ? dateMatches && weekdayMatches
    : dateMatches || weekdayMatches;
}

/**
 * Builds the instant for a wall-clock time in UTC or this device's time zone. Returns null for a
 * local time that does not exist because the clocks went forward.
 */
function instantAt(zone: CronZone, year: number, month: number, date: number, hour: number, minute: number): Date | null {
  if (zone === "utc") {
    return new Date(Date.UTC(year, month - 1, date, hour, minute));
  }

  const instant = new Date(year, month - 1, date, hour, minute);

  return instant.getHours() === hour && instant.getMinutes() === minute && instant.getDate() === date ? instant : null;
}

/**
 * Lists the next `count` times the schedule runs after `from`, in UTC or this device's time zone.
 * An empty list means it never runs, such as "0 0 30 2 *" (30 February).
 */
export function nextCronRuns(schedule: CronSchedule, from: Date, count: number, zone: CronZone): Date[] {
  const runs: Date[] = [];
  const seen = new Set<number>();
  const startYear = zone === "utc" ? from.getUTCFullYear() : from.getFullYear();
  const startMonth = zone === "utc" ? from.getUTCMonth() : from.getMonth();
  const startDate = zone === "utc" ? from.getUTCDate() : from.getDate();
  // Calendar days are walked in UTC so the walk itself never meets a clock change.
  const firstDay = Date.UTC(startYear, startMonth, startDate);

  for (let offset = 0; offset < SEARCH_DAYS && runs.length < count; offset += 1) {
    const calendar = new Date(firstDay + offset * MS_PER_DAY);
    const day = { date: calendar.getUTCDate(), month: calendar.getUTCMonth() + 1, weekday: calendar.getUTCDay() };

    if (!matchesDay(schedule, day)) {
      continue;
    }

    for (const hour of schedule.hour.values) {
      for (const minute of schedule.minute.values) {
        const instant = instantAt(zone, calendar.getUTCFullYear(), day.month, day.date, hour, minute);

        if (instant && instant.getTime() > from.getTime() && !seen.has(instant.getTime())) {
          seen.add(instant.getTime());
          runs.push(instant);

          if (runs.length === count) {
            return runs;
          }
        }
      }
    }
  }

  return runs;
}

/**
 * The first minute after `now`, so a schedule due this minute is not listed as already past.
 */
export function startOfCurrentMinute(now: Date): Date {
  return new Date(Math.floor(now.getTime() / MS_PER_MINUTE) * MS_PER_MINUTE);
}

/* -------------------------------------------------------------------------------------------- */
/* Describing                                                                                    */
/* -------------------------------------------------------------------------------------------- */

interface Wording {
  /** The word before the field, such as "at" for minutes or "on" for days. */
  lead: string;
  name: (value: number) => string;
  /** The noun for one value and for several, such as "minute" and "minutes". Empty for names. */
  noun: readonly [string, string];
  /** Words after a list, such as " of the month". */
  tail: string;
  /** The unit used with "every", such as "minute" or "day of the week". */
  unit: string;
}

const WORDING: Readonly<Record<CronFieldKey, Wording>> = {
  dayOfMonth: { lead: "on", name: String, noun: ["day", "days"], tail: " of the month", unit: "day" },
  dayOfWeek: { lead: "on", name: (value) => DAY_NAMES[value % 7] ?? String(value), noun: ["", ""], tail: "", unit: "day of the week" },
  hour: { lead: "past", name: String, noun: ["hour", "hours"], tail: "", unit: "hour" },
  minute: { lead: "at", name: String, noun: ["minute", "minutes"], tail: "", unit: "minute" },
  month: { lead: "in", name: (value) => MONTH_NAMES[value - 1] ?? String(value), noun: ["", ""], tail: "", unit: "month" },
};

const FIELD_SIZE: Readonly<Record<CronFieldKey, number>> = { dayOfMonth: 31, dayOfWeek: 7, hour: 24, minute: 60, month: 12 };

/**
 * 1st, 2nd, 3rd, 4th, 11th, 12th, 13th, 21st, and so on.
 */
export function ordinal(value: number): string {
  const lastTwo = value % 100;
  const last = value % 10;
  const suffix = lastTwo >= 11 && lastTwo <= 13 ? "th" : last === 1 ? "st" : last === 2 ? "nd" : last === 3 ? "rd" : "th";

  return `${value}${suffix}`;
}

/**
 * Joins words as people write them: "a", "a and b", "a, b and c".
 */
export function joinWords(words: readonly string[]): string {
  return words.length <= 1 ? (words[0] ?? "") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`;
}

/**
 * True when a field allows every value, with no step.
 */
function isEvery(field: CronField): boolean {
  return field.parts.some((part) => part.wildcard && part.step === 1);
}

/**
 * True when every piece of a field is a single value, such as "0,30".
 */
function isValueList(field: CronField): boolean {
  return field.parts.every((part) => !part.wildcard && part.start === part.end);
}

/**
 * Words for "every nth unit", saying "every 15 minutes" when the step divides the field evenly
 * and "every 7th minute" when it does not, because then the gap at the end of the hour differs.
 */
function stepWords(step: number, key: CronFieldKey): string {
  const wording = WORDING[key];

  return key === "minute" && FIELD_SIZE.minute % step === 0
    ? `every ${step} minutes`
    : `${wording.lead} every ${ordinal(step)} ${wording.unit}`;
}

/**
 * Words for one range or step piece of a field.
 */
function rangeWords(part: CronPart, key: CronFieldKey): string {
  const wording = WORDING[key];
  const span = `${wording.name(part.start)} through ${wording.name(part.end)}`;

  if (part.wildcard) {
    return `${stepWords(part.step, key)}${key === "dayOfMonth" ? wording.tail : ""}`;
  }

  if (part.step === 1) {
    const noun = wording.noun[1] ? `${wording.noun[1]} ` : "";

    return `${wording.lead} ${noun}${span}${wording.tail}`;
  }

  const unit = key === "dayOfWeek" ? "day" : wording.unit;

  return `${wording.lead} every ${ordinal(part.step)} ${unit} from ${span}${wording.tail}`;
}

/**
 * Describes a whole field: single values are gathered into one list, ranges and steps follow.
 */
function fieldWords(field: CronField): string {
  const wording = WORDING[field.key];
  const singles = field.parts.filter((part) => !part.wildcard && part.start === part.end);
  const phrases = field.parts.filter((part) => !singles.includes(part)).map((part) => rangeWords(part, field.key));

  if (singles.length > 0) {
    const names = [...new Set(singles.map((part) => wording.name(part.start)))];
    const noun = wording.noun[names.length === 1 ? 0 : 1];

    phrases.unshift(`${wording.lead} ${noun ? `${noun} ` : ""}${joinWords(names)}${wording.tail}`);
  }

  return joinWords(phrases);
}

const MAX_LISTED_TIMES = 6;

/**
 * Formats an hour and minute as a 24-hour clock time, such as 09:05.
 */
function clock(hour: number, minute: number): string {
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/**
 * Describes when in the day the schedule runs.
 */
function timeWords(schedule: CronSchedule): string {
  const { hour, minute } = schedule;

  if (isValueList(minute) && isValueList(hour) && minute.values.length * hour.values.length <= MAX_LISTED_TIMES) {
    return `At ${joinWords(hour.values.flatMap((h) => minute.values.map((m) => clock(h, m))))}`;
  }

  const minutePart = isEvery(minute) ? "every minute" : fieldWords(minute);

  if (isEvery(hour)) {
    return isValueList(minute) ? `${minutePart} past every hour` : minutePart;
  }

  return `${minutePart} ${fieldWords(hour)}`;
}

/**
 * Describes which days the schedule runs on, following cron's rule for the two day fields.
 */
function dayWords(schedule: CronSchedule): string {
  const { dayOfMonth, dayOfWeek } = schedule;
  const dateWords = isEvery(dayOfMonth) ? "" : fieldWords(dayOfMonth);
  const weekdayWords = isEvery(dayOfWeek) ? "" : fieldWords(dayOfWeek);

  if (dateWords && weekdayWords) {
    return startsWithStar(dayOfMonth) || startsWithStar(dayOfWeek)
      ? `${dateWords}, if it is also ${weekdayWords.replace(/^on /, "a ")}`
      : `${dateWords}, and also ${weekdayWords}`;
  }

  return dateWords || weekdayWords;
}

/**
 * Describes a schedule in one plain English sentence, such as "At 09:00 on Monday through Friday."
 */
export function describeCron(schedule: CronSchedule): string {
  const sentence = [timeWords(schedule), dayWords(schedule), isEvery(schedule.month) ? "" : fieldWords(schedule.month)]
    .filter(Boolean)
    .join(" ");

  return `${sentence.charAt(0).toUpperCase()}${sentence.slice(1)}.`;
}

/**
 * Formats a run for people, such as "Mon, 7 Dec 2026, 09:00 UTC".
 */
export function formatCronRun(run: Date, zone: CronZone): string {
  const format = new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    hour: "2-digit",
    hourCycle: "h23",
    minute: "2-digit",
    month: "short",
    timeZone: zone === "utc" ? "UTC" : undefined,
    timeZoneName: zone === "utc" ? undefined : "short",
    weekday: "short",
    year: "numeric",
  });

  return zone === "utc" ? `${format.format(run)} UTC` : format.format(run);
}
