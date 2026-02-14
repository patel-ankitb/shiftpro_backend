import { useState, useRef, useEffect, useMemo } from "react";
import { parseISO } from "date-fns";
import { CheckCircle, Edit3, MessageSquare, X, Check, Loader2, Clock, UserCheck, PlaneTakeoff, ChevronLeft, ChevronRight, AlertTriangle, Plus, MoreVertical, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { convertUTCToLocalTime } from "@/lib/date-utils";
import { setTimeInTimeZone } from "@/utils";
import { useAuth } from "@/hooks/use-auth";
import moment from "moment-timezone";

export function EditableTimeCell({
  employee,
  day,
  dayEntries = [], // Array of time entries for the day
  scheduledShifts = [], // Array of scheduled shifts
  leaveEntry,
  isSelected,
  isHoliday,
  holidayStyles,
  onCellSelect,
  onTimeUpdate,
  onApprovalToggle,
  onNotesUpdate,
  isBulkEditOpen,
  onEditCancel,
  onEditStart,
  isEditing,
  onDelete, // New prop
  timeEntries = [] // All time entries to check for upcoming
}: any) {

  const { user } = useAuth();
  const [currentIndex, setCurrentIndex] = useState(0);

  // Clamp index immediately for render to prevent flicker when deleting
  const safeCurrentIndex = dayEntries && currentIndex >= dayEntries.length
    ? Math.max(0, dayEntries.length - 1)
    : currentIndex;

  const [shiftIndex, setShiftIndex] = useState(0); // For scheduled shifts navigation
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [showActions, setShowActions] = useState(false);
  const [editData, setEditData] = useState({ startTime: "", endTime: "", breakMinutes: 0, notes: "" });
  const { toast } = useToast();
  const startTimeRef = useRef<HTMLInputElement>(null);
  const notesRef = useRef<HTMLTextAreaElement>(null);

  const timezone = user?.workPlaceTz || "Australia/Melbourne";
  // Unique cell ID now includes current index to differentiate multiple entries in same day if needed, 
  // but for selection we use the day-employee combo.
  const cellId = `${employee.id}-${moment.tz(day, timezone).format("YYYY-MM-DD")}`;

  const currentEntry = dayEntries && dayEntries.length > 0 ? dayEntries[safeCurrentIndex] : null;

  // Initialize edit data when entry or index changes
  useEffect(() => {
    // When entries change (e.g. deletion), ensure currentIndex is valid in state too
    if (dayEntries && dayEntries.length > 0) {
      if (currentIndex >= dayEntries.length) {
        setCurrentIndex(Math.max(0, dayEntries.length - 1));
      }
    } else {
      // If entries became empty, reset to 0
      if (currentIndex !== 0) setCurrentIndex(0);
    }
  }, [dayEntries, currentIndex]);

  useEffect(() => {
    if (isAddingNew) return; // Don't override if adding new

    if (currentEntry) {
      setEditData({
        startTime: currentEntry.clockIn ? convertUTCToLocalTime(parseISO(currentEntry.clockIn), timezone) : "",
        endTime: currentEntry.clockOut ? convertUTCToLocalTime(parseISO(currentEntry.clockOut), timezone) : "",
        breakMinutes: currentEntry.breakMinutes || 0,
        notes: currentEntry.notes || "",
      });
    } else if (scheduledShifts && scheduledShifts.length > 0) {
      const scheduledShift = scheduledShifts[shiftIndex];
      setEditData({
        startTime: convertUTCToLocalTime(parseISO(scheduledShift.startTime), timezone),
        endTime: convertUTCToLocalTime(parseISO(scheduledShift.endTime), timezone),
        breakMinutes: scheduledShift.breakMinutes || 0,
        notes: "",
      });
    }
  }, [currentEntry, scheduledShifts, timezone, currentIndex, shiftIndex, isAddingNew]);

  const handleAddNew = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsAddingNew(true);
    setEditData({ startTime: "", endTime: "", breakMinutes: 0, notes: "" });
    onEditStart();
  };

  const handleNextShift = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (scheduledShifts && shiftIndex < scheduledShifts.length - 1) {
      setShiftIndex(shiftIndex + 1);
    }
  };

  const handlePrevShift = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (scheduledShifts && shiftIndex > 0) {
      setShiftIndex(shiftIndex - 1);
    }
  };

  const handleNextEntry = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (dayEntries && currentIndex < dayEntries.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  const handlePrevEntry = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (dayEntries && currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  const formatTime = (dateString?: string | null) => {
    if (!dateString) return "--:--";
    return convertUTCToLocalTime(parseISO(dateString), timezone);
  };

  const calculateDuration = (start?: string | null, end?: string | null, breakMinutes: number = 0) => {
    if (!start || !end) return "--";
    const startTime = parseISO(start);
    const endTime = parseISO(end);
    const totalMinutes = Math.floor((endTime.getTime() - startTime.getTime()) / (1000 * 60)) - breakMinutes;
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;

    // Check for negative duration or zero duration which might indicate issue depending on context
    if (totalMinutes <= 0 && start !== end) return "0h 0m";

    return `${hours}h ${minutes}m`;
  };

  const handleEditCancel = () => {
    setIsAddingNew(false);
    onEditCancel();
    // Reset to original data
    if (currentEntry) {
      setEditData({
        startTime: currentEntry.clockIn ? convertUTCToLocalTime(parseISO(currentEntry.clockIn), timezone) : "",
        endTime: currentEntry.clockOut ? convertUTCToLocalTime(parseISO(currentEntry.clockOut), timezone) : "",
        breakMinutes: currentEntry.breakMinutes || 0,
        notes: currentEntry.notes || "",
      });
    }
  };

  const handleEditSave = async () => {
    if (!editData.startTime || !editData.endTime) {
      toast({
        title: "Validation Error",
        description: "Please enter both start and end times.",
        variant: "destructive"
      });
      return;
    }

    setIsSaving(true);
    try {
      const clockInUTC = setTimeInTimeZone(day, editData.startTime, timezone);
      const clockOutUTC = setTimeInTimeZone(day, editData.endTime, timezone);

      // Check for overlaps
      const hasOverlap = dayEntries.some(entry => {
        if (!isAddingNew && currentEntry && entry.id === currentEntry.id) return false;

        if (!entry.clockIn || !entry.clockOut) return false;

        const entryStart = parseISO(entry.clockIn).getTime();
        const entryEnd = parseISO(entry.clockOut).getTime();
        const newStart = clockInUTC.getTime();
        const newEnd = clockOutUTC.getTime();

        return (newStart < entryEnd && newEnd > entryStart);
      });

      if (hasOverlap) {
        toast({
          title: "Overlap Error",
          description: "Time entry cannot overlap with existing entries.",
          variant: "destructive"
        });
        setIsSaving(false);
        return;
      }

      const entryToUpdate = (isAddingNew || !currentEntry) ? {
        id: 0,
        employeeId: employee.id,
        clockIn: clockInUTC.toISOString(),
        clockOut: clockOutUTC.toISOString(),
        breakMinutes: editData.breakMinutes,
        notes: editData.notes,
        isApproved: false,
        approvedAt: null,
        approvedClockIn: null,
        approvedClockOut: null,
        approvedBreakMinutes: null,
      } : currentEntry;

      await onTimeUpdate(entryToUpdate, {
        startTime: clockInUTC.toISOString(),
        endTime: clockOutUTC.toISOString(),
        breakMinutes: editData.breakMinutes,
        notes: editData.notes,
      });

      setIsAddingNew(false);
      onEditCancel();
      toast({
        title: "Time Updated",
        description: currentEntry ? "Time entry updated successfully." : "Time entry created successfully."
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update time entry.",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleNotesEdit = () => {
    if (!currentEntry) return;
    setIsEditingNotes(true);
    setTimeout(() => notesRef.current?.focus(), 0);
  };

  const handleNotesSave = async () => {
    if (!currentEntry) return;
    setIsSaving(true);
    try {
      await onNotesUpdate(currentEntry, editData.notes);
      setIsEditingNotes(false);
      toast({ title: "Notes Updated", description: "Notes have been saved successfully." });
    } catch (error) {
      toast({ title: "Error", description: "Failed to save notes.", variant: "destructive" });
    } finally {
      setIsSaving(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (isEditing) {
        handleEditSave();
      } else if (isEditingNotes) {
        handleNotesSave();
      }
    } else if (e.key === "Escape") {
      if (isEditing) {
        handleEditCancel();
      } else if (isEditingNotes) {
        setIsEditingNotes(false);
      }
    }
  };

  // Check if entry is auto-closed (missing clockOut)
  // Logic change: show red card ONLY if there's no clockOut AND there's an upcoming entry for the same employee
  const isAutoClosed = useMemo(() => {
    if (!currentEntry || currentEntry.clockOut) return false;

    // Check if there is any entry for the same employee that started AFTER this one's clockIn
    const currentClockInTime = new Date(currentEntry.clockIn).getTime();
    return timeEntries.some((entry: any) =>
      entry.employeeId === employee.id &&
      entry.id !== currentEntry.id &&
      new Date(entry.clockIn).getTime() > currentClockInTime
    );
  }, [currentEntry, timeEntries, employee.id]);

  // Leave entry
  if (leaveEntry) {
    return (
      <div className="rounded-lg transition-all border-l-4 border-red-400 bg-red-50 text-red-800 dark:border-red-600 dark:bg-red-900/30 dark:text-red-200 text-sm font-medium px-4 py-2 shadow-sm">
        <div className="flex items-center justify-between h-full">
          <div className="text-sm">
            <div className="font-semibold text-orange-800 dark:text-orange-300 mb-1">
              {leaveEntry.leaveType ? `${leaveEntry.leaveType.charAt(0).toUpperCase()}${leaveEntry.leaveType.slice(1)} leave` : 'Leave'}
            </div>
            <div className="text-xs text-orange-800 dark:text-orange-300 flex items-center gap-1">
              <PlaneTakeoff className="w-3 h-3" />
              Approved Leave
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Editing mode
  if (isEditing) {
    return (
      <div
        className="bg-white dark:bg-gray-700 border-2 border-blue-500 dark:border-blue-400 rounded-lg p-2 shadow-lg scale-105 z-50 relative"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyPress}
      >
        <div className="space-y-1">
          <div className="flex items-center">
            <label className="text-xs text-gray-600 dark:text-gray-300 w-8">Start:</label>
            <Input
              ref={startTimeRef}
              type="time"
              value={editData.startTime}
              onChange={(e) => setEditData({ ...editData, startTime: e.target.value })}
              className="h-7 text-xs dark:bg-gray-600 dark:text-white dark:border-gray-500  w-fit"
              autoFocus
            />
          </div>
          <div className="flex items-center">
            <label className="text-xs text-gray-600 dark:text-gray-300 w-8">End:</label>
            <Input
              type="time"
              value={editData.endTime}
              onChange={(e) => setEditData({ ...editData, endTime: e.target.value })}
              className="h-7 text-xs dark:bg-gray-600 dark:text-white dark:border-gray-500 w-fit"
            />
          </div>
          <div className="flex items-center gap-1">
            <label className="text-xs text-gray-600 dark:text-gray-300 w-8">Break:</label>
            <Input
              type="number"
              value={editData.breakMinutes}
              onChange={(e) => setEditData({ ...editData, breakMinutes: parseInt(e.target.value) || 0 })}
              className="h-7 text-xs w-16 dark:bg-gray-600 dark:text-white dark:border-gray-500"
              min="0"
            />

            {/* save/cancel */}
            <div className="flex items-center gap-1 ml-auto">
              <Button
                size="sm"
                className="h-7 w-7 p-0 rounded-md bg-blue-600 hover:bg-blue-700 text-white"
                onClick={handleEditSave}
                disabled={isSaving}
                title="Save"
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-7 p-0 rounded-md hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400"
                onClick={handleEditCancel}
                disabled={isSaving}
                title="Cancel"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Empty cell with scheduled shift
  const scheduledShift = scheduledShifts && scheduledShifts.length > 0 ? scheduledShifts[shiftIndex] : null;

  if (!currentEntry && scheduledShift) {
    return (
      <div
        className={cn(
          "p-3 min-h-15 border-2 rounded-xl cursor-pointer transition-all relative group",
          isSelected
            ? "bg-blue-50 dark:bg-blue-900/30 border-blue-400 dark:border-blue-500"
            : "bg-gray-50 dark:bg-gray-700 border-gray-200 dark:border-gray-600 hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20"
        )}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={onEditStart}
      >
        {isBulkEditOpen && (
          <Checkbox
            className="absolute top-2 left-2 w-4 h-4 dark:border-gray-400"
            checked={isSelected}
            onCheckedChange={(checked) => onCellSelect(cellId, checked)}
            onClick={(e) => e.stopPropagation()}
          />
        )}
        <div className="flex flex-col h-full justify-between text-xs">
          <div>
            <div className="font-semibold text-sm flex items-center gap-1.5 text-gray-700 dark:text-gray-200">
              <Clock className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              {formatTime(scheduledShift.startTime)} - {formatTime(scheduledShift.endTime)}
            </div>
            <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 flex items-center gap-1">
              <Badge variant="secondary" className="text-[10px] px-1.5 py-0 dark:bg-gray-600 dark:text-gray-200">Scheduled</Badge>
              <span>• {scheduledShift.breakMinutes || 0} min break</span>
            </div>
          </div>

          {/* Navigation for multiple scheduled shifts */}
          {scheduledShifts.length > 1 && (
            <div className="absolute -bottom-2.5 left-0 right-0 flex justify-center z-30 opacity-0 hover:opacity-100 transition-opacity group-hover:opacity-100" onClick={(e) => e.stopPropagation()}>
              <div className="flex items-center gap-1 bg-white dark:bg-gray-800 shadow-sm border rounded-full px-1 py-0.5">
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-4 w-4 p-0 rounded-full"
                  onClick={handlePrevShift}
                  disabled={shiftIndex === 0}
                >
                  <ChevronLeft className="h-3 w-3" />
                </Button>
                <span className="text-[9px] text-gray-500 font-medium px-1 select-none">
                  {shiftIndex + 1}/{scheduledShifts.length}
                </span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-4 w-4 p-0 rounded-full"
                  onClick={handleNextShift}
                  disabled={shiftIndex === scheduledShifts.length - 1}
                >
                  <ChevronRight className="h-3 w-3" />
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Empty cell
  if (!currentEntry && (!scheduledShifts || scheduledShifts.length === 0)) {
    return (
      <button
        onClick={onEditStart}
        className="w-full p-3 min-h-15 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-xl hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 transition-colors"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className="flex flex-col items-center justify-center h-full">
          <span className="text-xs font-medium text-gray-400 dark:text-gray-500">No Schedule</span>
          <Edit3 className={`h-4 w-4 mt-1 ${isHovered ? 'text-blue-600 dark:text-blue-400' : 'text-gray-300 dark:text-gray-600'}`} />
        </div>
      </button>
    );
  }

  // Display mode with time entry
  const duration = calculateDuration(currentEntry?.clockIn, currentEntry?.clockOut, currentEntry?.breakMinutes);

  return (
    <div
      className={cn(
        "p-2 min-h-15 rounded-xl relative border-l-4 transition-all group",
        isAutoClosed
          ? "bg-red-50 dark:bg-red-900/20 border-red-500" // Error state for auto-closed
          : currentEntry?.isApproved
            ? "bg-green-50 dark:bg-green-900/30 border-green-500 dark:border-green-600"
            : isSelected
              ? "bg-blue-100 dark:bg-blue-900/40 border-blue-500 dark:border-blue-400"
              : "bg-gray-50 dark:bg-gray-700 border-blue-400 dark:border-blue-500 hover:bg-gray-100 dark:hover:bg-gray-600"
      )}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => { setIsHovered(false); setShowActions(false); }}
    >
      {isBulkEditOpen && !currentEntry?.isApproved && (
        <Checkbox
          className="absolute top-2 left-2 w-4 h-4 dark:border-gray-400"
          checked={isSelected}
          onCheckedChange={(checked) => onCellSelect(cellId, checked)}
        />
      )}

      {currentEntry?.isApproved && (
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="absolute top-2 right-2 w-5 h-5 bg-green-500 dark:bg-green-600 rounded-full flex items-center justify-center">
              <CheckCircle className="w-3.5 h-3.5 text-white" />
            </div>
          </TooltipTrigger>
          <TooltipContent className="text-xs">
            Approved {currentEntry.approvedAt ? moment.tz(currentEntry.approvedAt, timezone).format("MMM D, HH:mm") : ""}
          </TooltipContent>
        </Tooltip>
      )}

      {/* Auto-closed Indicator */}
      {isAutoClosed && (
        <div className="absolute top-2 right-2 z-[10]">
          <Tooltip>
            <TooltipTrigger>
              <AlertTriangle className="h-4 w-4 text-red-500" />
            </TooltipTrigger>
            <TooltipContent>
              <p>System Auto-closed (Forgot to clock out)</p>
            </TooltipContent>
          </Tooltip>
        </div>
      )}

      {isHovered && !isEditing && !currentEntry?.isApproved && !isAutoClosed && (
        <div className="absolute top-2 right-2 flex gap-1 z-20">
          {!showActions ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-7 w-7 p-0 bg-white dark:bg-gray-600 shadow-md rounded-lg hover:bg-gray-100 dark:hover:bg-gray-500"
                  onClick={(e) => { e.stopPropagation(); setShowActions(true); }}
                >
                  <MoreVertical className="h-4 w-4 text-gray-600 dark:text-gray-300" />
                </Button>
              </TooltipTrigger>
              <TooltipContent className="text-xs">Actions</TooltipContent>
            </Tooltip>
          ) : (
            <>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 w-7 p-0 bg-white dark:bg-gray-600 shadow-md rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900"
                    onClick={(e) => { e.stopPropagation(); onEditStart(); setShowActions(false); }}
                  >
                    <Edit3 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="text-xs">Edit time</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 w-7 p-0 bg-white dark:bg-gray-600 shadow-md rounded-lg hover:bg-green-50 dark:hover:bg-green-900"
                    onClick={(e) => { e.stopPropagation(); onApprovalToggle(currentEntry, !currentEntry?.isApproved); setShowActions(false); }}
                    disabled={isSaving}
                  >
                    {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <UserCheck className="h-3.5 w-3.5 text-green-600 dark:text-green-400" />}
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="text-xs">Approve</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 w-7 p-0 bg-white dark:bg-gray-600 shadow-md rounded-lg hover:bg-purple-50 dark:hover:bg-purple-900"
                    onClick={(e) => { e.stopPropagation(); handleNotesEdit(); setShowActions(false); }}
                  >
                    <MessageSquare className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="text-xs">Add notes</TooltipContent>
              </Tooltip>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 w-7 p-0 bg-white dark:bg-gray-600 shadow-md rounded-lg hover:bg-red-50 dark:hover:bg-red-900"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (onDelete && currentEntry) {
                        onDelete(currentEntry.id);
                      }
                      setShowActions(false);
                    }}
                    disabled={isSaving}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-red-600 dark:text-red-400" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent className="text-xs">Delete entry</TooltipContent>
              </Tooltip>
            </>
          )}
        </div>
      )}

      {/* If auto-closed allow edit to fix it */}
      {isHovered && !isEditing && isAutoClosed && (
        <div className="absolute top-2 right-8 flex gap-1 z-20">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-7 p-0 bg-white dark:bg-gray-600 shadow-md rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900"
                onClick={(e) => { e.stopPropagation(); onEditStart(); }}
              >
                <Edit3 className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Correct this entry</TooltipContent>
          </Tooltip>
        </div>
      )}

      <div className="flex flex-col h-full justify-between text-xs">
        {isEditingNotes ? (
          /* Notes edit mode */
          <div className="space-y-1.5" onKeyDown={handleKeyPress}>
            <Textarea
              ref={notesRef}
              value={editData.notes}
              onChange={(e) => setEditData({ ...editData, notes: e.target.value })}
              className="h-12 text-xs resize-none rounded-lg border-purple-300 focus:ring-2 focus:ring-purple-500 dark:bg-gray-600 dark:border-gray-500"
              placeholder="Add notes..."
            />
            <div className="flex gap-1.5 justify-end">
              <Button
                size="sm"
                className="h-6 px-2 bg-purple-600 hover:bg-purple-700 rounded-lg text-white text-[10px]"
                onClick={handleNotesSave}
                disabled={isSaving}
              >
                {isSaving ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <>
                    <Check className="h-3 w-3 mr-1" />
                    Save
                  </>
                )}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                className="h-6 w-6 p-0 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/30"
                onClick={() => setIsEditingNotes(false)}
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          </div>
        ) : (
          /* Display mode */
          <div className="space-y-1.5 cursor-pointer" onClick={!currentEntry?.isApproved ? onEditStart : undefined}>
            <div className={cn(
              "cursor-pointer",
              currentEntry?.isApproved
                ? "text-green-700 dark:text-green-400"
                : "text-blue-700 dark:text-blue-400"
            )}>
              <div className="font-semibold text-sm flex items-center gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                {formatTime(currentEntry?.clockIn)} - {isAutoClosed ? <span className="text-red-600 dark:text-red-400 font-bold">--:--</span> : formatTime(currentEntry?.clockOut)}
              </div>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-gray-600 dark:text-gray-400 flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {currentEntry?.breakMinutes || 0} min break
                {editData.notes ? (
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="ml-1 flex items-center cursor-pointer">
                        <MessageSquare className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
                      </div>
                    </TooltipTrigger>
                    <TooltipContent className="max-w-xs">
                      <p className="text-xs whitespace-pre-wrap">{editData.notes}</p>
                    </TooltipContent>
                  </Tooltip>
                ) : (
                  <div className="ml-1 flex items-center opacity-30 cursor-not-allowed">
                    <MessageSquare className="h-3.5 w-3.5 text-gray-400 dark:text-gray-500" />
                  </div>
                )}
              </span>
              <Badge
                variant={currentEntry?.isApproved ? "default" : "secondary"}
                className={cn(
                  "text-[10px] px-2 py-0.5 font-semibold",
                  currentEntry?.isApproved && "bg-green-100 dark:bg-green-800 text-green-700 dark:text-green-200"
                )}
              >
                {duration}
              </Badge>
            </div>
          </div>
        )}
      </div>

      {/* Multiple Enty Navigation Controls */}
      {dayEntries && dayEntries.length >= 1 && !isEditing && (
        <div className="absolute -bottom-2.5 left-0 right-0 flex justify-center z-30 opacity-0 hover:opacity-100 transition-opacity group-hover:opacity-100">
          <div className="flex items-center gap-1 bg-white dark:bg-gray-800 shadow-sm border rounded-full px-1 py-0.5">
            <Button
              variant="ghost"
              size="sm"
              className="h-4 w-4 p-0 rounded-full"
              onClick={handlePrevEntry}
              disabled={currentIndex === 0}
            >
              <ChevronLeft className="h-3 w-3" />
            </Button>
            <span className="text-[9px] text-gray-500 font-medium px-1 select-none">
              {currentIndex + 1}/{dayEntries.length}
            </span>
            <Button
              variant="ghost"
              size="sm"
              className="h-4 w-4 p-0 rounded-full"
              onClick={handleNextEntry}
              disabled={currentIndex === dayEntries.length - 1}
            >
              <ChevronRight className="h-3 w-3" />
            </Button>
            <div className="w-[1px] h-3 bg-gray-200 dark:bg-gray-600 mx-1"></div>
            <Button
              variant="ghost"
              size="sm"
              className="h-4 w-4 p-0 rounded-full hover:bg-blue-50 dark:hover:bg-blue-900/30 text-blue-600 dark:text-blue-400"
              onClick={handleAddNew}
              title="Add time entry"
            >
              <Plus className="h-3 w-3" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
