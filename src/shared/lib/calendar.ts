import { format, getYear, startOfMonth, subDays } from "date-fns";
import { cacheLife } from "next/cache";

export type CalendarSnapshot = {
  year: number;
  /** YYYY-MM-DD */
  today: string;
  /** First day of the current month, YYYY-MM-DD */
  monthStart: string;
  /** 365 days before today, YYYY-MM-DD */
  last12From: string;
};

const ISO_DATE = "yyyy-MM-dd";

/**
 * Current calendar values for filters, charts, and the landing copyright.
 * Cached for an hour so prerender stays deterministic and a long-running
 * server still crosses midnight and New Year without a rebuild.
 */
export async function currentCalendar(): Promise<CalendarSnapshot> {
  "use cache";
  cacheLife("hours");
  const now = new Date();
  return {
    year: getYear(now),
    today: format(now, ISO_DATE),
    monthStart: format(startOfMonth(now), ISO_DATE),
    last12From: format(subDays(now, 365), ISO_DATE),
  };
}

export async function currentCalendarYear() {
  return (await currentCalendar()).year;
}
