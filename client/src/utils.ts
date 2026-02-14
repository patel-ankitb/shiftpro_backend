import moment from "moment-timezone";

export function mergeDateAndTime(
  date: Date,
  time: string,
  timeZone: string
): string {
  const [hours, minutes] = time.split(":").map(Number);

  // Step 1: Interpret the original UTC date in the target timezone
  const m = moment.utc(date).tz(timeZone);

  // Step 2: Replace the hours and minutes in that timezone
  m.set({ hour: hours, minute: minutes, second: 0, millisecond: 0 });

  // Step 3: Convert back to UTC ISO string
  return m.utc().toISOString();
}


/**
 * Get start of the week (Monday) in UTC
 */
export function getStartOfWeek(date: string | Date, timeZone: string,weekStartSetting:string): Date {
  return  weekStartSetting === "sunday" ? moment
    .tz(date, timeZone)
    .startOf("week") // Monday in the given timezone
    .utc()
    .toDate() : moment
    .tz(date, timeZone)
    .startOf("isoWeek") // Monday in the given timezone
    .utc()
    .toDate()
}

/**
 * Get end of the week (Sunday) in UTC
 */
export function getEndOfWeek(date: string | Date, timeZone: string ,weekStartSetting:string): Date {
  return  weekStartSetting === "sunday" ? moment
    .tz(date, timeZone)
    .endOf("week") // Sunday 23:59:59 in given timezone
    .utc()
    .toDate() :
     moment
    .tz(date, timeZone)
    .endOf("isoWeek") // Sunday 23:59:59 in given timezone
    .utc()
    .toDate()
}

/**
 * Get all week days (Mon–Sun) in given timezone
 */
export function getAllWeekDays(
  date: Date,
  timeZone: string,
  weekStart: "monday" | "sunday" = "monday"
): Date[] {
  const m = moment.tz(date, timeZone);

  // Compute start and end of week based on chosen start day
  const start =
    weekStart === "sunday"
      ? m.clone().startOf("week")   // Sunday 00:00 local
      : m.clone().startOf("isoWeek"); // Monday 00:00 local

  const end =
    weekStart === "sunday"
      ? m.clone().endOf("week")     // Saturday 23:59:59 local
      : m.clone().endOf("isoWeek"); // Sunday 23:59:59 local

  const days: Date[] = [];
  const current = start.clone();

  while (current.isSameOrBefore(end, "day")) {
    days.push(current.clone().toDate()); // push as Date object (UTC equivalent)
    current.add(1, "day");
  }

  return days;
}

export function formatTimeInTimeZone(
  utcDate: string | Date,
  timeZone: string
): string {
  return moment.utc(utcDate)       // Parse input as UTC
    .tz(timeZone)                 // Convert to target timezone
    .format("HH:mm");             // Format as HH:mm
}


export function convertUTCToTimeZone(utcDate: string | Date, timeZone: string): string {

  const m = moment.utc(utcDate).tz(timeZone);
  // Build a new UTC Date that represents the wall-clock time of the timezone
  const shifted = new Date(
    Date.UTC(
      m.year(),
      m.month(),
      m.date(),
      m.hour(),
      m.minute(),
      m.second(),
      m.millisecond()
    )
  );
  return shifted.toISOString();
}


export function isSameUTCDate(d1: Date | string, d2: Date | string): boolean {
  const date1 = new Date(d1);
  const date2 = new Date(d2);

  return (
    date1.getUTCFullYear() === date2.getUTCFullYear() &&
    date1.getUTCMonth() === date2.getUTCMonth() &&
    date1.getUTCDate() === date2.getUTCDate()
  );
}

export function setTimeInTimeZone(utcDate, timeStr, timeZone) {
  const [hours, minutes] = timeStr.split(":").map(Number);

  // Step 1: Convert UTC to target timezone
  let local = moment.utc(utcDate).tz(timeZone);

  // Step 2: Set the desired time in that timezone
  local = local.clone().hour(hours).minute(minutes).second(0).millisecond(0);

  // Step 3: Convert back to UTC
  const finalUtc = moment.tz(
    `${local.format("YYYY-MM-DD")}T${timeStr}`,
    "YYYY-MM-DDTHH:mm",
    timeZone
  ).utc();

  return finalUtc.toDate();
}



export function getUpcomingShifts(
  shifts: any[] = [],
  timezone: string,
  period: any = "24h"
) {
  const now = moment.tz(timezone);
  let endTime: moment.Moment;

  switch (period) {
    case "24h":
      endTime = moment(now).add(24, "hours");
      break;
    case "7d":
      endTime = moment(now).add(7, "days");
      break;
    default:
      endTime = moment(now).add(24, "hours");
      break;
  }

  return shifts.filter((shift) => {
    const shiftStart = moment.tz(shift.startTime, timezone);
    return shiftStart.isAfter(now) && shiftStart.isSameOrBefore(endTime);
  });
}


export function convertDatesWithTimeZone<T extends Record<string, any>>(
  data: T[],
  timeZone: string
): T[] {
  return data.map((item) => {
    const newItem: any = {};
    
    for (const [key, value] of Object.entries(item)) {
      // Check if the value looks like a date string
      if (
        typeof value === "string" &&
        moment(value, moment.ISO_8601, true).isValid()
      ) {
        newItem[key] = moment.tz(value, timeZone).format(); // ISO string in given tz
      } else {
        newItem[key] = value; // keep original
      }
    }

    return newItem as T;
  });
}


const SHIFT_COLOR_MAP: Record<string, string> = {
  blue: "border-l-4 border-blue-500 text-blue-700 dark:border-blue-400 dark:text-blue-300",
  green: "border-l-4 border-green-500 text-green-700 dark:border-green-400 dark:text-green-300",
  red: "border-l-4 border-red-500 text-red-700 dark:border-red-400 dark:text-red-300",
  yellow: "border-l-4 border-yellow-500 text-yellow-700 dark:border-yellow-400 dark:text-yellow-300",
  purple: "border-l-4 border-purple-500 text-purple-700 dark:border-purple-400 dark:text-purple-300",
};

export const getShiftStyles = (colorValue?: string) => {
  if (!colorValue) {
    return "border-l-4 border-gray-300 text-gray-800 dark:border-gray-500 dark:text-gray-200";
  }
  
  // Extract color name (e.g. bg-blue-100 → blue)
  const match = colorValue.match(/(?:text|bg|border)-(\w+)-\d+/);
  const colorName = match ? match[1] : "blue";

  // Return pre-defined classes from safelist map
  return SHIFT_COLOR_MAP[colorName] || SHIFT_COLOR_MAP.blue;
};
