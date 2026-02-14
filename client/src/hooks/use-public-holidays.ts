import { useQuery } from "@tanstack/react-query";
import { format, isSameDay } from "date-fns";
import type { PublicHoliday } from "@shared/schema";

export function usePublicHolidays(year?: number) {
  const currentYear = year || new Date().getFullYear();
  
  const { data: holidays = [], isLoading } = useQuery<PublicHoliday[]>({
    queryKey: [`/api/public-holidays?year=${currentYear}`],
  });

  // Helper function to check if a date is a public holiday
  const isPublicHoliday = (date: Date): PublicHoliday | null => {
    return holidays.find(holiday => 
      isSameDay(new Date(holiday.date), date) && holiday.isActive
    ) || null;
  };

  // Helper function to get holiday info for a specific date
  const getHolidayInfo = (date: Date): PublicHoliday | null => {
    return isPublicHoliday(date);
  };

  // Helper function to get holiday styling classes
  const getHolidayStyles = (date: Date) => {
    const holiday = isPublicHoliday(date);
    if (!holiday) return {};

    return {
      backgroundColor: getHolidayBackgroundColor(holiday.holidayType),
      borderColor: getHolidayBorderColor(holiday.holidayType),
      textColor: getHolidayTextColor(holiday.holidayType),
      className: getHolidayClassName(holiday.holidayType)
    };
  };

  // Color scheme for different holiday types
  const getHolidayBackgroundColor = (type: string) => {
    switch (type) {
      case "national": return "rgba(59, 130, 246, 0.1)"; // Blue
      case "state": return "rgba(34, 197, 94, 0.1)"; // Green
      case "local": return "rgba(249, 115, 22, 0.1)"; // Orange
      case "workplace": return "rgba(147, 51, 234, 0.1)"; // Purple
      default: return "rgba(107, 114, 128, 0.1)"; // Gray
    }
  };

  const getHolidayBorderColor = (type: string) => {
    switch (type) {
      case "national": return "rgba(59, 130, 246, 0.3)";
      case "state": return "rgba(34, 197, 94, 0.3)";
      case "local": return "rgba(249, 115, 22, 0.3)";
      case "workplace": return "rgba(147, 51, 234, 0.3)";
      default: return "rgba(107, 114, 128, 0.3)";
    }
  };

  const getHolidayTextColor = (type: string) => {
    switch (type) {
      case "national": return "#1d4ed8";
      case "state": return "#15803d";
      case "local": return "#ea580c";
      case "workplace": return "#7c3aed";
      default: return "#374151";
    }
  };

  const getHolidayClassName = (type: string) => {
    switch (type) {
      case "national": return "holiday-national";
      case "state": return "holiday-state";
      case "local": return "holiday-local";
      case "workplace": return "holiday-workplace";
      default: return "holiday-general";
    }
  };

  return {
    holidays,
    isLoading,
    isPublicHoliday,
    getHolidayInfo,
    getHolidayStyles,
    getHolidayBackgroundColor,
    getHolidayBorderColor,
    getHolidayTextColor,
    getHolidayClassName
  };
}