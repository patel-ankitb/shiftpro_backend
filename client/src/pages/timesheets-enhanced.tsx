import { useState, useMemo, useEffect, useRef, useLayoutEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, User, Check, Keyboard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TimesheetProvider, useTimesheetContext } from "@/components/timesheet/timesheet-context";
import { EditableTimeCell } from "@/components/timesheet/editable-time-cell";
import { BulkEditToolbar } from "@/components/timesheet/bulk-edit-toolbar";
import { Employee, Shift, LeaveRequest, TimeEntry, Location, Setting } from "@shared/schema";
import { getAllWeekDays, getEndOfWeek, getStartOfWeek, isSameUTCDate, convertUTCToTimeZone } from "@/utils";
import moment from "moment-timezone";
import { useAuth } from "@/hooks/use-auth";
import { UserAvatar } from "@/components/ui/user-avatar";
import { usePublicHolidays } from "@/hooks/use-public-holidays";
import { HolidayIndicator } from "@/components/scheduling/holiday-indicator";
import Sidebar from "@/components/layout/sidebar";
import { Skeleton } from "@/components/ui/skeleton";
import { TimesheetApprovalButton } from "@/components/timesheet/TimesheetApprovalButton";


function TimesheetContent() {
  const { user } = useAuth();
  const [selectedWeek, setSelectedWeek] = useState(new Date());
  const [selectedLocation, setSelectedLocation] = useState<string>("all");
  const [isBulkEditOpen, setIsBulkEditOpen] = useState(false);
  const [editingCellId, setEditingCellId] = useState<string | null>(null);
  const [focusedCellId, setFocusedCellId] = useState<string | null>(null);
  const theadRef = useRef<HTMLTableSectionElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [theadHeight, setTheadHeight] = useState<number>(0);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const cellRefs = useRef<Map<string, HTMLDivElement>>(new Map());

  const { data: employees = [], isLoading: isGettingEmployee } = useQuery<Employee[]>({
    queryKey: ["/api/employees"],
  });
  const { data: timeEntries = [], isLoading: isGettingTimeEntries } = useQuery<TimeEntry[]>({
    queryKey: ["/api/time-entries"],
  });
  const { data: shifts = [], isLoading: isGettingShifts } = useQuery<Shift[]>({
    queryKey: ["/api/shifts"],
  });
  const { data: leaveRequests = [], isLoading: isGettingLeaves } = useQuery<LeaveRequest[]>({
    queryKey: ["/api/leave-requests"],
  });
  const { data: locations = [] } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });

  const { data: settings = [], } = useQuery<Setting[]>({
    queryKey: ["/api/settings"],
  });

  const weekStartSetting = settings?.find((s) => s.settingKey === "week_start")?.settingValue || 'monday'

  const showProfilePhoto = settings?.find((s) => s.settingKey === "show_employee_photos")?.settingValue

  const needManagerApproval = settings?.find((s) => s.settingKey === "require_leave_approval")?.settingValue

  const {
    updateTimeEntry,
    approveTimeEntry,
    updateNotes,
    selectCell,
    deselectCell,
    selectedCells,
    clearSelection,
    deleteTimeEntry
  } = useTimesheetContext();

  const { getHolidayInfo, getHolidayStyles } = usePublicHolidays();
  ;
  const timeZone = user?.workPlaceTz || "Australia/Melbourne";

  const weekStart = getStartOfWeek(selectedWeek, timeZone, weekStartSetting);
  const weekEnd = getEndOfWeek(selectedWeek, timeZone, weekStartSetting);
  const weekDays = getAllWeekDays(selectedWeek, timeZone, weekStartSetting);

  const clearCell = () => {
    setEditingCellId(null)
    setFocusedCellId(null)
  }

  const goToPreviousWeek = () => {
    clearCell()
    setSelectedWeek((prev) =>
      moment(prev).tz(timeZone).subtract(7, "days").toDate()
    );
  }

  const goToNextWeek = () => {
    clearCell()
    setSelectedWeek((prev) =>
      moment(prev).tz(timeZone).add(7, "days").toDate()
    );
  }

  const goToCurrentWeek = () => {
    clearCell()
    setSelectedWeek(moment().tz(timeZone).toDate());
  }

  const handleBulkApprove = async (entries: any[]) => {
    // Approve all entries in the array
    await Promise.all(
      entries.map(entry => approveTimeEntry(entry, true))
    );
  };

  const getTimeEntriesForDay = (day: Date) => {
    return timeEntries.filter(entry => {
      const entryDay = convertUTCToTimeZone(entry.clockIn, timeZone);
      return isSameUTCDate(entryDay, convertUTCToTimeZone(day, timeZone));
    });
  };

  const filteredEmployees = useMemo(() => {
    if (selectedLocation === "all") return employees;
    return employees.filter(
      (emp) => emp.locationId?.toString() === selectedLocation
    );
  }, [employees, selectedLocation]);

  const getCellId = (employeeId: number, day: Date) =>
    `${employeeId}-${moment.tz(day, timeZone).format("YYYY-MM-DD")}`;;



  const getTimeEntriesForDayCell = (employeeId: number, day: Date) =>
    timeEntries.filter(
      (entry) =>
        entry.employeeId === employeeId &&
        isSameUTCDate(
          convertUTCToTimeZone(entry.clockIn, timeZone),
          convertUTCToTimeZone(day, timeZone)
        )
    ).sort((a, b) => {
      // Logic for "red card" (auto-closed) priority:
      // An entry is "red" if it has no clockOut AND there's another entry for the same employee later.
      const isRed = (entry: any) => {
        if (entry.clockOut) return false;
        const entryInTime = new Date(entry.clockIn).getTime();
        return timeEntries.some(e =>
          e.employeeId === entry.employeeId &&
          e.id !== entry.id &&
          new Date(e.clockIn).getTime() > entryInTime
        );
      };

      const aRed = isRed(a);
      const bRed = isRed(b);

      if (aRed && !bRed) return -1;
      if (!aRed && bRed) return 1;

      // Otherwise sort by clockIn time ascending
      return new Date(a.clockIn).getTime() - new Date(b.clockIn).getTime();
    });

  const getScheduledShiftsForDay = (employeeId: number, day: Date) =>
    shifts.filter(
      (shift) =>
        shift.employeeId === employeeId &&
        isSameUTCDate(
          convertUTCToTimeZone(shift.startTime, timeZone),
          convertUTCToTimeZone(day, timeZone)
        )
    );

  const getLeaveForDay = (
    employeeId: number,
    day: Date,
    timeZone: string,
    needManagerApproval: boolean
  ) => {
    if (!leaveRequests || !Array.isArray(leaveRequests)) return undefined;

    const mDay = moment.tz(day, timeZone).startOf("day");

    return leaveRequests.find((leave: any) => {
      if (leave.employeeId !== employeeId) return false;

      // If approval required, skip non-approved leaves
      if (needManagerApproval && leave.status !== "approved") return false;

      const leaveStart = moment.tz(leave.startDate, timeZone).startOf("day");
      const leaveEnd = moment.tz(leave.endDate, timeZone).endOf("day");

      return mDay.isBetween(leaveStart, leaveEnd, undefined, "[]"); // inclusive
    });
  };
  const handleCellSelect = (cellId: string, isSelected: boolean) => {
    if (isSelected) selectCell(cellId);
    else deselectCell(cellId);
  };

  const handleTimeUpdate = async (timeEntry: any, updates: any) => {
    setEditingCellId(null)
    await updateTimeEntry(timeEntry, updates);
  }

  const handleApprovalToggle = async (timeEntry: any, approved: boolean) =>
    await approveTimeEntry(timeEntry, approved);
  const handleNotesUpdate = async (timeEntry: any, notes: string) =>
    await updateNotes(timeEntry, notes);
  const handleDeleteTimeEntry = async (id: number) =>
    await deleteTimeEntry(id);

  // Scroll cell into view
  const scrollCellIntoView = (cellId: string) => {
    const cellElement = cellRefs.current.get(cellId);
    if (cellElement && scrollContainerRef.current) {
      const container = scrollContainerRef.current;
      const cellRect = cellElement.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();

      // Check if cell is out of view
      if (cellRect.top < containerRect.top || cellRect.bottom > containerRect.bottom) {
        cellElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      if (cellRect.left < containerRect.left || cellRect.right > containerRect.right) {
        cellElement.scrollIntoView({ behavior: 'smooth', inline: 'center' });
      }
    }
  };

  // Navigate to cell
  const navigateToCell = (empIndex: number, dayIndex: number) => {
    if (empIndex >= 0 && empIndex < filteredEmployees.length && dayIndex >= 0 && dayIndex < 7) {
      const newCellId = getCellId(filteredEmployees[empIndex].id, weekDays[dayIndex]);
      setFocusedCellId(newCellId);
      scrollCellIntoView(newCellId);
      return newCellId;
    }
    return null;
  };


  // Enhanced keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't interfere with input fields or shortcuts modal
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || showShortcuts) return;

      const currentCellId = editingCellId || focusedCellId;

      // Week navigation (Ctrl/Cmd + Arrow Left/Right)
      if ((e.ctrlKey || e.metaKey) && e.key === 'ArrowLeft') {
        e.preventDefault();
        goToPreviousWeek();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'ArrowRight') {
        e.preventDefault();
        goToNextWeek();
        return;
      }

      // Today shortcut (Ctrl/Cmd + T)
      if (e.key === 't') {
        e.preventDefault();
        goToCurrentWeek();
        return;
      }

      // Toggle bulk edit mode (Ctrl/Cmd + B)
      if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
        e.preventDefault();
        setIsBulkEditOpen(!isBulkEditOpen);
        return;
      }

      // Escape key handling
      if (e.key === 'Escape') {
        setShowShortcuts(false)
        e.preventDefault();
        if (editingCellId) {
          setEditingCellId(null);
        } else if (isBulkEditOpen) {
          setIsBulkEditOpen(false);
          clearSelection();
        } else if (focusedCellId) {
          setFocusedCellId(null);
        }
        return;
      }

      // Show shortcuts (?)
      if (e.key === 'h') {
        e.preventDefault();
        setShowShortcuts(true);
        return;
      }

      // Cell navigation
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' ', 'a', 'A'].includes(e.key)) {
        e.preventDefault();

        // Initialize focus if needed
        let targetCellId = currentCellId;
        if (!targetCellId && filteredEmployees.length > 0) {
          targetCellId = getCellId(filteredEmployees[0].id, weekDays[0]);
          setFocusedCellId(targetCellId);
          scrollCellIntoView(targetCellId);
          return;
        }

        if (!targetCellId) return;
        const [empIdStr, dateStr] = targetCellId.split(/-(?=\d{4}-\d{2}-\d{2})/);;
        const empId = parseInt(empIdStr);
        const dayIndex = weekDays.findIndex(d => moment.tz(d, timeZone).format("YYYY-MM-DD") === dateStr);
        const empIndex = filteredEmployees.findIndex(e => e.id === empId);

        if (empIndex === -1 || dayIndex === -1) return;

        // Arrow key navigation
        if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
          let newEmpIndex = empIndex;
          let newDayIndex = dayIndex;

          if (e.key === 'ArrowLeft') newDayIndex = Math.max(0, dayIndex - 1);
          else if (e.key === 'ArrowRight') newDayIndex = Math.min(6, dayIndex + 1);
          else if (e.key === 'ArrowUp') newEmpIndex = Math.max(0, empIndex - 1);
          else if (e.key === 'ArrowDown') newEmpIndex = Math.min(filteredEmployees.length - 1, empIndex + 1);

          if (newEmpIndex !== empIndex || newDayIndex !== dayIndex) {
            const newCellId = navigateToCell(newEmpIndex, newDayIndex);
            if (editingCellId && newCellId) {
              setEditingCellId(null); // Exit edit mode when navigating
            }
          }
        }
        // Enter key - Start editing or toggle selection in bulk mode
        else if (e.key === 'Enter') {
          if (isBulkEditOpen) {
            const isSelected = selectedCells.has(targetCellId);
            handleCellSelect(targetCellId, !isSelected);
          } else {
            const dayEntries = getTimeEntriesForDayCell(empId, weekDays[dayIndex]);
            // Logic change: we open edit if there are NO entries or if ANY entry is not approved?
            // For simplicity, just open edit if it's the target cell
            setEditingCellId(targetCellId);
          }
        }
        // Space - Toggle selection in bulk mode or approve/unapprove
        else if (e.key === ' ') {
          if (isBulkEditOpen) {
            const isSelected = selectedCells.has(targetCellId);
            handleCellSelect(targetCellId, !isSelected);
          } else {
            const dayEntries = getTimeEntriesForDayCell(empId, weekDays[dayIndex]);
            // If any unapproved entry exists, try to approve the first one or logic needs to be robust
            const unapproved = dayEntries.find(e => !e.isApproved);
            if (unapproved) {
              handleApprovalToggle(unapproved, true);
            }
          }
        }
        // A key - Quick approve
        else if (e.key === 'a' || e.key === 'A') {
          const dayEntries = getTimeEntriesForDayCell(empId, weekDays[dayIndex]);
          const unapproved = dayEntries.find(e => !e.isApproved);
          if (unapproved) {
            handleApprovalToggle(unapproved, true);
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editingCellId, focusedCellId, filteredEmployees, weekDays, showShortcuts, timeZone, isBulkEditOpen, selectedCells]);

  // Measure header height
  useLayoutEffect(() => {
    const measure = () => {
      const h = theadRef.current?.getBoundingClientRect().height ?? 0;
      setTheadHeight(Math.ceil(h));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [weekDays, filteredEmployees.length]);

  return (
    <div className="flex h-screen  overflow-hidden">
      {/* <Sidebar />p */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className=" shadow-md p-4 sticky top-0 z-30">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Timesheets</h1>
              <p className="text-sm text-muted-foreground dark:text-gray-400">Review and approve employee time entries</p>
            </div>
            <Select value={selectedLocation} onValueChange={setSelectedLocation}>
              <SelectTrigger className="w-52  dark:text-white dark:border-gray-600 shadow-sm">
                <SelectValue placeholder="All Locations" />
              </SelectTrigger>
              <SelectContent className=" dark:border-gray-600">
                <SelectItem value="all" className="dark:text-white dark:focus:bg-gray-600">All Locations</SelectItem>
                {locations.map((location) => (
                  <SelectItem key={location.id} value={location.id.toString()} className="dark:text-white dark:focus:bg-gray-600">
                    {location.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Week Navigation */}
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={goToPreviousWeek} title="Previous Week (Ctrl/⌘ + ←)" className="dark:bg-gray-700 dark:text-white dark:border-gray-600 dark:hover:bg-gray-600">
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <div className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-gray-100 to-gray-200 dark:from-gray-700 dark:to-gray-600 rounded-lg">
                <span className="text-sm font-semibold whitespace-nowrap text-gray-900 dark:text-white">
                  {moment.tz(weekStart, timeZone).format("MMM D")} - {moment.tz(weekEnd, timeZone).format("MMM D, YYYY")}
                </span>
              </div>
              <Button variant="outline" size="sm" onClick={goToNextWeek} title="Next Week (Ctrl/⌘ + →)" className="dark:bg-gray-700 dark:text-white dark:border-gray-600 dark:hover:bg-gray-600">
                <ChevronRight className="w-4 h-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={goToCurrentWeek} className="hidden sm:flex dark:text-white dark:hover:bg-gray-700" title="Go to Today (Ctrl/⌘ + T)">
                Today
              </Button>
            </div>

            <div className="flex items-center gap-2">

              <TimesheetApprovalButton
                weekDays={weekDays}
                timeEntries={timeEntries}
                timeZone={timeZone}  // Pass the timezone
                onBulkApprove={handleBulkApprove}
                getTimeEntriesForDay={getTimeEntriesForDayCell}
              />

              {/* <Button
              variant="outline"
              size="sm"
              onClick={() => setIsBulkEditOpen(!isBulkEditOpen)}
              className={isBulkEditOpen ? "bg-purple-600 text-white hover:bg-purple-700 dark:bg-purple-700 dark:hover:bg-purple-600" : "dark:bg-gray-700 dark:text-white dark:border-gray-600 dark:hover:bg-gray-600"}
              title="Toggle Bulk Edit (Ctrl/⌘ + B)"
            >
              <Check className="w-4 h-4 mr-2" />
              {isBulkEditOpen ? 'Exit Selection' : 'Select Entries'}
            </Button> */}
              {/* <Button variant="outline" size="sm" onClick={() => setShowShortcuts(true)} title="Keyboard Shortcuts (?)" className="dark:bg-gray-700 dark:text-white dark:border-gray-600 dark:hover:bg-gray-600">
              <Keyboard className="w-4 h-4 mr-2" />
              <span className="hidden sm:inline">Shortcuts</span>
            </Button> */}
            </div>
          </div>

          {/* Bulk Edit Toolbar */}
          {isBulkEditOpen && <BulkEditToolbar onClose={() => { setIsBulkEditOpen(false); clearSelection(); }} />}
        </header>

        {/* Calendar Grid */}
        <main className="flex-1 p-1">
          <div className="relative w-full h-full bg-transparent">
            <div
              ref={scrollContainerRef}
              className="w-full h-full max-h-[calc(100vh-200px)] overflow-auto  rounded-lg shadow"
              role="region"
              aria-label="Timesheet calendar"
              tabIndex={0}
            >
              <div className="min-w-max">
                <table className="w-full border-collapse table-auto">
                  <thead ref={theadRef} className="sticky top-0 z-30 ">
                    <tr className="border-b-2 sticky top-0 z-40 border-gray-300 dark:border-gray-600">
                      <th className="p-4 text-left font-semibold border-r border-gray-300 dark:border-gray-600 bg-background sticky left-0 top-0 z-40 text-sm min-w-[220px] shadow-sm">
                        <div className="flex items-center gap-2 text-gray-900 dark:text-white">
                          <User className="w-4 h-4" />
                          Employee
                        </div>
                      </th>
                      {weekDays.map((day, index) => {
                        const localDay = moment.utc(day).tz(timeZone);
                        const isToday = localDay.isSame(moment(), "day");
                        const holiday = getHolidayInfo(day);
                        return (
                          <th key={index} className={`p-4 text-center font-semibold border-r border-gray-300 dark:border-gray-600 text-sm min-w-[150px] sm:min-w-[180px] bg-background`}>
                            <div className={`font-semibold ${isToday ? 'text-blue-600 dark:text-blue-400' : 'text-gray-700 dark:text-gray-200'}`}>
                              {moment(day).tz(timeZone).format("ddd")}
                            </div>
                            <div className={`text-xs font-normal ${isToday ? 'text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'}`}>
                              {moment(day).tz(timeZone).format("MMMM D")}
                            </div>
                            {holiday && <HolidayIndicator holiday={holiday} size="sm" />}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody>
                    {filteredEmployees.map((employee) => (
                      <tr key={employee.id} className="border-b border-gray-200 dark:border-gray-700 dark:bg-background">

                        {isGettingEmployee ? (
                          <td className="p-4 border-r border-gray-300 dark:border-gray-600 bg-background sticky left-0 z-10 shadow-sm">
                            <div className="flex items-center gap-3 min-w-0">
                              {/* Skeleton Avatar */}
                              <Skeleton className="w-10 h-10 rounded-full" />

                              <div className="min-w-0 flex flex-col gap-1">
                                {/* Name skeleton */}
                                <Skeleton className="h-3 w-28 rounded" />
                                {/* Position skeleton */}
                                <Skeleton className="h-3 w-20 rounded" />
                                {/* Hourly rate skeleton */}
                                <Skeleton className="h-3 w-16 rounded" />
                              </div>
                            </div>
                          </td>
                        ) : (
                          <td className="p-4 border-r border-gray-300 dark:border-gray-600 bg-background sticky left-0 z-10 shadow-sm">
                            <div className="flex items-center gap-3 min-w-0">
                              <UserAvatar user={{ firstName: employee?.firstName || "", lastName: employee?.lastName || "", profilePicture: showProfilePhoto ? employee?.profilePhoto : "" }} />
                              <div className="min-w-0 overflow-hidden">
                                <div className="font-semibold text-gray-900 dark:text-white text-sm truncate">{employee.firstName} {employee.lastName}</div>
                                <div className="text-xs text-gray-600 dark:text-gray-400 truncate">{employee.position}</div>
                                <div className="text-xs text-gray-600 dark:text-gray-400 truncate">${employee.hourlyRate}/hr</div>
                              </div>
                            </div>
                          </td>
                        )}
                        {weekDays.map((day) => {
                          const localDay = moment.utc(day).tz(timeZone);
                          const cellId = getCellId(employee.id, localDay.toDate());
                          const dayEntries = getTimeEntriesForDayCell(employee.id, localDay.toDate());
                          const scheduledShifts = getScheduledShiftsForDay(employee.id, localDay.toDate());
                          const leaveEntry = getLeaveForDay(employee.id, localDay.toDate(), timeZone, needManagerApproval);
                          const isSelected = selectedCells.has(cellId);
                          const holiday = getHolidayInfo(localDay.toDate());
                          const holidayStyles = getHolidayStyles(localDay.toDate());
                          const isToday = localDay.isSame(moment(), "day")
                          const isFocused = focusedCellId === cellId;

                          return (
                            <td
                              key={cellId}
                              className={`p-2 border-r border-gray-300 dark:border-gray-600 align-top ${isToday ? 'bg-blue-50 dark:bg-blue-900/20' : ''} min-w-[150px] sm:min-w-[180px] ${isFocused ? 'ring-2 ring-blue-500 dark:ring-blue-400 ring-inset' : ''} `}
                              ref={(el) => {
                                if (el) cellRefs.current.set(cellId, el);
                                else cellRefs.current.delete(cellId);
                              }}
                            >
                              {isGettingTimeEntries || isGettingLeaves || isGettingShifts ? (
                                // ------------------ PROPER SKELETON ------------------
                                <div className="flex flex-col gap-2 py-1">
                                  <Skeleton className="h-4 w-24 rounded" />  {/* Time or status */}
                                  <Skeleton className="h-4 w-20 rounded" />  {/* Notes or leave */}
                                  <Skeleton className="h-3 w-16 rounded" />  {/* Mini text */}
                                </div>
                              ) : (
                                <EditableTimeCell
                                  employee={employee as any}
                                  day={day}
                                  dayEntries={dayEntries}
                                  scheduledShifts={scheduledShifts || []}
                                  leaveEntry={leaveEntry}
                                  isSelected={isSelected}
                                  isHoliday={!!holiday}
                                  holidayStyles={holiday ? { className: holidayStyles?.className || "", backgroundColor: holidayStyles?.backgroundColor || "", borderColor: holidayStyles?.borderColor || "" } : undefined}
                                  timeEntries={timeEntries as any}
                                  onCellSelect={handleCellSelect}
                                  onTimeUpdate={handleTimeUpdate}
                                  onApprovalToggle={handleApprovalToggle}
                                  onNotesUpdate={handleNotesUpdate}
                                  isBulkEditOpen={isBulkEditOpen}
                                  isEditing={editingCellId === cellId}
                                  isFocused={isFocused}
                                  onEditStart={() => {
                                    setEditingCellId(cellId);
                                    setFocusedCellId(cellId);
                                  }}
                                  onEditCancel={() => setEditingCellId(null)}
                                  onDelete={handleDeleteTimeEntry}
                                />)}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </main>

        {/* Enhanced Shortcuts Modal */}
        {showShortcuts && (
          <div className="fixed inset-0 bg-black bg-opacity-50 dark:bg-opacity-70 flex items-center justify-center z-50 p-4" onClick={() => setShowShortcuts(false)}>
            <div className="bg-white dark:bg-gray-800 rounded-lg p-6 w-full max-w-2xl shadow-xl max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
              <h2 className="text-2xl font-bold mb-6 flex items-center gap-2 text-gray-900 dark:text-white">
                <Keyboard className="w-6 h-6" />
                Keyboard Shortcuts
              </h2>

              <div className="space-y-6">
                <div>
                  <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-3 text-lg">Week Navigation</h3>
                  <div className="space-y-2 text-sm bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                    <div className="flex justify-between items-center text-gray-900 dark:text-gray-200">
                      <span>Previous week</span>
                      <kbd className="px-3 py-1.5 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded text-xs font-mono shadow-sm">Ctrl/⌘ + ←</kbd>
                    </div>
                    <div className="flex justify-between items-center text-gray-900 dark:text-gray-200">
                      <span>Next week</span>
                      <kbd className="px-3 py-1.5 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded text-xs font-mono shadow-sm">Ctrl/⌘ + →</kbd>
                    </div>
                    <div className="flex justify-between items-center text-gray-900 dark:text-gray-200">
                      <span>Go to current week</span>
                      <kbd className="px-3 py-1.5 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded text-xs font-mono shadow-sm">Ctrl/⌘ + T</kbd>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-3 text-lg">Cell Navigation</h3>
                  <div className="space-y-2 text-sm bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                    <div className="flex justify-between items-center text-gray-900 dark:text-gray-200">
                      <span>Move between days</span>
                      <div className="flex gap-1">
                        <kbd className="px-3 py-1.5 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded text-xs font-mono shadow-sm">←</kbd>
                        <kbd className="px-3 py-1.5 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded text-xs font-mono shadow-sm">→</kbd>
                      </div>
                    </div>
                    <div className="flex justify-between items-center text-gray-900 dark:text-gray-200">
                      <span>Move between employees</span>
                      <div className="flex gap-1">
                        <kbd className="px-3 py-1.5 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded text-xs font-mono shadow-sm">↑</kbd>
                        <kbd className="px-3 py-1.5 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded text-xs font-mono shadow-sm">↓</kbd>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-3 text-lg">Editing & Actions</h3>
                  <div className="space-y-2 text-sm bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                    <div className="flex justify-between items-center text-gray-900 dark:text-gray-200">
                      <span>Edit time entry / Toggle selection (bulk mode)</span>
                      <kbd className="px-3 py-1.5 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded text-xs font-mono shadow-sm">Enter</kbd>
                    </div>
                    <div className="flex justify-between items-center text-gray-900 dark:text-gray-200">
                      <span>Quick approve / Toggle selection (bulk mode)</span>
                      <kbd className="px-3 py-1.5 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded text-xs font-mono shadow-sm">Space</kbd>
                    </div>
                    <div className="flex justify-between items-center text-gray-900 dark:text-gray-200">
                      <span>Approve entry</span>
                      <kbd className="px-3 py-1.5 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded text-xs font-mono shadow-sm">A</kbd>
                    </div>
                    <div className="flex justify-between items-center text-gray-900 dark:text-gray-200">
                      <span>Cancel / Exit mode</span>
                      <kbd className="px-3 py-1.5 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded text-xs font-mono shadow-sm">Esc</kbd>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-3 text-lg">Bulk Operations</h3>
                  <div className="space-y-2 text-sm bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                    <div className="flex justify-between items-center text-gray-900 dark:text-gray-200">
                      <span>Toggle bulk edit mode</span>
                      <kbd className="px-3 py-1.5 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded text-xs font-mono shadow-sm">Ctrl/⌘ + B</kbd>
                    </div>
                    <div className="flex justify-between items-center text-gray-900 dark:text-gray-200">
                      <span>Exit bulk mode</span>
                      <kbd className="px-3 py-1.5 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded text-xs font-mono shadow-sm">Esc</kbd>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold text-gray-700 dark:text-gray-300 mb-3 text-lg">While Editing</h3>
                  <div className="space-y-2 text-sm bg-gray-50 dark:bg-gray-700 p-4 rounded-lg">
                    <div className="flex justify-between items-center text-gray-900 dark:text-gray-200">
                      <span>Move to next field</span>
                      <kbd className="px-3 py-1.5 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded text-xs font-mono shadow-sm">Enter</kbd>
                    </div>
                    <div className="flex justify-between items-center text-gray-900 dark:text-gray-200">
                      <span>Save and close</span>
                      <kbd className="px-3 py-1.5 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded text-xs font-mono shadow-sm">Tab</kbd>
                    </div>
                    <div className="flex justify-between items-center text-gray-900 dark:text-gray-200">
                      <span>Cancel editing</span>
                      <kbd className="px-3 py-1.5 bg-white dark:bg-gray-600 border border-gray-300 dark:border-gray-500 rounded text-xs font-mono shadow-sm">Esc</kbd>
                    </div>
                  </div>
                </div>


              </div>



              <Button onClick={() => setShowShortcuts(false)} className="w-full mt-6 dark:bg-blue-600 dark:hover:bg-blue-700">Close (Esc)</Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

}

export default function TimesheetsEnhanced() {
  const { data: timeEntries = [] } = useQuery<TimeEntry[]>({
    queryKey: ["/api/time-entries"],
  });
  return (
    <TimesheetProvider timeEntries={timeEntries as any}>
      <TimesheetContent />
    </TimesheetProvider>
  );
}
