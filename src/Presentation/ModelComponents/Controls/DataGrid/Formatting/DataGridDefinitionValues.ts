import type { MasterFormat } from "#platform/shared/Data/MasterData.ts";

/** Comparable primitive; undefined means the input is invalid, not null. */
export type DataGridComparable = string | number | boolean | null | undefined;

const CalendarPattern = /^(?<year>\d{4})-(?<month>\d{2})(?:-(?<day>\d{2}))?(?:[T ](?<hour>\d{2}):(?<minute>\d{2}):(?<second>\d{2})(?<fraction>\.\d+)?(?:Z|[+-]\d{2}:\d{2})?)?$/u;
const TimePattern = /^(?<hour>\d{2}):(?<minute>\d{2}):(?<second>\d{2})(?<fraction>\.\d+)?$/u;

function validOffset(value: string): boolean
{
    const offset = /[+-](?<hour>\d{2}):(?<minute>\d{2})$/u.exec(value)?.groups;

    return offset === undefined || Number(offset["hour"]) <= 23 && Number(offset["minute"]) <= 59;
}

function completeCalendar(parts: Record<string, string> | undefined, format: MasterFormat): parts is Record<string, string>
{
    return parts?.["year"] !== undefined && parts["month"] !== undefined
        && (format === "MONTH" || parts["day"] !== undefined)
        && (format !== "DATETIME_TZ" || parts["hour"] !== undefined);
}

/** Parses supplied calendar components without applying a timezone conversion. */
export function masterCalendarValue(value: unknown, format: MasterFormat): number | undefined
{
    if (typeof value !== "string" || !validOffset(value))
    {
        return undefined;
    }
    const parts = CalendarPattern.exec(value)?.groups;
    if (!completeCalendar(parts, format))
    {
        return undefined;
    }
    const year = Number(parts["year"]);
    const month = Number(parts["month"]);
    const day = Number(parts["day"] ?? 1);
    const hour = Number(parts["hour"] ?? 0);
    const minute = Number(parts["minute"] ?? 0);
    const second = Number(parts["second"] ?? 0);
    const date = new Date(0);
    date.setUTCFullYear(year, month - 1, day);
    date.setUTCHours(hour, minute, second, 0);
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day || hour > 23 || minute > 59 || second > 59)
    {
        return undefined;
    }
    if (format === "MONTH")
    {
        date.setUTCDate(1);
        date.setUTCHours(0, 0, 0, 0);
    }

    return date.getTime() + (format === "MONTH" ? 0 : Number(parts["fraction"] ?? 0) * 1000);
}

/** Converts a time-of-day value to seconds, preserving fractional precision. */
export function masterTimeValue(value: unknown): number | undefined
{
    const parts = typeof value === "string" ? TimePattern.exec(value)?.groups : undefined;
    if (parts === undefined)
    {
        return undefined;
    }
    const hour = Number(parts["hour"]);
    const minute = Number(parts["minute"]);
    const second = Number(parts["second"]);

    return hour <= 23 && minute <= 59 && second <= 59 ? hour * 3600 + minute * 60 + second + Number(parts["fraction"] ?? 0) : undefined;
}

/** Resolves comparison values without coercing text, null or Booleans to numbers. */
export function masterComparable(value: unknown, format: MasterFormat | undefined): DataGridComparable
{
    if (value === null)
    {
        return null;
    }
    if (format === "DATE" || format === "DATETIME" || format === "DATETIME_TZ" || format === "MONTH")
    {
        return masterCalendarValue(value, format);
    }
    if (format === "TIME")
    {
        return masterTimeValue(value);
    }
    if (format === "YEAR")
    {
        const year = typeof value === "number" ? value : typeof value === "string" && (/^\d{4}$/u.test(value) || masterCalendarValue(value, "DATE") !== undefined) ? Number(value.slice(0, 4)) : Number.NaN;

        return Number.isInteger(year) && year >= 0 && year <= 9999 ? year : undefined;
    }
    if (typeof value === "number")
    {
        return Number.isFinite(value) ? value : undefined;
    }

    return typeof value === "string" || typeof value === "boolean" ? value : undefined;
}
