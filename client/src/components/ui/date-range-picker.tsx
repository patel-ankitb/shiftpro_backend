import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CalendarIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, isToday } from 'date-fns';

import moment from 'moment-timezone';

interface DateRangePickerProps {
  value?: { startDate?: Date; endDate?: Date };
  onChange: (range: { startDate?: Date; endDate?: Date }) => void;
  placeholder?: string;
  className?: string;
  timeZone?: string;
}

export function DateRangePicker({
  value,
  onChange,
  placeholder = "Select date range",
  className,
  timeZone,
}: DateRangePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [startDate, setStartDate] = useState<Date | undefined>(value?.startDate);
  const [endDate, setEndDate] = useState<Date | undefined>(value?.endDate);

  // Sync internal state with value prop when it changes
  React.useEffect(() => {
    setStartDate(value?.startDate);
    setEndDate(value?.endDate);
  }, [value?.startDate, value?.endDate]);

  const handleDateSelect = (date: Date | undefined) => {
    if (!date) return;

    if (!startDate || (startDate && endDate && date > startDate)) {
      // Set as start date if no start date selected, or if date is after current end date
      setStartDate(date);
      setEndDate(undefined);
    } else {
      // Set as end date
      setEndDate(date);
    }
  };

  const handleApply = () => {
    if (startDate && endDate) {
      onChange({
        startDate,
        endDate,
      });
    } else if (startDate) {
      onChange({
        startDate,
        endDate: startDate, // If only one date selected, make it both start and end
      });
    }
    setIsOpen(false);
  };

  const handleClear = () => {
    setStartDate(undefined);
    setEndDate(undefined);
    onChange({ startDate: undefined, endDate: undefined });
  };

  // No longer disabling today's date

  const formatDate = (date: Date) => {
    if (timeZone) {
      return moment.tz(date, timeZone).format("LLL dd, y").replace("dd", "DD"); // note: moment uses DD not dd
    }
    return format(date, "LLL dd, y");
  };

  // Using moment format strings correctly
  const displayFormat = (date: Date) => {
    if (timeZone) {
      return moment.tz(date, timeZone).format("MMM DD, YYYY");
    }
    return format(date, "LLL dd, y");
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          className={cn(
            "w-full justify-center text-center font-normal h-auto p-0 hover:bg-transparent",
            !value?.startDate && "text-muted-foreground",
            className
          )}
        >
          {value?.startDate && value?.endDate ? (
            <>
              {displayFormat(value.startDate)} - {displayFormat(value.endDate)}
            </>
          ) : value?.startDate ? (
            displayFormat(value.startDate)
          ) : (
            <span>{placeholder}</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start">
        <div className="p-4 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">Start Date</label>
              <Calendar
                mode="single"
                selected={startDate}
                onSelect={setStartDate}
                initialFocus
                className="rounded-md border"
                modifiers={{ today: new Date() }}
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium leading-none">End Date</label>
              <Calendar
                mode="single"
                selected={endDate}
                onSelect={setEndDate}
                disabled={!startDate}
                className="rounded-md border"
                modifiers={{ today: new Date() }}
              />
            </div>
          </div>
          <div className="flex justify-between items-center pt-2 border-t">
            <Button variant="outline" onClick={handleClear} size="sm">
              Clear
            </Button>
            <div className="flex space-x-2">
              <Button variant="outline" onClick={() => setIsOpen(false)} size="sm">
                Cancel
              </Button>
              <Button onClick={handleApply} size="sm">
                Apply
              </Button>
            </div>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
