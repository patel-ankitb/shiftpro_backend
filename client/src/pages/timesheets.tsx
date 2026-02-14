import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { format, startOfWeek, endOfWeek, startOfDay, endOfDay, addDays, isSameDay } from "date-fns";
import { Calendar, FileSpreadsheet, ChevronLeft, ChevronRight, User } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Sidebar } from "@/components/layout/sidebar";
import { usePublicHolidays } from "@/hooks/use-public-holidays";
import { HolidayIndicator, HolidayBanner } from "@/components/scheduling/holiday-indicator";
import { TimesheetProvider, useTimesheetContext } from "@/components/timesheet/timesheet-context";
import { EditableTimeCell } from "@/components/timesheet/editable-time-cell";
import { BulkEditToolbar } from "@/components/timesheet/bulk-edit-toolbar";

interface TimeEntry {
  id: number;
  employeeId: number;
  shiftId?: number;
  clockIn: string;
  clockOut?: string;
  breakStart?: string;
  breakEnd?: string;
  breakMinutes: number;
  status: string;
  isApproved: boolean;
  approvedBy?: number;
  approvedAt?: string;
  approvalNotes?: string;
  approvedClockIn?: string;
  approvedClockOut?: string;
  approvedBreakMinutes?: number;
  employee: {
    id: number;
    firstName: string;
    lastName: string;
    hourlyRate: string;
  };
  shift?: {
    id: number;
    startTime: string;
    endTime: string;
    breakMinutes: number;
  };
}

interface LeaveRequest {
  id: number;
  employeeId: number;
  startDate: string;
  endDate: string;
  leaveType: string;
  status: string;
  employee: {
    id: number;
    firstName: string;
    lastName: string;
  };
}

interface Employee {
  id: number;
  firstName: string;
  lastName: string;
  hourlyRate: string;
  position: string;
  locationId?: number;
}

export default function Timesheets() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedWeek, setSelectedWeek] = useState(new Date());
  const [selectedLocation, setSelectedLocation] = useState<string>("all");
  const [selectedCells, setSelectedCells] = useState<Set<string>>(new Set());

  // Calculate week dates
  const weekStart = startOfWeek(selectedWeek, { weekStartsOn: 1 }); // Monday
  const weekEnd = endOfWeek(selectedWeek, { weekStartsOn: 1 }); // Sunday
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

  // Fetch employees
  const { data: employees = [] } = useQuery<Employee[]>({
    queryKey: ["/api/employees"],
  });

  // Fetch time entries for the week
  const startDateStr = format(weekStart, "yyyy-MM-dd");
  const endDateStr = format(weekEnd, "yyyy-MM-dd");
  
  const { data: timeEntriesData = [] } = useQuery<TimeEntry[]>({
    queryKey: ["/api/time-entries", startDateStr, endDateStr],
    queryFn: async () => {
      console.log('Making API request for time entries:', startDateStr, 'to', endDateStr);
      const response = await apiRequest(`/api/time-entries?startDate=${startDateStr}&endDate=${endDateStr}`, 'GET');
      const jsonData = await response.json();
      console.log('API response type:', typeof jsonData);
      console.log('API response length:', Array.isArray(jsonData) ? jsonData.length : 'not array');
      console.log('API response:', jsonData);
      return Array.isArray(jsonData) ? jsonData : [];
    },
    staleTime: 0, // Disable caching to ensure fresh data
    gcTime: 0, // Disable garbage collection cache
  });

  // Ensure timeEntries is always an array
  const timeEntries = Array.isArray(timeEntriesData) ? timeEntriesData : [];
  
  // Debug logging
  console.log('Week range:', format(weekStart, "yyyy-MM-dd"), 'to', format(weekEnd, "yyyy-MM-dd"));
  console.log('Time entries found:', timeEntries.length);
  console.log('Time entries data:', timeEntries);

  // Fetch shifts for the week
  const { data: shifts = [] } = useQuery<any[]>({
    queryKey: ["/api/shifts", format(weekStart, "yyyy-MM-dd"), format(weekEnd, "yyyy-MM-dd")],
  });

  // Fetch approved leave requests for the week
  const { data: leaveRequests = [] } = useQuery<LeaveRequest[]>({
    queryKey: ["/api/leave-requests", "approved", format(weekStart, "yyyy-MM-dd"), format(weekEnd, "yyyy-MM-dd")],
  });

  // Fetch locations
  const { data: locations = [] } = useQuery<any[]>({
    queryKey: ["/api/locations"],
  });

  // Public holidays hook
  const { holidays, getHolidayInfo, getHolidayStyles } = usePublicHolidays(selectedWeek.getFullYear());

  // Filter employees by location
  const filteredEmployees = useMemo(() => {
    if (selectedLocation === "all") return employees;
    return employees.filter(emp => emp.locationId?.toString() === selectedLocation);
  }, [employees, selectedLocation]);

  // Approve time entry mutation
  const approveTimeEntryMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      return apiRequest(`/api/time-entries/${id}/approve`, 'POST', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-entries"] });
      toast({
        title: "Time Entry Approved",
        description: "The time entry has been approved successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to approve time entry.",
        variant: "destructive",
      });
    }
  });

  // Bulk approve mutation
  const bulkApproveMutation = useMutation({
    mutationFn: async (timeEntryIds: number[]) => {
      return apiRequest('/api/time-entries/bulk-approve', 'POST', { timeEntryIds });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-entries"] });
      setSelectedCells(new Set());
      toast({
        title: "Time Entries Approved",
        description: "Selected time entries have been approved successfully.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to approve time entries.",
        variant: "destructive",
      });
    }
  });

  const formatTime = (dateString?: string) => {
    if (!dateString) return "--:--";
    return format(new Date(dateString), "HH:mm");
  };

  const formatDuration = (startTime?: string, endTime?: string, breakMinutes: number = 0) => {
    if (!startTime || !endTime) return "--";
    const start = new Date(startTime);
    const end = new Date(endTime);
    const totalMinutes = (end.getTime() - start.getTime()) / (1000 * 60) - breakMinutes;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = Math.floor(totalMinutes % 60);
    return `${hours}h ${minutes}m`;
  };

  const getTimeEntryForDay = (employeeId: number, day: Date) => {
    return timeEntries.find(entry => 
      entry.employeeId === employeeId && 
      isSameDay(new Date(entry.clockIn), day)
    );
  };

  const getScheduledShiftForDay = (employeeId: number, day: Date) => {
    return shifts.find((shift: any) => 
      shift.employeeId === employeeId && 
      isSameDay(new Date(shift.startTime), day)
    );
  };

  const getLeaveForDay = (employeeId: number, day: Date) => {
    return leaveRequests.find(leave => 
      leave.employeeId === employeeId && 
      leave.status === 'approved' &&
      day >= new Date(leave.startDate) && 
      day <= new Date(leave.endDate)
    );
  };

  const getCellId = (employeeId: number, day: Date) => {
    return `${employeeId}-${format(day, "yyyy-MM-dd")}`;
  };

  const handleCellSelect = (cellId: string, isSelected: boolean) => {
    console.log(`handleCellSelect called: cellId=${cellId}, isSelected=${isSelected}`);
    const newSelected = new Set(selectedCells);
    if (isSelected) {
      newSelected.add(cellId);
      console.log(`Added ${cellId} to selection. New size: ${newSelected.size}`);
    } else {
      newSelected.delete(cellId);
      console.log(`Removed ${cellId} from selection. New size: ${newSelected.size}`);
    }
    setSelectedCells(newSelected);
    console.log('Updated selected cells:', Array.from(newSelected));
  };

  const handleApproveSelected = () => {
    console.log('handleApproveSelected called with selected cells:', Array.from(selectedCells));
    const timeEntryIds: number[] = [];
    selectedCells.forEach(cellId => {
      const [employeeId, dateStr] = cellId.split('-');
      const day = new Date(dateStr);
      const entry = getTimeEntryForDay(parseInt(employeeId), day);
      console.log(`Processing cell ${cellId}: employeeId=${employeeId}, date=${dateStr}, entry=`, entry);
      if (entry && !entry.isApproved) {
        timeEntryIds.push(entry.id);
        console.log(`Added entry ID ${entry.id} to approval list`);
      } else if (entry?.isApproved) {
        console.log(`Entry ${entry.id} is already approved`);
      } else {
        console.log(`No entry found for employee ${employeeId} on ${dateStr}`);
      }
    });
    
    console.log('Final time entry IDs to approve:', timeEntryIds);
    if (timeEntryIds.length > 0) {
      console.log('Making bulk approve request...');
      bulkApproveMutation.mutate(timeEntryIds);
    } else {
      console.log('No time entries to approve');
    }
  };

  const handleApproveAll = () => {
    const timeEntryIds = timeEntries
      .filter(entry => !entry.isApproved && entry.clockOut)
      .map(entry => entry.id);
    
    if (timeEntryIds.length > 0) {
      bulkApproveMutation.mutate(timeEntryIds);
    }
  };

  const handleSingleApprove = (timeEntry: TimeEntry) => {
    approveTimeEntryMutation.mutate({
      id: timeEntry.id,
      data: {
        approvedClockIn: timeEntry.clockIn,
        approvedClockOut: timeEntry.clockOut,
        approvedBreakMinutes: timeEntry.breakMinutes,
      }
    });
  };

  const renderTimeCell = (employee: Employee, day: Date) => {
    const cellId = getCellId(employee.id, day);
    const timeEntry = getTimeEntryForDay(employee.id, day);
    const scheduledShift = getScheduledShiftForDay(employee.id, day);
    const leaveEntry = getLeaveForDay(employee.id, day);
    const isSelected = selectedCells.has(cellId);
    const holiday = getHolidayInfo(day);
    const holidayStyles = getHolidayStyles(day);

    // If employee has approved leave
    if (leaveEntry) {
      return (
        <div className="p-2 h-20 bg-orange-50 dark:bg-orange-950 border rounded-lg">
          <div className="flex items-center justify-between h-full">
            <div className="text-sm">
              <div className="font-medium text-orange-700 dark:text-orange-300">
                {leaveEntry.leaveType}
              </div>
              <div className="text-xs text-orange-600 dark:text-orange-400">
                Approved Leave
              </div>
            </div>
            <Badge variant="outline" className="text-xs bg-orange-100 dark:bg-orange-900">
              Leave
            </Badge>
          </div>
        </div>
      );
    }

    // If no time entry and no scheduled shift
    if (!timeEntry && !scheduledShift) {
      return (
        <div 
          className={`p-2 h-20 border rounded-lg relative ${
            holiday ? holidayStyles.className : 'bg-gray-50 dark:bg-gray-900'
          }`}
          style={holiday ? {
            backgroundColor: holidayStyles.backgroundColor,
            borderColor: holidayStyles.borderColor
          } : undefined}
        >
          <div className="flex items-center justify-center h-full text-gray-400 dark:text-gray-600">
            {holiday ? (
              <div className="text-center">
                <div className="text-xs font-medium">{holiday.name}</div>
                <div className="text-xs">Public Holiday</div>
              </div>
            ) : (
              <span className="text-xs">No Schedule</span>
            )}
          </div>
          {holiday && (
            <HolidayIndicator 
              holiday={holiday} 
              className="absolute top-1 right-1" 
              size="sm"
            />
          )}
        </div>
      );
    }

    // Scheduled time vs actual time
    const scheduledStart = scheduledShift?.startTime;
    const scheduledEnd = scheduledShift?.endTime;
    const actualStart = timeEntry?.clockIn;
    const actualEnd = timeEntry?.clockOut;

    return (
      <div className={`p-2 h-20 border rounded-lg relative ${
        isSelected ? 'bg-blue-50 dark:bg-blue-950 border-blue-300' : 
        holiday ? holidayStyles.className : 'bg-white dark:bg-gray-800'
      } ${timeEntry && !timeEntry.isApproved && timeEntry.clockOut ? 'hover:bg-yellow-50 dark:hover:bg-yellow-950' : ''}`}
      style={holiday && !isSelected ? {
        backgroundColor: holidayStyles.backgroundColor,
        borderColor: holidayStyles.borderColor
      } : undefined}>
        {/* Selection checkbox */}
        {timeEntry && !timeEntry.isApproved && timeEntry.clockOut && (
          <Checkbox 
            className="absolute top-1 left-1 w-3 h-3"
            checked={isSelected}
            onCheckedChange={(checked) => handleCellSelect(cellId, checked as boolean)}
          />
        )}

        {/* Approval status */}
        {timeEntry?.isApproved && (
          <Tooltip>
            <TooltipTrigger asChild>
              <CheckCircle className="absolute top-1 right-1 w-4 h-4 text-green-600" />
            </TooltipTrigger>
            <TooltipContent>
              <p>Approved {timeEntry.approvedAt ? format(new Date(timeEntry.approvedAt), "MMM d, HH:mm") : ""}</p>
            </TooltipContent>
          </Tooltip>
        )}

        <div className="flex flex-col h-full justify-between text-xs">
          {/* Display logic based on what data we have */}
          {timeEntry ? (
            // Has actual time entry
            <div className="space-y-1">
              {/* Show actual time prominently */}
              <div className={`${timeEntry.isApproved ? 'text-green-700 dark:text-green-300' : 'text-blue-700 dark:text-blue-300'}`}>
                <div className="font-medium text-sm">
                  {formatTime(actualStart)} - {formatTime(actualEnd)}
                </div>
                {/* Show scheduled time with strikethrough if different */}
                {scheduledShift && (formatTime(actualStart) !== formatTime(scheduledStart) || formatTime(actualEnd) !== formatTime(scheduledEnd)) && (
                  <div className="text-gray-400 line-through text-xs">
                    {formatTime(scheduledStart)} - {formatTime(scheduledEnd)}
                  </div>
                )}
              </div>
              
              {/* Break time display */}
              <div className="text-gray-600 dark:text-gray-400">
                {timeEntry.isApproved && timeEntry.approvedBreakMinutes !== undefined ? (
                  <span>{timeEntry.approvedBreakMinutes} min break</span>
                ) : (
                  <span>{timeEntry.breakMinutes} min break</span>
                )}
                {/* Show scheduled break if different */}
                {scheduledShift && scheduledShift.breakMinutes !== timeEntry.breakMinutes && (
                  <span className="line-through ml-1 text-gray-400">
                    {scheduledShift.breakMinutes}m
                  </span>
                )}
              </div>
            </div>
          ) : scheduledShift ? (
            // Only scheduled, no actual time entry
            <div className="text-gray-600 dark:text-gray-400">
              <div className="font-medium text-sm">
                {formatTime(scheduledStart)} - {formatTime(scheduledEnd)}
              </div>
              <div className="text-xs">
                {scheduledShift.breakMinutes} min break
              </div>
              <div className="text-xs text-gray-500">
                Scheduled
              </div>
            </div>
          ) : null}

          {/* Action button for single approval */}
          {timeEntry && !timeEntry.isApproved && timeEntry.clockOut && (
            <Button
              size="sm"
              variant="outline"
              className="mt-1 h-6 text-xs"
              onClick={() => handleSingleApprove(timeEntry)}
              disabled={approveTimeEntryMutation.isPending}
            >
              Approve
            </Button>
          )}
        </div>

        {/* Holiday indicator */}
        {holiday && (
          <HolidayIndicator 
            holiday={holiday} 
            className="absolute top-1 right-1" 
            size="sm"
          />
        )}
      </div>
    );
  };

  return (
    <div className="flex h-screen bg-gray-50 dark:bg-gray-900">
      {/* <Sidebar /> */}
      
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <div className="bg-white dark:bg-gray-800 shadow-sm border-b p-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <FileSpreadsheet className="w-6 h-6" />
                Timesheets
              </h1>
              <p className="text-gray-600 dark:text-gray-400 mt-1">
                Review and approve employee time entries
              </p>
            </div>

            <div className="flex items-center gap-4">
              {/* Week navigation */}
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedWeek(addDays(selectedWeek, -7))}
                >
                  <ChevronLeft className="w-4 h-4" />
                </Button>
                <div className="text-sm font-medium min-w-40 text-center">
                  {format(weekStart, "MMM d")} - {format(weekEnd, "MMM d, yyyy")}
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedWeek(addDays(selectedWeek, 7))}
                >
                  <ChevronRight className="w-4 h-4" />
                </Button>
              </div>

              {/* Location filter */}
              <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                <SelectTrigger className="w-48">
                  <SelectValue placeholder="All Locations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Locations</SelectItem>
                  {locations.map((location: any) => (
                    <SelectItem key={location.id} value={location.id.toString()}>
                      {location.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Bulk action buttons */}
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleApproveSelected}
                  disabled={selectedCells.size === 0 || bulkApproveMutation.isPending}
                >
                  Approve Selected ({selectedCells.size})
                </Button>
                <Button
                  onClick={handleApproveAll}
                  disabled={bulkApproveMutation.isPending}
                  size="sm"
                >
                  Approve All
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* Holiday Banner - Show if there are holidays in the current week */}
        {holidays && weekDays.some(day => getHolidayInfo(day)) && (
          <div className="px-6 pt-6">
            <HolidayBanner
              holidays={weekDays.map(day => getHolidayInfo(day)).filter((holiday): holiday is NonNullable<typeof holiday> => holiday !== null)}
            />
          </div>
        )}

        {/* Timesheet grid */}
        <div className="flex-1 overflow-auto p-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Week of {format(weekStart, "MMMM d, yyyy")}
              </CardTitle>
              <CardDescription>
                {filteredEmployees.length} employees • {timeEntries.filter(e => !e.isApproved && e.clockOut).length} pending approvals
              </CardDescription>
            </CardHeader>
            <CardContent>
              {/* Days header */}
              <div className="grid grid-cols-8 gap-4 mb-4">
                <div className="font-medium text-gray-900 dark:text-white">Employee</div>
                {weekDays.map(day => {
                  const holiday = getHolidayInfo(day);
                  const holidayStyles = getHolidayStyles(day);
                  
                  return (
                    <div 
                      key={day.toISOString()} 
                      className={`text-center relative ${holiday ? holidayStyles.className : ''}`}
                      style={holiday ? {
                        backgroundColor: holidayStyles.backgroundColor,
                        borderColor: holidayStyles.borderColor,
                        borderRadius: '8px',
                        padding: '8px'
                      } : undefined}
                    >
                      <div className="font-medium text-gray-900 dark:text-white">
                        {format(day, "EEE")}
                      </div>
                      <div className="text-sm text-gray-600 dark:text-gray-400">
                        {format(day, "MMM d")}
                      </div>
                      {holiday && (
                        <HolidayIndicator 
                          holiday={holiday} 
                          className="absolute top-0 right-0" 
                          size="sm"
                        />
                      )}
                    </div>
                  );
                })}
              </div>

              <Separator className="mb-4" />

              {/* Employee rows */}
              <div className="space-y-4">
                {filteredEmployees.map(employee => (
                  <div key={employee.id} className="grid grid-cols-8 gap-4 items-start">
                    {/* Employee info */}
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900 flex items-center justify-center">
                        <User className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                      </div>
                      <div>
                        <div className="font-medium text-gray-900 dark:text-white">
                          {employee.firstName} {employee.lastName}
                        </div>
                        <div className="text-sm text-gray-600 dark:text-gray-400">
                          {employee.position}
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-500">
                          ${employee.hourlyRate}/hr
                        </div>
                      </div>
                    </div>

                    {/* Time cells for each day */}
                    {weekDays.map(day => (
                      <div key={`${employee.id}-${day.toISOString()}`}>
                        {renderTimeCell(employee, day)}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

// Helper functions
const formatTime = (dateTime: string | null | undefined): string => {
  if (!dateTime) return "--:--";
  return format(new Date(dateTime), "HH:mm");
};

const formatDuration = (start: string | null | undefined, end: string | null | undefined, breakMinutes: number = 0): string => {
  if (!start || !end) return "--";
  
  const startTime = new Date(start);
  const endTime = new Date(end);
  const totalMinutes = Math.floor((endTime.getTime() - startTime.getTime()) / (1000 * 60)) - breakMinutes;
  
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  
  return `${hours}h ${minutes}m`;
};
