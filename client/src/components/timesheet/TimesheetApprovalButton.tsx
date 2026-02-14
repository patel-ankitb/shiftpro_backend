import { useState } from "react";
import { Check, CheckCheck, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import moment from "moment-timezone";

interface ApprovalButtonProps {
  weekDays: Date[];
  timeEntries: any[];
  timeZone: string;
  onBulkApprove: (entries: any[]) => Promise<void>;
  getTimeEntriesForDay?: (employeeId: any, day: Date) => any[]; // Updated signature to accept employeeId (even if ignored by fallback)
}

export function TimesheetApprovalButton({
  weekDays,
  timeEntries,
  timeZone,
  onBulkApprove,
  getTimeEntriesForDay,
}: ApprovalButtonProps) {
  const [isApproving, setIsApproving] = useState(false);

  // Get unapproved entries for a specific day using moment-timezone
  const getUnapprovedEntriesForDay = (day: Date) => {
    // Uses the raw timeEntries list passed as prop
    const targetDay = moment.tz(day, timeZone).format("YYYY-MM-DD");
    return timeEntries.filter(entry => {
      if (entry.isApproved) return false;
      const entryDay = moment.tz(entry.clockIn, timeZone).format("YYYY-MM-DD");
      return entryDay === targetDay;
    });
  };

  // Get all unapproved entries for the current week only
  const getAllUnapprovedEntries = () => {
    const weekStart = moment.tz(weekDays[0], timeZone).startOf('day');
    const weekEnd = moment.tz(weekDays[weekDays.length - 1], timeZone).endOf('day');

    return timeEntries.filter(entry => {
      if (entry.isApproved) return false;
      const entryDate = moment.tz(entry.clockIn, timeZone);
      return entryDate.isBetween(weekStart, weekEnd, undefined, '[]');
    });
  };

  // Handle day-wise approval
  const handleDayApproval = async (day: Date) => {
    const entriesToApprove = getUnapprovedEntriesForDay(day);

    if (entriesToApprove.length === 0) {
      return;
    }

    setIsApproving(true);
    try {
      await onBulkApprove(entriesToApprove);
    } catch (error) {
      console.error("Error approving entries:", error);
    } finally {
      setIsApproving(false);
    }
  };

  // Handle all week approval
  const handleWeekApproval = async () => {
    const entriesToApprove = getAllUnapprovedEntries();

    if (entriesToApprove.length === 0) {
      return;
    }

    setIsApproving(true);
    try {
      await onBulkApprove(entriesToApprove);
    } catch (error) {
      console.error("Error approving entries:", error);
    } finally {
      setIsApproving(false);
    }
  };

  const unapprovedCount = getAllUnapprovedEntries().length;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={isApproving || unapprovedCount === 0}
          className="dark:bg-gray-700 dark:border-gray-600"
        >
          {isApproving ? (
            <>
              <div className="w-4 h-4 mr-2 border-2 border-white border-t-transparent rounded-full animate-spin" />
              Approving...
            </>
          ) : (
            <>
              <Check className="w-4 h-4 mr-2" />
              Approve Entries
              {unapprovedCount > 0 && (
                <span className="ml-2 px-2 py-0.5 bg-white text-green-600 dark:bg-green-900 dark:text-white rounded-full text-xs font-semibold">
                  {unapprovedCount}
                </span>
              )}
              <ChevronDown className="w-4 h-4 ml-1" />
            </>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-56 dark:bg-gray-800 dark:border-gray-600">
        <div className="px-2 py-1.5 text-xs font-semibold text-gray-500 dark:text-gray-400">
          APPROVE BY DAY
        </div>

        {weekDays.map((day, index) => {
          const dayEntries = getUnapprovedEntriesForDay(day);
          const dayCount = dayEntries.length;
          const formattedDay = moment.tz(day, timeZone);

          return (
            <DropdownMenuItem
              key={index}
              onClick={() => handleDayApproval(day)}
              disabled={dayCount === 0}
              className="dark:text-white dark:focus:bg-gray-700 cursor-pointer"
            >
              <Check className="w-4 h-4 mr-2" />
              <span className="flex-1">
                {formattedDay.format("ddd, MMM D")}
              </span>
              {dayCount > 0 ? (
                <span className="ml-2 px-2 py-0.5 bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300 rounded-full text-xs font-semibold">
                  {dayCount}
                </span>
              ) : (
                <span className="ml-2 text-xs text-gray-400 dark:text-gray-500">
                  None
                </span>
              )}
            </DropdownMenuItem>
          );
        })}

        <DropdownMenuSeparator className="dark:bg-gray-600" />

        <DropdownMenuItem
          onClick={handleWeekApproval}
          disabled={unapprovedCount === 0}
          className="dark:text-white dark:focus:bg-gray-700 font-semibold cursor-pointer"
        >
          <CheckCheck className="w-4 h-4 mr-2" />
          <span className="flex-1">Approve All Week</span>
          {unapprovedCount > 0 && (
            <span className="ml-2 px-2 py-0.5 bg-green-600 text-white dark:bg-green-700 rounded-full text-xs font-semibold">
              {unapprovedCount}
            </span>
          )}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
