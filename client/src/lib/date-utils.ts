// Default timezone for Australian businesses
const DEFAULT_TIMEZONE = "Australia/Melbourne";

export function getWeekDates(date: Date): Date[] {
  const monday = new Date(date);
  const dayOfWeek = monday.getDay();
  const diff = monday.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // Adjust when day is Sunday
  monday.setDate(diff);

  const dates: Date[] = [];
  for (let i = 0; i < 7; i++) {
    const day = new Date(monday);
    day.setDate(monday.getDate() + i);
    dates.push(day);
  }
  return dates;
}

export function formatAustralianWeek(date: Date, timeZone: string = DEFAULT_TIMEZONE): string {
  const weekDates = getWeekDates(date);
  const startDate = weekDates[0];
  const endDate = weekDates[6];
  
  const formatOptions: Intl.DateTimeFormatOptions = {
    day: "numeric",
    month: "short",
    timeZone,
  };
  
  const start = startDate.toLocaleDateString("en-AU", formatOptions);
  const end = endDate.toLocaleDateString("en-AU", formatOptions);
  
  return `Week of ${start} - ${end}`;
}

export function formatDayHeader(date: Date, timeZone: string = DEFAULT_TIMEZONE): string {
  return date.toLocaleDateString("en-AU", {
    weekday: "short",
    day: "numeric",
    timeZone,
  });
}

export function formatMobileDayHeader(date: Date, timeZone: string = DEFAULT_TIMEZONE): string {
  return date.toLocaleDateString("en-AU", {
    weekday: "long",
    day: "numeric",
    month: "short",
    timeZone,
  });
}

export function isToday(date: Date, timeZone: string = DEFAULT_TIMEZONE): boolean {
  const today = new Date();
  const localTime = new Date(today.toLocaleString("en-US", { timeZone }));
  
  return (
    date.getDate() === localTime.getDate() &&
    date.getMonth() === localTime.getMonth() &&
    date.getFullYear() === localTime.getFullYear()
  );
}

export function getCurrentAustralianTime(timeZone: string = DEFAULT_TIMEZONE): string {
  return new Date().toLocaleTimeString("en-AU", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone,
  });
}

/**
 * Convert a local time string (HH:mm) on a specific date to UTC
 * @param date The date for the time
 * @param timeString Time in HH:mm format (24-hour)
 * @param timeZone Timezone to convert from (defaults to Australia/Melbourne)
 * @returns UTC Date object
 */
export function convertLocalTimeToUTC(date: Date, timeString: string, timeZone: string = DEFAULT_TIMEZONE): Date {
  const [hours, minutes] = timeString.split(':').map(Number);
  
  // Get the date in YYYY-MM-DD format
  const dateStr = date.toISOString().split('T')[0];
  
  console.log('convertLocalTimeToUTC - Input:', { dateStr, timeString, timeZone });
  
  // For Australian timezone conversion
  if (timeZone.includes('Australia/Melbourne') || timeZone.includes('Australia/Perth')) {
    // Create a base UTC date from the input
    const utcBaseDate = new Date(`${dateStr}T${timeString}:00.000Z`);
    
    console.log('convertLocalTimeToUTC - UTC base date:', utcBaseDate.toISOString());
    
    // Determine offset based on timezone
    let offsetHours;
    if (timeZone.includes('Australia/Perth')) {
      // Perth (AWST) is UTC+8 year-round (no daylight saving)
      offsetHours = 8;
    } else if (timeZone.includes('Australia/Melbourne')) {
      // Melbourne (AEST/AEDT) is UTC+10 in winter, UTC+11 in summer
      offsetHours = 10; // UTC+10 in August (winter)
    }
    
    const offsetMs = offsetHours * 60 * 60 * 1000;
    
    // To convert FROM Australian timezone TO UTC, subtract the offset
    const utcResult = new Date(utcBaseDate.getTime() - offsetMs);
    
    console.log('convertLocalTimeToUTC - Australian timezone conversion:', {
      input: `${dateStr} ${timeString} ${timeZone}`,
      utcBaseDate: utcBaseDate.toISOString(),
      offsetHours: offsetHours,
      utcResult: utcResult.toISOString()
    });
    
    return utcResult;
  }
  
  // For other timezones, return as UTC
  return new Date(`${dateStr}T${timeString}:00.000Z`);
}

/**
 * Convert a UTC time to local time string
 * @param utcDate UTC Date object
 * @param timeZone Timezone to convert to (defaults to Australia/Melbourne)
 * @returns Time string in HH:mm format
 */
export function convertUTCToLocalTime(utcDate: Date, timeZone: string = DEFAULT_TIMEZONE): string {
  return utcDate.toLocaleTimeString("en-AU", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone,
  });
}

/**
 * Convert a UTC date to local date string
 * @param utcDate UTC Date object  
 * @param timeZone Timezone to convert to (defaults to Australia/Melbourne)
 * @returns Date string in YYYY-MM-DD format
 */
export function convertUTCToLocalDate(utcDate: Date, timeZone: string = DEFAULT_TIMEZONE): string {
  return utcDate.toLocaleDateString("en-CA", {
    timeZone,
  });
}

/**
 * Get the timezone from workplace settings or use default
 * @param workplaceSettings Workplace settings object
 * @returns Timezone string
 */
export function getWorkplaceTimezone(workplaceSettings?: any): string {
  return workplaceSettings?.timezone || DEFAULT_TIMEZONE;
}
