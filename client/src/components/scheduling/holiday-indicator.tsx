import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "lucide-react";
import { format } from "date-fns";
import type { PublicHoliday } from "@shared/schema";

interface HolidayIndicatorProps {
  holiday: PublicHoliday;
  className?: string;
  showTooltip?: boolean;
  size?: "sm" | "md" | "lg";
}

export function HolidayIndicator({ 
  holiday, 
  className = "", 
  showTooltip = true, 
  size = "sm" 
}: HolidayIndicatorProps) {
  const getHolidayColor = (type: string) => {
    switch (type) {
      case "national": return "bg-blue-500";
      case "state": return "bg-green-500";
      case "local": return "bg-orange-500";
      case "workplace": return "bg-purple-500";
      default: return "bg-gray-500";
    }
  };

  const getSizeClasses = (size: string) => {
    switch (size) {
      case "sm": return "w-2 h-2";
      case "md": return "w-3 h-3";
      case "lg": return "w-4 h-4";
      default: return "w-2 h-2";
    }
  };

  const indicator = (
    <div
      className={`${getSizeClasses(size)} ${getHolidayColor(holiday.holidayType)} rounded-full ${className}`}
      aria-label={`Public holiday: ${holiday.name}`}
    />
  );

  if (!showTooltip) return indicator;

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {indicator}
      </TooltipTrigger>
      <TooltipContent side="top" className="max-w-xs">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Calendar className="h-3 w-3" />
            <span className="font-medium">{holiday.name}</span>
          </div>
          <div className="text-xs text-muted-foreground">
            {format(new Date(holiday.date), "EEEE, MMMM d, yyyy")}
          </div>
          {holiday.description && (
            <div className="text-xs">{holiday.description}</div>
          )}
          <Badge variant="outline" className="text-xs">
            {holiday.holidayType || 'national'}
          </Badge>
        </div>
      </TooltipContent>
    </Tooltip>
  );
}

interface HolidayBannerProps {
  holidays: PublicHoliday[];
  className?: string;
}

export function HolidayBanner({ holidays, className = "" }: HolidayBannerProps) {
  const getHolidayStyle = (type: string) => {
    switch (type) {
      case "national": return "bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-900/20 dark:border-blue-800 dark:text-blue-300";
      case "state": return "bg-green-50 border-green-200 text-green-800 dark:bg-green-900/20 dark:border-green-800 dark:text-green-300";
      case "local": return "bg-orange-50 border-orange-200 text-orange-800 dark:bg-orange-900/20 dark:border-orange-800 dark:text-orange-300";
      case "workplace": return "bg-purple-50 border-purple-200 text-purple-800 dark:bg-purple-900/20 dark:border-purple-800 dark:text-purple-300";
      default: return "bg-gray-50 border-gray-200 text-gray-800 dark:bg-gray-900/20 dark:border-gray-800 dark:text-gray-300";
    }
  };

  if (!holidays || holidays.length === 0) {
    return null;
  }

  // If single holiday, show a simple banner
  if (holidays.length === 1) {
    const holiday = holidays[0];
    const holidayType = holiday.holidayType || 'national';
    
    return (
      <div className={`border rounded-lg p-3 ${getHolidayStyle(holidayType)} ${className}`}>
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4" />
          <span className="font-medium">{holiday.name}</span>
          <Badge variant="outline" className="text-xs">
            {holidayType}
          </Badge>
        </div>
        {holiday.description && (
          <p className="text-sm mt-1 opacity-80">{holiday.description}</p>
        )}
      </div>
    );
  }

  // Multiple holidays - show a summary banner
  return (
    <div className={`border rounded-lg p-3 bg-gradient-to-r from-blue-50 to-green-50 border-blue-200 text-blue-800 dark:from-blue-900/20 dark:to-green-900/20 dark:border-blue-800 dark:text-blue-300 ${className}`}>
      <div className="flex items-center gap-2">
        <Calendar className="h-4 w-4" />
        <span className="font-medium">
          {holidays.length === 2 ? `${holidays[0].name} & ${holidays[1].name}` : `${holidays.length} Public Holidays This Week`}
        </span>
      </div>
      <div className="flex gap-2 mt-2 flex-wrap">
        {holidays.map((holiday) => (
          <Badge key={holiday.id} variant="outline" className="text-xs">
            {holiday.name}
          </Badge>
        ))}
      </div>
    </div>
  );
}