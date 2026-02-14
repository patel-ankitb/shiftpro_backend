import { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import moment from "moment-timezone";
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuLabel, 
  DropdownMenuSeparator, 
  DropdownMenuTrigger,
  DropdownMenuCheckboxItem 
} from "@/components/ui/dropdown-menu";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
  ContextMenuSeparator,
} from "@/components/ui/context-menu";
import { AddLeaveDialog } from "@/components/scheduling/add-leave-dialog";
import Sidebar from "@/components/layout/sidebar";
import MobileNav from "@/components/layout/mobile-nav";
import BulkOperationsToolbar from "@/components/scheduling/bulk-operations-toolbar";
import { useBulkOperations } from "@/hooks/use-bulk-operations";
import { 
  Calendar as CalendarIcon, 
  Clock, 
  Plus, 
  Copy,  
  Save, 
  ChevronLeft, 
  ChevronRight,
  Users,
  MapPin,
  MessageSquare,
  RotateCcw,
  Download,
  Upload,
  Settings,
  Filter,
  Search,
  RefreshCw,
  Edit,
  Trash2,
  Eye,
  CheckCircle,
  XCircle,
  AlertCircle,
  CheckSquare,
  PlaneTakeoff,
  Scissors,
  Clipboard,
  Info,
  Loader2
} from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { format, addDays, startOfWeek, endOfWeek, eachDayOfInterval, isToday, isSameDay, parseISO } from "date-fns";
import { useAuth } from "@/hooks/use-auth";
import { usePublicHolidays } from "@/hooks/use-public-holidays";
import { HolidayIndicator, HolidayBanner } from "@/components/scheduling/holiday-indicator";
import { convertUTCToLocalTime, getWorkplaceTimezone } from "@/lib/date-utils";
import { convertUTCToTimeZone, formatTimeInTimeZone, getAllWeekDays, getEndOfWeek, getShiftStyles, getStartOfWeek, isSameUTCDate, mergeDateAndTime, setTimeInTimeZone } from "@/utils";
import { UserAvatar } from "@/components/ui/user-avatar";
import { Setting } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { PublishScheduleDialog } from "./PublishScheduleDialog";
import { Logo } from "@/components/ui/logo";

interface ScheduleShift {
  id?: number;
  employeeId: number;
  locationId: number;
  departmentId?: number;
  startTime: string;
  endTime: string;
  date: Date;
  shiftTypeId: number;
  shiftType: {
    id: number;
    name: string;
    label: string;
    color: string;
  };
  status: 'Scheduled' | 'Confirmed' | 'Pending' | 'Cancelled';
  comments?: string;
  isTemplate?: boolean;
  breakMinutes?: number;
  notes?: string;
}

interface ShiftRequest {
  id: number;
  employeeId: number;
  type: 'swap' | 'time-off' | 'availability';
  originalShiftId?: number;
  requestedDate: Date;
  requestedStartTime?: string;
  requestedEndTime?: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
}

interface DragState {
  isDragging: boolean;
  draggedShift: ScheduleShift | null;
  draggedEmployee: any | null;
  sourceCell: { employeeId: number; date: Date } | null;
  isCopyMode: boolean;
}

// Shift types will be fetched from the API

export default function Scheduling() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  // Bulk operations hook
  const bulkOperations = useBulkOperations();
  

   const timeZone = user?.workPlaceTz || "Australia/Melbourne";

  // State management
  const [currentWeek,setCurrentWeek] = useState(new Date());
  const [selectedCells, setSelectedCells] = useState<Set<string>>(new Set());
  const [selectedShifts, setSelectedShifts] = useState<ScheduleShift[]>([])
  const [copiedShifts,setCopiedShifts] = useState<ScheduleShift[]>([])
  const [selectedEmployee,setSelectedEmployee] = useState<any>(null)
  const [dragState, setDragState] = useState<DragState>({
    isDragging: false,
    draggedShift: null,
    draggedEmployee: null,
    sourceCell: null,
    isCopyMode: false
  });
  const [editingShift, setEditingShift] = useState<ScheduleShift | null>(null);

  const [showShiftDialog, setShowShiftDialog] = useState(false);
  const [selectedLocation, setSelectedLocation] = useState<string>("all");
  const [selectedDepartment, setSelectedDepartment] = useState<string>("all");
  const [clipboardMode, setClipboardMode] = useState<'copy' | 'cut' | null>(null);

  const [viewMode, setViewMode] = useState<'week' | 'month'>('week');
  const [searchTerm, setSearchTerm] = useState("");
  const [showTemplates, setShowTemplates] = useState(false);
  const [showRequests, setShowRequests] = useState(false);
  const [slectedCellDate,setSelectedCellDate] = useState(null)
  
  // View options state
  const [viewOptions, setViewOptions] = useState({
    showShiftTimes: true,
    showEmployeeAvatars: true,
    compactView: false,
    showWeekends: true,
    highlightToday: false
  }); 

  const [showPublishDialog, setShowPublishDialog] = useState(false);
  const [showLeaveDialog, setShowLeaveDialog] = useState(false);
  const [leaveDialogData, setLeaveDialogData] = useState<{ employeeId: number | null, employeeName: string, date: Date | null }>({
    employeeId: null,
    employeeName: "",
    date: null
  });

  // Refs for drag and drop
  const scheduleGridRef = useRef<HTMLDivElement>(null);
  const dragOverlayRef = useRef<HTMLDivElement>(null);

  // Data fetching
  const { data: employees = [] , isLoading:isGettingEmployee } = useQuery<any[]>({
    queryKey: ['/api/employees'],
  });

  const { data: locations = [], isLoading: isGettingLocation } = useQuery<any[]>({
    queryKey: ['/api/locations'],
  });

  const { data: departments = [] } = useQuery<any[]>({
    queryKey: ['/api/departments'],
  });

  const { data: templates = [] } = useQuery<any[]>({
    queryKey: ['/api/templates'],
  });

  const { data: settings = [], } = useQuery<Setting[]>({
              queryKey: ["/api/settings"],
            });
      
  const weekStartSetting = settings?.find((s)=> s.settingKey === "week_start")?.settingValue || 'monday'  
  
  const showProfilePhoto = settings?.find((s)=> s.settingKey === "show_employee_photos")?.settingValue

  
  const needManagerApproval = settings?.find((s)=> s.settingKey === "require_leave_approval")?.settingValue

  // Public holidays hook
  const { holidays, getHolidayInfo, getHolidayStyles } = usePublicHolidays(currentWeek.getFullYear());

  const weekStart = getStartOfWeek(currentWeek, timeZone, weekStartSetting)
  const weekEnd = getEndOfWeek(currentWeek, timeZone, weekStartSetting)
  const allWeekDays = getAllWeekDays(currentWeek, timeZone, weekStartSetting);

  // Filter weekdays based on view options
  const weekDays = viewOptions.showWeekends
    ? allWeekDays
    : allWeekDays.filter(day => {
      const dayOfWeek = moment.tz(day, timeZone).day(); // 0=Sunday, 6=Saturday
      return dayOfWeek !== 0 && dayOfWeek !== 6;
    });

  const { data: shifts = [], isLoading: shiftsLoading } = useQuery<any[]>({
    queryKey: [
      '/api/shifts',
      moment(weekStart).format('YYYY-MM-DD'),
      moment(weekEnd).format('YYYY-MM-DD')
    ],
    enabled: !!weekStart && !!weekEnd,
  });

  const { data: shiftRequests = [] } = useQuery<any[]>({
    queryKey: ['/api/shift-requests'],
  });

  const { data: shiftTypes = [], isLoading: isLoadingShiftTypes } = useQuery<any[]>({
    queryKey: ['/api/shift-types'],
  });

  const { data: leaveRequests = [], isLoading: isGettingLeaveRequest } = useQuery<any[]>({
    queryKey: ['/api/leave-requests'],
  });
  const checkEmployeeWorkingHours = (employeeId, newShift, id) => {
    const currentEmployee = employees.find((e) => e.id === employeeId);
    if (!currentEmployee) return false;

    const currentEmployeeShifts = shifts.filter(
      (s) => s.employee.id === employeeId
    );

    const getTotalScheduledHoursForWeek = (shiftsForEmp, weekStart, weekEnd) => {

      const start = moment(weekStart);
      const end = moment(weekEnd);

      const weeklyShifts = shiftsForEmp.filter((shift) => {
        const shiftStart = moment(shift.startTime);
        return shiftStart.isBetween(start, end, undefined, "[]");
      });

      return weeklyShifts.reduce((sum, shift) => {
        const s = moment(shift.startTime);
        const e = moment(shift.endTime);

        const hours = moment.duration(e.diff(s)).asHours();
        return sum + hours;
      }, 0);
    };


    let shiftsForCalc;

    if (id) {
      const withoutOld = currentEmployeeShifts.filter((s) => s.id !== id);
      shiftsForCalc = [...withoutOld, { ...newShift, id }];
    } else {
      shiftsForCalc = [...currentEmployeeShifts, newShift];
    }
    // ---------------------------

    const totalHours = getTotalScheduledHoursForWeek(
      shiftsForCalc,
      weekStart,
      weekEnd
    );

    if (totalHours > currentEmployee.weeklyHours) {
      return true;
    }
    return false;
  };

  // Mutations
  const createShift = useMutation({
    mutationFn: async (shift: Omit<ScheduleShift, 'id'>) => {


      // Transform the shift data to match backend schema
      const transformedShift = {
        workplaceId: user?.workplaceId || 1,
        employeeId: shift.employeeId,
        locationId: shift.locationId,
        // startTime: new Date(`${format(cellDate, 'yyyy-MM-dd')}T${shift.startTime}:00`).toISOString(),
        // endTime: new Date(`${format(shift.date, 'yyyy-MM-dd')}T${shift.endTime}:00`).toISOString(),
        startTime: setTimeInTimeZone(
          shift.date || slectedCellDate,
          shift.startTime,
          timeZone // <- pass current org/user timeZone
        ).toISOString(),
        endTime: setTimeInTimeZone(
          shift.date || slectedCellDate,
          shift.endTime,
          timeZone // <- pass current org/user timeZone
        ).toISOString(),
        shiftTypeId: shift.shiftTypeId,
        status: shift.status || "Scheduled",
        notes: shift.comments || "",
        breakMinutes: 30, // Default break
      };

      // Check employee working hours
      let hoursWarning = false;
      if (shift.employeeId) {
        hoursWarning = checkEmployeeWorkingHours(
          shift.employeeId,
          transformedShift,
          ""
        );
      }
      const result = await apiRequest("/api/shifts", "POST", transformedShift);

      return {
        result,
        hoursWarning,
      };
    },
    onSuccess: ({ hoursWarning }) => {
      const baseMessage = "Shift created successfully";
      const finalMessage = hoursWarning
        ? `${baseMessage} – ⚠ Employee has exceeded recommended working hours`
        : baseMessage;

      toast({
        title: "Success",
        description: finalMessage,
        variant: "default",
      });

      queryClient.invalidateQueries({ queryKey: ["/api/shifts"] });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const updateShift = useMutation({
    mutationFn: async ({ id, ...shift }: ScheduleShift) => {
      // For updates, we need to get the original shift data to preserve the date
      const currentShift = shifts?.find(s => s.id === id);
      const cellDate = shift.date
      // Get the current shift date - prioritize the original shift's date
      let shiftDate: Date;
      if (currentShift && currentShift.startTime) {
        // Use the date from the original shift
        shiftDate = new Date(currentShift.startTime);
      } else if (shift.date) {
        shiftDate = shift.date;
      } else if (shift.startTime && typeof shift.startTime === 'string' && shift.startTime.includes('T')) {
        // Extract date from ISO timestamp
        shiftDate = new Date(shift.startTime);
      } else {
        shiftDate = new Date();
      }


      // Parse time values - for updates, use the new time values from the form
      let startTimeStr: string;
      let endTimeStr: string;

      if (typeof shift.startTime === 'string') {
        if (shift.startTime.includes('T')) {
          // It's an ISO timestamp, extract time
          startTimeStr = format(new Date(shift.startTime), 'HH:mm');
        } else {
          // It's already in HH:MM format from the form
          startTimeStr = shift.startTime;
        }
      } else {
        // Fallback to original shift time or default
        startTimeStr = currentShift ? format(new Date(currentShift.startTime), 'HH:mm') : '09:00';
      }

      if (typeof shift.endTime === 'string') {
        if (shift.endTime.includes('T')) {
          // It's an ISO timestamp, extract time
          endTimeStr = format(new Date(shift.endTime), 'HH:mm');
        } else {
          // It's already in HH:MM format from the form
          endTimeStr = shift.endTime;
        }
      } else {
        // Fallback to original shift time or default
        endTimeStr = currentShift ? format(new Date(currentShift.endTime), 'HH:mm') : '17:00';
      }

      const transformedShift = {
        workplaceId: user?.workplaceId || 1,
        employeeId: shift.employeeId || currentShift?.employeeId,
        locationId: shift.locationId || currentShift?.locationId,
        startTime: setTimeInTimeZone(cellDate, shift.startTime, timeZone),
        endTime: setTimeInTimeZone(cellDate, shift.endTime, timeZone),
        shiftTypeId: shift.shiftTypeId || currentShift?.shiftTypeId,
        status: shift.status || currentShift?.status,
        notes: shift.comments || currentShift?.notes || "",
        breakMinutes: shift.breakMinutes || currentShift?.breakMinutes || 30,
      };

      let hoursWarning = false;
      const employeeIdForCheck =
        shift.employeeId || currentShift?.employeeId || undefined;

      if (employeeIdForCheck) {
        hoursWarning = checkEmployeeWorkingHours(
          employeeIdForCheck,
          transformedShift,
          id
        );
      }
      const result = await apiRequest(`/api/shifts/${id}`, "PUT", transformedShift);

      return { result, hoursWarning };
    },
    onSuccess: ({ hoursWarning }) => {
      const baseMessage = "Shift updated successfully";
      const finalMessage = hoursWarning
        ? `${baseMessage} – ⚠ Employee has exceeded recommended working hours`
        : baseMessage;

      toast({
        title: "Success",
        description: finalMessage,
        variant: "default",
      });

      queryClient.invalidateQueries({ queryKey: ["/api/shifts"] });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const deleteShift = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/shifts/${id}`, 'DELETE');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/shifts'] });
      toast({ title: "Success", description: "Shift deleted successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const getShiftsForEmployee = (employeeId: number) => {
    if (!shifts || !Array.isArray(shifts)) return [];
    return shifts.filter((shift: any) => shift.employeeId === employeeId);
  };

  const publishSchedule = useMutation({
    mutationFn: async (employeeIds: number[] = []) => {
      const payload: any = {
        startDate: weekStart,
        endDate: weekEnd
      };

      // Only add employeeIds if array is not empty
      if (employeeIds.length > 0) {
        payload.employeeIds = employeeIds;
      }

      const response = await apiRequest('/api/shifts/publish', 'POST', payload);
      return response;
    },
    onSuccess: (data: any) => {
      console.log("🚀 ~ Scheduling ~ data:", data)
      queryClient.invalidateQueries({ queryKey: ['/api/shifts'] });
      queryClient.refetchQueries({ queryKey: ['/api/shifts'] });

      setShowPublishDialog(false);

      toast({
        title: "Publish Successful",
        description: `All schedules are published and notifications have been sent`
      });

    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const handleShiftRequest = useMutation({
    mutationFn: async ({ id, action }: { id: number; action: 'approve' | 'reject' }) => {
      return await apiRequest(`/api/shift-requests/${id}/${action}`, 'POST');
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/shift-requests'] });
      toast({ title: "Success", description: "Request processed successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    }
  });

  const handlePasteShifts = async (targetEmployeeId?: number, targetDate?: Date) => {
    if (copiedShifts.length === 0) {
      toast({
        title: "Nothing to paste",
        description: "Copy or cut shifts first",
        variant: "destructive"
      });
      return;
    }

    let targets: { employeeId: number; date: Date }[] = [];

    if (targetEmployeeId && targetDate) {
      // Direct paste to a specific cell
      targets = [{ employeeId: targetEmployeeId, date: moment(targetDate).toDate() }];
    } else if (selectedCells.size > 0) {
      // Paste to selected cells
      targets = Array.from(selectedCells).map(cellKey => {
        const [employeeIdStr, ...dateParts] = cellKey.split('-');
        const employeeId = parseInt(employeeIdStr);
        const dateStr = dateParts.join('-');
        const date = moment.tz(dateStr, timeZone).toDate(); // Ensure correct timezone
        return { employeeId, date };
      });
    } else {
      toast({
        title: "No destination selected",
        description: "Select cells to paste shifts into or use Right-Click > Paste",
        variant: "destructive"
      });
      return;
    }

    try {
      // For each copied shift, create a new shift in each target cell
      const promises = copiedShifts.flatMap(copiedShift => {
        return targets.map(({ employeeId, date }) => {

          // Create new shift based on copied shift
          const newShift = {
            employeeId,
            locationId: copiedShift.locationId,
            startTime: setTimeInTimeZone(date, formatTime(copiedShift.startTime), timeZone),
            endTime: setTimeInTimeZone(date, formatTime(copiedShift.endTime), timeZone),
            shiftTypeId: copiedShift.shiftTypeId,
            status: copiedShift.status || 'scheduled',
            notes: copiedShift.notes || '',
            breakMinutes: copiedShift.breakMinutes || 30
          };

          return apiRequest('/api/shifts', 'POST', newShift);
        });
      });

      await Promise.all(promises);

      // If it was a cut operation, delete the original shifts
      if (clipboardMode === 'cut') {
        const deletePromises = copiedShifts.map(shift =>
          apiRequest(`/api/shifts/${shift.id}`, 'DELETE')
        );
        await Promise.all(deletePromises);
      }

      setSelectedCells(new Set());
      bulkOperations.clearSelection()

      queryClient.invalidateQueries({ queryKey: ['/api/shifts'] });

      toast({
        title: "Success",
        description: `${clipboardMode === 'cut' ? 'Moved' : 'Pasted'} ${copiedShifts.length} shift(s) to ${targets.length} cell(s)`
      });

    } catch (error) {
      console.error('Error pasting shifts:', error);
      toast({
        title: "Error",
        description: "Failed to paste some shifts",
        variant: "destructive"
      });
    }
  };


  // Helper functions
  const getCellKey = (employeeId: number, date: Date) => {
    return `${employeeId}-${moment(date).tz(timeZone).format("YYYY-MM-DD")}`;
  };

  const getShiftsForCell = (employeeId: number, date: Date) => {
    if (!shifts || !Array.isArray(shifts)) return [];
    return shifts.filter((shift: any) =>
      shift.employeeId === employeeId &&
      isSameUTCDate(convertUTCToTimeZone(shift.startTime, timeZone), convertUTCToTimeZone(date, timeZone))
    );
  };

  const getEmployeeInfo = (employeeId: number) => {
    return Array.isArray(employees) ? employees.find((emp: any) => emp.id === employeeId) : undefined;
  };

  const getLocationInfo = (locationId: number) => {
    return Array.isArray(locations) ? locations.find((loc: any) => loc.id === locationId) : undefined;
  };

  const getDepartmentInfo = (departmentId: number) => {
    return Array.isArray(departments) ? departments.find((dept: any) => dept.id === departmentId) : undefined;
  };

  const hasApprovedLeave = (
    employeeId: number,
    date: Date,
    timezone: string,
    needManagerApproval: boolean // new flag
  ) => {
    if (!leaveRequests || !Array.isArray(leaveRequests)) return false;

    const mDate = moment.tz(date, timezone).startOf("day"); // convert date to timezone and start of day

    return leaveRequests.some((leave: any) => {
      if (leave.employeeId !== employeeId) return false;

      // If needManagerApproval is true, only consider approved leaves
      if (needManagerApproval && leave.status !== "approved") return false;

      const leaveStart = moment.tz(leave.startDate, timezone).startOf("day");
      const leaveEnd = moment.tz(leave.endDate, timezone).endOf("day");

      return mDate.isBetween(leaveStart, leaveEnd, undefined, "[]"); // inclusive
    });
  };

  const getShiftTypeInfo = (shiftTypeId: number) => {
    const foundType = shiftTypes?.find(t => t.id === shiftTypeId) || shiftTypes?.[0];
    return foundType || { id: shiftTypeId, name: 'Unknown', label: 'Unknown', color: 'bg-gray-100' };
  };

  // Enhanced version with color coding (for Excel)
  // Enhanced version with multiple shifts separated by /
  const generateCSVFromSchedule = () => {
    const rows: string[] = [];

    // Header row 1: Title
    rows.push(`"Employee Schedule - Week of ${moment.tz(weekStart, timeZone).format('MMMM D, YYYY')} to ${moment.tz(weekEnd, timeZone).format('MMMM D, YYYY')}"`);
    rows.push(''); // Empty row for spacing

    // Header row 2: Days of the week
    const dayHeaders = ['Employee'];
    weekDays.forEach(day => {
      const holiday = getHolidayInfo(day);
      const dayName = moment.tz(day, timeZone).format('ddd MMM D');
      dayHeaders.push(holiday ? `"${dayName} (${holiday.name})"` : `"${dayName}"`);
    });
    rows.push(dayHeaders.join(','));

    // Employee rowsF
    filteredEmployees.forEach((employee) => {
      const employeeName = `"${employee.firstName} ${employee.lastName}"`;

      const rowData = [employeeName];

      // For each day of the week
      weekDays.forEach(day => {
        const cellShifts = getShiftsForCell(employee.id, day);
        const hasLeave = hasApprovedLeave(employee.id, day, timeZone, needManagerApproval);

        if (hasLeave) {
          rowData.push('"LEAVE"');
        } else if (cellShifts.length === 0) {
          rowData.push('""');
        } else {
          // Combine multiple shifts with / separator
          const shiftDetails = cellShifts.map(shift => {
            const startTime = formatTime(shift.startTime);
            const endTime = formatTime(shift.endTime);
            const shiftType = shift.shiftType || getShiftTypeInfo(shift.shiftTypeId);
            return `${startTime}-${endTime} (${shiftType?.label || shiftType?.name})`;
          }).join(' / ');

          rowData.push(`"${shiftDetails}"`);
        }
      });

      rows.push(rowData.join(','));
    });

    return rows.join('\n');
  };

  // Navigation functions
  const navigateWeek = (direction: 'prev' | 'next') => {
    setCurrentWeek(prev => addDays(prev, direction === 'next' ? 7 : -7));
  };

  const goToToday = () => {
    setCurrentWeek(new Date());
  };

  // Drag and drop functions
  const handleDragStart = (e: React.DragEvent, shift: ScheduleShift, employeeId: number, date: Date) => {
    const isCopyMode = e.shiftKey;
    setDragState({
      isDragging: true,
      draggedShift: shift,
      draggedEmployee: null,
      sourceCell: { employeeId, date },
      isCopyMode
    });

    e.dataTransfer.effectAllowed = isCopyMode ? 'copy' : 'move';
    e.dataTransfer.setData('text/plain', '');
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = dragState.isCopyMode ? 'copy' : 'move';
  };

  const handleDrop = (e: React.DragEvent, targetEmployeeId: number, targetDate: Date) => {
    e.preventDefault();

    if (!dragState.draggedShift || !dragState.sourceCell) return;

    const { draggedShift, sourceCell, isCopyMode } = dragState;

    // Don't allow dropping on the same cell unless copying
    if (!isCopyMode &&
      sourceCell.employeeId === targetEmployeeId &&
      isSameDay(sourceCell.date, targetDate)) {
      setDragState({ isDragging: false, draggedShift: null, draggedEmployee: null, sourceCell: null, isCopyMode: false });
      return;
    }

    const newShift: ScheduleShift = {
      ...draggedShift,
      employeeId: targetEmployeeId,
      date: targetDate,
      // Extract time portion from datetime strings for proper mutation format
      startTime: formatTimeInTimeZone(draggedShift.startTime, timeZone),
      endTime: formatTimeInTimeZone(draggedShift.endTime, timeZone),
    };

    if (isCopyMode) {
      // Create a copy
      delete newShift.id;
      createShift.mutate(newShift);
    } else {
      // Move the shift
      if (draggedShift.id) {
        updateShift.mutate(newShift);
      } else {
        createShift.mutate(newShift);
      }
    }

    setDragState({ isDragging: false, draggedShift: null, draggedEmployee: null, sourceCell: null, isCopyMode: false });
  };

  // Multi-cell selection
  const handleCellSelect = (employeeId: number, date: Date, e: React.MouseEvent, cellShifts: ScheduleShift[]) => {

    setSelectedCellDate(date)
    const cellKey = getCellKey(employeeId, date);
    const newSelection = new Set(selectedCells);

    if (e.ctrlKey || e.metaKey) {
      // Add/remove from selection
      if (newSelection.has(cellKey)) {
        newSelection.delete(cellKey);
      } else {
        newSelection.add(cellKey);
      }
    } else if (e.shiftKey && selectedCells.size > 0) {
      // Range selection (simplified - would need more complex logic for proper range)
      newSelection.add(cellKey);
    } else {
      // Single selection
      newSelection.clear();
      newSelection.add(cellKey);
    }
    setSelectedShifts(cellShifts)
    setSelectedCells(newSelection);
  };

  // Bulk operations
  const createBulkShifts = async (shiftTemplate: Partial<ScheduleShift>) => {

    try {
      const promises = Array.from(selectedCells).map(async (cellKey) => {
        const [employeeIdStr, ...dateParts] = cellKey.split('-');
        const employeeId = parseInt(employeeIdStr);
        const dateStr = dateParts.join('-'); // Rejoin the date parts
        const date = moment.tz(dateStr, timeZone).utc().toDate()

        const shiftData = {
          employeeId,
          locationId: shiftTemplate.locationId || 1,
          startTime: setTimeInTimeZone(
            date,
            shiftTemplate.startTime,
            timeZone
          ).toISOString(),
          endTime: setTimeInTimeZone(
            date,
            shiftTemplate.endTime,
            timeZone
          ).toISOString(),
          shiftTypeId: shiftTemplate.shiftTypeId || shiftTypes?.[0]?.id || 1,
          status: shiftTemplate.status || 'scheduled',
          notes: shiftTemplate.comments || '',
          breakMinutes: 30
        };

        return await apiRequest('/api/shifts', 'POST', shiftData);
      });

      await Promise.all(promises);

      setSelectedCells(new Set());
      setShowShiftDialog(false);
      queryClient.invalidateQueries({ queryKey: ['/api/shifts'] });
      toast({ title: "Success", description: `Created ${selectedCells.size} shifts successfully` });

    } catch (error) {
      console.error('Error creating bulk shifts:', error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to create some shifts",
        variant: "destructive"
      });
    }
  };

  // Template application function
  const applyTemplate = (template: any) => {

    if (selectedCells.size === 0) {
      toast({
        title: "Error",
        description: "Please select cells to apply the template to",
        variant: "destructive"
      });
      return;
    }

    // Parse template data
    const templateData = typeof template.templateData === 'string'
      ? JSON.parse(template.templateData)
      : template.templateData;


    if (!templateData || !templateData.shifts || !Array.isArray(templateData.shifts)) {
      toast({
        title: "Error",
        description: "Invalid template data structure",
        variant: "destructive"
      });
      return;
    }

    if (templateData.shifts.length === 0) {
      toast({
        title: "Error",
        description: "This template has no shifts defined. Please edit the template to add shifts first.",
        variant: "destructive"
      });
      return;
    }

    // Create shifts for each selected cell based on template
    const promises = Array.from(selectedCells).flatMap(cellKey => {
      const [employeeIdStr, ...dateParts] = cellKey.split('-');
      const employeeId = parseInt(employeeIdStr);
      const dateStr = dateParts.join('-');
      const date = moment.tz(dateStr, timeZone).utc().toDate()

      // Create a shift for each shift defined in the template
      return templateData.shifts.map((templateShift: any) => {
        const shift: Omit<ScheduleShift, 'id'> = {
          employeeId,
          date,
          locationId: template.locationId || 1,
          startTime: templateShift.startTime || '09:00',
          endTime: templateShift.endTime || '17:00',
          shiftTypeId: shiftTypes?.find(st => st.name.toLowerCase() === templateShift.shiftType?.toLowerCase())?.id || shiftTypes?.[0]?.id || 1,
          shiftType: shiftTypes?.find(st => st.name.toLowerCase() === templateShift.shiftType?.toLowerCase()) || shiftTypes?.[0] || { id: 1, name: 'training', label: 'Training', color: 'bg-blue-100' },
          status: 'Scheduled',
          comments: templateShift.description || template.description || `Applied from template: ${template.name}`
        };

        return createShift.mutateAsync(shift);
      });
    });

    Promise.all(promises)
      .then(() => {
        setSelectedCells(new Set());
        setShowTemplates(false);
        toast({
          title: "Success",
          description: `Applied template "${template.name}" to ${selectedCells.size} selected cells`
        });
      })
      .catch((error) => {
        console.error('Error applying template:', error);
        toast({
          title: "Error",
          description: "Failed to apply template to some cells",
          variant: "destructive"
        });
      });
  };

  useEffect(() => {
    if (!showShiftDialog) {
      setEditingShift(null)
    }
  }, [showShiftDialog])


  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Copy: Ctrl+C or Cmd+C
      if ((e.ctrlKey || e.metaKey) && e.key === 'c') {

        if (selectedShifts.length > 0 && selectedCells.size === 1) {
          e.preventDefault();
          setCopiedShifts(selectedShifts)
          setClipboardMode('copy');

          setSelectedCells(new Set());
          toast({ title: "Copied", description: `Copied ${selectedShifts.length} shift(s) to clipboard` });
          // handleCopyShifts();
        }
      }

      // Cut: Ctrl+X or Cmd+X
      if ((e.ctrlKey || e.metaKey) && e.key === 'x') {
        if (selectedShifts.length > 0 && selectedCells.size === 1) {
          e.preventDefault();
          setCopiedShifts(selectedShifts)
          setClipboardMode('cut');
          // handleCutShifts();
          setSelectedCells(new Set());
          toast({ title: "Cut", description: `Cut ${selectedShifts.length} shift(s) to clipboard` });
        }
      }

      // Paste: Ctrl+V or Cmd+V
      if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
        if (selectedCells.size > 0) {
          e.preventDefault();
          handlePasteShifts();
        }
      }

      if (e.ctrlKey && e.key === "p") {
        e.preventDefault()
        handlePrintSchedule()
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCells, copiedShifts]);

  const filteredEmployees = employees?.filter((emp: any) => {
    if (
      searchTerm &&
      !emp.firstName.toLowerCase().includes(searchTerm.toLowerCase()) &&
      !emp.lastName.toLowerCase().includes(searchTerm.toLowerCase())
    ) {
      return false;
    }

    if (selectedLocation !== "all" && emp.locationId?.toString() !== selectedLocation) {
      return false;
    }
    if (selectedDepartment !== "all" && emp.department !== selectedDepartment) {
      return false;
    }
    return true;
  }) || [];


  const formatTime = (dateString?: string | null) => {
    if (!dateString) return "--:--";
    return convertUTCToLocalTime(parseISO(dateString), timeZone);
  };
  return (
    <div className="flex h-screen bg-background">
      {/* <Sidebar /> */}
      <MobileNav />
      {/* Right Panel - Scheduling Controls */}
      <div className="flex-1 flex flex-col overflow-hidden">

        <main className="flex-1 flex overflow-y-auto">
          <EmployeeSchedulingSidebar
            weekStart={weekStart}
            timeZone={timeZone}
            navigateWeek={navigateWeek}
            goToToday={goToToday}
            searchTerm={searchTerm}
            setSearchTerm={setSearchTerm}
            selectedLocation={selectedLocation}
            setSelectedLocation={setSelectedLocation}
            locations={locations}
            selectedDepartment={selectedDepartment}
            setSelectedDepartment={setSelectedDepartment}
            departments={departments}
            setShowShiftDialog={setShowShiftDialog}
            selectedCells={selectedCells}
            filteredEmployees={filteredEmployees}
            selectedEmployee={selectedEmployee}
            shiftTypes={shiftTypes}
            setEditingShift={setEditingShift}
            setShowTemplates={setShowTemplates}
          />

          {/* Main Content */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* Header Toolbar */}
            <div className="border-b bg-background  pt-3 pb-2 px-2">
              <div className="flex items-center justify-between ">
                <div className="flex items-center space-x-4 w-[20%]">
                  {/* Week Navigation */}
                  <div className="w-full rounded-lg bg-transparent">
                    <div className="flex items-center justify-between mb-3">
                      <Button variant="outline" size="sm" onClick={() => navigateWeek("prev")}>
                        <ChevronLeft className="h-4 w-4" />
                      </Button>
                      <div className="text-center">
                        <div className="font-medium">
                          Week of {moment.tz(weekStart, timeZone).format("MMM D")}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {moment(weekStart).format("YYYY")}
                        </div>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => navigateWeek("next")}>
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>

                  </div>

                </div>

                <div className="flex items-center space-x-2">
                  <Button
                    variant={bulkOperations.isSelectionMode ? "default" : "outline"}
                    size="sm"
                    onClick={bulkOperations.toggleSelectionMode}
                  >
                    <CheckSquare className="h-4 w-4 mr-2" />
                    {bulkOperations.isSelectionMode ? "Exit Selection" : "Select Shifts"}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      queryClient.invalidateQueries({ queryKey: ['/api/shifts'] });
                      queryClient.invalidateQueries({ queryKey: ['/api/employees'] });
                      queryClient.invalidateQueries({ queryKey: ['/api/shift-requests'] });
                      toast({ title: "Refreshed", description: "Schedule data has been refreshed" });
                    }}
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Refresh
                  </Button>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm">
                        <Settings className="h-4 w-4 mr-2" />
                        View Options
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuLabel>Display Options</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuCheckboxItem
                        checked={viewOptions.showShiftTimes}
                        onCheckedChange={(checked) => setViewOptions(prev => ({ ...prev, showShiftTimes: checked }))}
                      >
                        Show shift times
                      </DropdownMenuCheckboxItem>
                      <DropdownMenuCheckboxItem
                        checked={viewOptions.showEmployeeAvatars}
                        onCheckedChange={(checked) => setViewOptions(prev => ({ ...prev, showEmployeeAvatars: checked }))}
                      >
                        Show employee avatars
                      </DropdownMenuCheckboxItem>
                      <DropdownMenuCheckboxItem
                        checked={viewOptions.compactView}
                        onCheckedChange={(checked) => setViewOptions(prev => ({ ...prev, compactView: checked }))}
                      >
                        Compact view
                      </DropdownMenuCheckboxItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuLabel>Week View</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuCheckboxItem
                        checked={viewOptions.showWeekends}
                        onCheckedChange={(checked) => setViewOptions(prev => ({ ...prev, showWeekends: checked }))}
                      >
                        Show weekends
                      </DropdownMenuCheckboxItem>
                      <DropdownMenuCheckboxItem
                        checked={viewOptions.highlightToday}
                        onCheckedChange={(checked) => setViewOptions(prev => ({ ...prev, highlightToday: checked }))}
                      >
                        Highlight today
                      </DropdownMenuCheckboxItem>
                      <DropdownMenuSeparator />
                      <DropdownMenuLabel>Export & Print</DropdownMenuLabel>
                      <DropdownMenuSeparator />
                      <DropdownMenuItem
                        onClick={handlePrintSchedule}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        Print schedule
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => {
                          const csvContent = generateCSVFromSchedule();
                          const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
                          const link = document.createElement('a');
                          const url = URL.createObjectURL(blob);
                          link.setAttribute('href', url);
                          link.setAttribute('download', `schedule_${moment.tz(weekStart, timeZone).format('YYYY-MM-DD')}_to_${moment.tz(weekEnd, timeZone).format('YYYY-MM-DD')}.csv`);
                          link.style.visibility = 'hidden';
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                          toast({ title: "Export complete", description: "Schedule exported to CSV with detailed information" });
                        }}
                      >
                        <Save className="h-4 w-4 mr-2" />
                        Export to CSV
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>

                  <Button
                    size="sm"
                    onClick={() => setShowPublishDialog(true)}
                    disabled={shiftsLoading || shifts.length === 0 || publishSchedule.isPending}
                    className="bg-green-600 hover:bg-green-700 min-w-[110px] flex items-center justify-center"
                  >
                    {publishSchedule.isPending ? (
                      <>
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                        Publishing
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Publish
                      </>
                    )}
                  </Button>

                </div>
              </div>
            </div>

            {/* Bulk Operations Toolbar */}
            <BulkOperationsToolbar
              currentWeek={currentWeek}
              selectedShifts={bulkOperations.selectedShifts}
              onSelectionChange={bulkOperations.clearSelection}
              onOperationComplete={() => {
                queryClient.invalidateQueries({ queryKey: ['/api/shifts'] });
                setSelectedCells(new Set());
              }}
              timeZone={timeZone}
              weekStartSetting={weekStartSetting}
            />




            {/* Schedule Grid */}
            <div id="schedule-print-area" className="print-only">
              {/* Header (Logo only) */}
              <div className="print-header">
                <div className="print-logo">
                  <Logo showTagline={false} size="md" textColor="text-gray-900" />
                </div>
              </div>

              <table className="print-calendar-table">
                <thead>
                  <tr>
                    <th className="print-emp-header">Employee</th>
                    {weekDays.map((day) => (
                      <th key={day.toString()}>
                        {moment.tz(day, timeZone).format("ddd D")}
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  {filteredEmployees.map((emp) => (
                    <tr key={emp.id}>
                      <td className="print-emp">
                        {emp.firstName} {emp.lastName}
                      </td>

                      {weekDays.map((day) => {
                        const shifts = getShiftsForCell(emp.id, day);
                        const hasLeave = hasApprovedLeave(
                          emp.id,
                          day,
                          timeZone,
                          needManagerApproval
                        );

                        return (
                          <td key={day.toString()}>
                            {hasLeave ? (
                              <div className="print-leave">LEAVE</div>
                            ) : (
                              shifts.map((shift) => (
                                <div
                                  key={shift.id}
                                  className="print-shift"
                                  style={{
                                    backgroundColor: shift.shiftType?.color || "#e5e7eb",
                                    borderLeftColor: shift.shiftType?.color || "#6b7280",
                                  }}
                                >
                                  <div className="print-time">
                                    {formatTime(shift.startTime)} –{" "}
                                    {formatTime(shift.endTime)}
                                  </div>
                                  <div className="print-type">
                                    {shift.shiftType?.label || shift.shiftType?.name}
                                  </div>
                                </div>
                              ))
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Footer */}
              <div className="print-footer">
                Employee Schedule ·{" "}
                {moment.tz(weekStart, timeZone).format("MMM D, YYYY")} –{" "}
                {moment.tz(weekEnd, timeZone).format("MMM D, YYYY")}
              </div>
            </div>

            {/* Holiday Banner - Show if there are holidays in the current week */}
            {holidays && weekDays.some(day => getHolidayInfo(day)) && (
              <HolidayBanner
                holidays={weekDays.map(day => getHolidayInfo(day)).filter((holiday): holiday is NonNullable<typeof holiday> => holiday !== null)}
                className="mx-4 mb-4"
              />
            )}


            {/* Schedule Grid */}
            <div className="overflow-auto w-full h-full max-h-[calc(100vh-200px)]">
              <div ref={scheduleGridRef} className="min-w-max">
                {/* Days Header */}
                <div className="sticky top-0 z-40 bg-background border-b">
                  <div className="flex">
                    <div className="w-32 sm:w-40 md:w-48 lg:w-52 xl:w-56 p-2 sm:p-3 md:p-4 border-r bg-background flex-shrink-0 sticky left-0 z-50">
                      <span className="font-medium text-xs sm:text-sm md:text-base">Employee</span>
                    </div>
                    {weekDays.map(day => {
                      const localDay = moment.utc(day).tz(timeZone);
                      const holiday = getHolidayInfo(localDay.toDate());
                      const holidayStyles = getHolidayStyles(localDay.toDate());

                      return (
                        <div
                          key={localDay.toISOString()}
                          className={`flex-1 min-w-20 sm:min-w-24 md:min-w-28 lg:min-w-32 xl:min-w-36 p-2 sm:p-3 md:p-4 border-r text-center relative ${holiday ? holidayStyles.className : ''}`}
                          style={
                            holiday
                              ? {
                                backgroundColor: holidayStyles.backgroundColor,
                                borderColor: holidayStyles.borderColor,
                              }
                              : undefined
                          }
                        >
                          <div className="font-medium text-xs sm:text-sm md:text-base">
                            {moment.tz(localDay, timeZone).format("ddd")}
                          </div>
                          <div
                            className={`text-xs sm:text-sm ${localDay.isSame(moment(), "day") && viewOptions.highlightToday
                              ? "text-blue-600 font-medium"
                              : "text-muted-foreground"
                              }`}
                          >
                            {moment.tz(localDay, timeZone).format("MMM D")}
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
                    })}
                  </div>
                </div>

                {/* Employee Rows */}
                <div className="divide-y">
                  {filteredEmployees.map((employee) => (
                    <div key={employee.id} className="flex hover:bg-muted/30">
                      {/* Employee Info */}
                      {isGettingEmployee || isGettingLocation ? <div
                        className={`w-32 sm:w-40 md:w-48 lg:w-52 xl:w-56 border-r bg-background flex-shrink-0 md:sticky md:left-0 md:z-20 ${viewOptions.compactView ? "p-1.5 sm:p-2" : "p-2 sm:p-3 md:p-4"
                          }`}
                      >
                        <div className="flex items-center space-x-2 sm:space-x-3">
                          {/* Avatar Skeleton */}
                          <Skeleton
                            className={`rounded-full ${viewOptions.compactView ? "h-7 w-7 sm:h-8 sm:w-8" : "h-8 w-8 sm:h-10 sm:w-10"
                              }`}
                          />

                          {/* Text Skeletons */}
                          <div className="flex-1 min-w-0 space-y-1">
                            <Skeleton
                              className={`${viewOptions.compactView
                                ? "h-3 sm:h-3.5 w-20 sm:w-28"
                                : "h-3.5 sm:h-4 w-24 sm:w-32"
                                }`}
                            />
                            <Skeleton className="h-3 w-16 sm:w-20" />
                          </div>
                        </div>
                      </div> :
                        <div className={`w-32 sm:w-40 md:w-48 lg:w-52 xl:w-56 border-r bg-background flex-shrink-0 md:sticky md:left-0 md:z-20 ${viewOptions.compactView ? 'p-1.5 sm:p-2' : 'p-2 sm:p-3 md:p-4'}`}>
                          <div className="flex items-center space-x-2 sm:space-x-3">
                            {viewOptions.showEmployeeAvatars && (
                              <UserAvatar
                                user={{
                                  firstName: employee?.firstName || "",
                                  lastName: employee?.lastName || "",
                                  profilePicture: showProfilePhoto ? employee?.profilePhoto : ""
                                }} />
                            )}

                            <div className="flex-1 min-w-0">
                              <div className={`font-medium truncate ${viewOptions.compactView ? 'text-xs sm:text-sm' : 'text-xs sm:text-sm md:text-base'}`}>
                                {employee.firstName} {employee.lastName}
                              </div>
                              <div className="text-xs text-muted-foreground truncate">
                                {getLocationInfo(employee.locationId)?.name}
                              </div>
                            </div>
                          </div>
                        </div>}

                      {/* Schedule Cells */}
                      {shiftsLoading || isGettingLeaveRequest ? <>
                        {weekDays.map((day, index) => (
                          <div
                            key={index}
                            className={`flex-1 min-w-20 sm:min-w-24 md:min-w-28 lg:min-w-32 xl:min-w-36 border-r relative 
            ${viewOptions.compactView ? "p-1 sm:p-1.5 min-h-14 sm:min-h-16" : "p-1.5 sm:p-2 min-h-16 sm:min-h-20"}
          `}
                          >
                            <div
                              className={`flex flex-col gap-${viewOptions.compactView ? "[2px]" : "1"} sm:gap-${viewOptions.compactView ? "[3px]" : "1.5"}`}
                            >
                              {/* A few random-looking skeleton blocks */}
                              {[...Array(1)].map((_, i) => (
                                <div
                                  key={i}
                                  className={`rounded-md transition-all bg-muted/40 dark:bg-muted/20 border border-border/30 shadow-sm 
                  ${viewOptions.compactView ? "p-1.5" : "p-2"}
                `}
                                >
                                  {/* Shift title skeleton */}
                                  <Skeleton
                                    className={`block rounded-md ${viewOptions.compactView ? "h-2.5 w-14 sm:w-16" : "h-3 w-20 sm:w-24"
                                      }`}
                                  />

                                  {/* Shift time skeleton */}
                                  <Skeleton
                                    className={`mt-2 block rounded-md ${viewOptions.compactView ? "h-2 w-10" : "h-2.5 w-14"
                                      }`}
                                  />

                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </> : (<>{weekDays.map(day => {
                        const cellKey = getCellKey(employee.id, day);
                        const cellShifts = getShiftsForCell(employee.id, day);
                        const isSelected = selectedCells.has(cellKey);
                        const hasLeave = hasApprovedLeave(employee.id, day, timeZone, needManagerApproval);
                        const holiday = getHolidayInfo(day);
                        const holidayStyles = getHolidayStyles(day);

                        return (
                          <ContextMenu key={cellKey}>
                            <ContextMenuTrigger
                              disabled={hasLeave && cellShifts.length === 0}
                              asChild
                            >
                              <div
                                className={`flex-1 min-w-20 sm:min-w-24 md:min-w-28 lg:min-w-32 xl:min-w-36 border-r relative cursor-pointer transition-colors
                  ${viewOptions.compactView ? "p-1 sm:p-1.5 min-h-14 sm:min-h-16" : "p-1.5 sm:p-2 min-h-16 sm:min-h-20"}
                  ${isSelected ? "bg-blue-50 ring-2 ring-blue-500 ring-inset" : "hover:bg-muted/50"}
                  ${moment.utc(day).tz(timeZone).isSame(moment(), "day") && viewOptions.highlightToday ? "bg-blue-50/50 ring-1 ring-blue-200" : ""}
                  ${hasLeave ? "bg-red-50 border-red-200 dark:bg-red-100" : ""}
                  ${holiday ? holidayStyles.className : ""}
                `}
                                style={
                                  holiday && !isSelected && !hasLeave
                                    ? {
                                      backgroundColor: holidayStyles.backgroundColor,
                                      borderColor: holidayStyles.borderColor,
                                    }
                                    : undefined
                                }
                                onClick={(e) => {
                                  if (hasLeave && cellShifts.length === 0) {
                                    toast({
                                      title: "Cannot Schedule",
                                      description: `${employee.firstName} ${employee.lastName} has approved leave on ${moment.tz(day, timeZone).format("MMM D, YYYY")}`,
                                      variant: "destructive"
                                    });
                                    return;
                                  }
                                  if (holiday) {
                                    toast({
                                      title: "Public Holiday",
                                      description: `${holiday.name} - ${moment.tz(day, timeZone).format("MMM D, YYYY")}`,
                                      variant: "default"
                                    });
                                  }
                                  setSelectedEmployee({ id: employee.id, date: day })
                                  handleCellSelect(employee.id, day, e, cellShifts);
                                }}
                                onDragOver={handleDragOver}
                                onContextMenu={(e) => {
                                  if (hasLeave && cellShifts.length === 0) {
                                    e.preventDefault();
                                  }
                                }}
                                onDrop={(e) => {
                                  if (hasLeave) {
                                    toast({
                                      title: "Cannot Schedule",
                                      description: `${employee.firstName} ${employee.lastName} has approved leave on ${moment.tz(day, timeZone).format("MMM D, YYYY")}`,
                                      variant: "destructive"
                                    });
                                    return;
                                  }
                                  handleDrop(e, employee.id, day);
                                }}
                              >
                                {/* Leave indicator */}
                                {hasLeave && (
                                  <div className="absolute top-1 right-1 z-10">
                                    <div className="bg-red-500 text-white text-xs px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-full font-medium">
                                      Leave
                                    </div>
                                  </div>
                                )}
                                <div className="space-y-0.5 sm:space-y-1">
                                  {cellShifts.map((shift, index) => {
                                    const shiftType = shift.shiftType || getShiftTypeInfo(shift.shiftTypeId);
                                    const isShiftSelected = bulkOperations.isShiftSelected(shift.id);
                                    const shiftColorClasses = getShiftStyles(shiftType?.color);

                                    return (
                                      <ContextMenu key={shift.id || index}>
                                        <ContextMenuTrigger asChild>
                                          <div
                                            draggable={!bulkOperations.isSelectionMode}
                                            onDragStart={(e) => handleDragStart(e, shift, employee.id, day)}
                                            className={`
                rounded-lg transition-all relative 
                ${shiftColorClasses}
                ${viewOptions.compactView ? "p-1.5 text-xs" : "p-2 text-xs"}
                ${isShiftSelected
                                                ? "ring-2 ring-blue-500 bg-blue-50 dark:bg-blue-900/40"
                                                : "bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700"}
                ${dragState.isDragging && dragState.draggedShift?.id === shift.id ? "opacity-50" : ""}
                ${bulkOperations.isSelectionMode ? "cursor-pointer" : "cursor-move"}
              `}
                                            onContextMenu={(e) => e.stopPropagation()}

                                            onClick={(e) => {
                                              e.stopPropagation();
                                              if (bulkOperations.isSelectionMode) {
                                                isShiftSelected
                                                  ? bulkOperations.unselectShift(shift.id)
                                                  : bulkOperations.selectShift(shift.id);
                                              } else {
                                                setEditingShift({ ...shift, date: day });
                                                setShowShiftDialog(true);
                                              }
                                            }}
                                          >
                                            {/* Selection indicator */}
                                            {bulkOperations.isSelectionMode && (
                                              <div className="absolute top-1 right-1 z-10">
                                                <div
                                                  className={`w-3 h-3 sm:w-4 sm:h-4 rounded-full border-2 ${isShiftSelected
                                                    ? "bg-blue-500 border-blue-500"
                                                    : "bg-white border-gray-300"
                                                    }`}
                                                >
                                                  {isShiftSelected && (
                                                    <div className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-white rounded-full m-0.5" />
                                                  )}
                                                </div>
                                              </div>
                                            )}
                                            <div className="flex justify-between">
                                              <div
                                                className={`font-medium ${viewOptions.compactView
                                                  ? "text-xs"
                                                  : "text-xs sm:text-sm dark:text-gray-100"
                                                  }`}
                                              >
                                                {shiftType?.label || shiftType?.name || "Unknown"}
                                              </div>
                                              {/* Detail Icon with Popover */}
                                              <Popover>
                                                <PopoverTrigger asChild>
                                                  <button className="group p-1 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded transition-all" onClick={(e) => e.stopPropagation()}>
                                                    <Info className="h-3.5 w-3.5 text-gray-400 dark:text-gray-500 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors" />
                                                  </button>
                                                </PopoverTrigger>

                                                <PopoverContent className="w-64 p-0 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700" onClick={(e) => e.stopPropagation()}>
                                                  {/* Minimal Header */}
                                                  <div className="px-2.5 py-2 border-b border-gray-100 dark:border-gray-700">
                                                    <div className="flex items-center justify-between gap-2">
                                                      <div className="flex items-center gap-2 min-w-0">
                                                        <UserAvatar
                                                          user={{
                                                            firstName: employee?.firstName || "",
                                                            lastName: employee?.lastName || "",
                                                            profilePicture: showProfilePhoto ? employee?.profilePhoto : ""
                                                          }}
                                                          className="h-6 w-6"
                                                        />
                                                        <div className="min-w-0">
                                                          <h3 className="text-xs font-semibold text-gray-900 dark:text-gray-100 truncate">
                                                            {employee?.firstName} {employee?.lastName}
                                                          </h3>
                                                          <p className="text-[9px] text-gray-500 dark:text-gray-400">
                                                            {moment.tz(shift.startTime, timeZone).format('MMM D, YYYY')}
                                                          </p>
                                                        </div>
                                                      </div>
                                                      {shift.status && (
                                                        <Badge className={`text-[9px] font-medium border-0 px-1.5 py-0 h-5 flex-shrink-0 ${shift.status === "confirmed" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300" :
                                                          shift.status === "pending" ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300" :
                                                            shift.status === "cancelled" ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300" :
                                                              "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
                                                          }`}>
                                                          {shift.status === "confirmed" ? "Confirmed" :
                                                            shift.status === "pending" ? "Pending" :
                                                              shift.status === "cancelled" ? "Cancelled" : "Scheduled"}
                                                        </Badge>
                                                      )}
                                                    </div>
                                                  </div>

                                                  <ScrollArea className="h-40">
                                                    <div className="p-2.5 space-y-2">
                                                      {/* Time & Shift Type */}
                                                      <div className="grid grid-cols-2 gap-2">
                                                        {/* Time */}
                                                        <div className="p-2 bg-blue-50 dark:bg-blue-900/20 rounded border border-blue-100 dark:border-blue-800">
                                                          <div className="flex items-center gap-1 mb-1">
                                                            <CalendarIcon className="h-3 w-3 text-blue-600 dark:text-blue-400" />
                                                            <span className="text-[8px] font-semibold text-blue-600 dark:text-blue-400 uppercase tracking-wide">Time</span>
                                                          </div>
                                                          <div className="text-[11px] font-semibold text-gray-900 dark:text-gray-100">
                                                            {formatTime(shift.startTime)} - {formatTime(shift.endTime)}
                                                          </div>
                                                        </div>

                                                        {/* Shift Type */}
                                                        <div className="p-2 bg-purple-50 dark:bg-purple-900/20 rounded border border-purple-100 dark:border-purple-800">
                                                          <div className="flex items-center gap-1 mb-1">
                                                            <Clock className="h-3 w-3 text-purple-600 dark:text-purple-400" />
                                                            <span className="text-[8px] font-semibold text-purple-600 dark:text-purple-400 uppercase tracking-wide">Type</span>
                                                          </div>
                                                          <div className="text-[11px] font-semibold text-gray-900 dark:text-gray-100 truncate">
                                                            {shiftType?.label || shiftType?.name || "Unknown"}
                                                          </div>
                                                        </div>
                                                      </div>

                                                      {/* Comments */}
                                                      <div className="p-2 bg-gray-50 dark:bg-gray-700/50 rounded border border-gray-100 dark:border-gray-600">
                                                        <div className="flex items-center gap-1 mb-1">
                                                          <MessageSquare className="h-3 w-3 text-gray-500 dark:text-gray-400" />
                                                          <span className="text-[8px] font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">Notes</span>
                                                        </div>
                                                        {shift.notes ? (
                                                          <div
                                                            className="
          text-[11px] text-gray-700 dark:text-gray-200
          leading-relaxed whitespace-pre-wrap
          break-words  /* or break-all */
          max-h-24 overflow-y-auto  /* optional: avoid very tall cards */
        "
                                                          >
                                                            {shift.notes}
                                                          </div>
                                                        ) : (
                                                          <div className="text-[10px] text-gray-400 dark:text-gray-500 italic text-center py-1">
                                                            No notes
                                                          </div>
                                                        )}
                                                      </div>
                                                    </div>
                                                  </ScrollArea>
                                                </PopoverContent>
                                              </Popover>
                                            </div>

                                            <div className="flex items-center justify-between ">
                                              {viewOptions.showShiftTimes && (
                                                <div className="text-xs ">
                                                  {formatTime(shift.startTime)} - {formatTime(shift.endTime)}
                                                </div>
                                              )}

                                              <div className="p-1">
                                                {shift.status !== "scheduled" && (
                                                  <>
                                                    {shift.status === "confirmed" && (
                                                      <CheckCircle className="h-3.5 w-3.5 text-green-500 dark:text-green-400" />
                                                    )}
                                                    {shift.status === "pending" && (
                                                      <AlertCircle className="h-3.5 w-3.5 text-yellow-500 dark:text-yellow-400" />
                                                    )}
                                                    {shift.status === "cancelled" && (
                                                      <XCircle className="h-3.5 w-3.5 text-red-500 dark:text-red-400" />
                                                    )}
                                                  </>
                                                )}
                                              </div>
                                            </div>
                                            {shift.comments && (
                                              <div className="opacity-75 truncate text-xs dark:text-gray-300">
                                                {shift.comments}
                                              </div>
                                            )}
                                          </div>
                                        </ContextMenuTrigger>
                                        <ContextMenuContent className="w-56">
                                          {!hasLeave && (
                                            <ContextMenuItem
                                              className="focus:bg-blue-50 focus:text-blue-700 dark:focus:bg-blue-900/30 dark:focus:text-blue-300"
                                              onClick={() => {
                                                setEditingShift({ ...shift, date: day });
                                                setShowShiftDialog(true);
                                              }}>
                                              <Edit className="mr-2 h-4 w-4" />
                                              Edit Shift
                                            </ContextMenuItem>
                                          )}

                                          {!hasLeave && (
                                            <ContextMenuItem
                                              className="focus:bg-blue-50 focus:text-blue-700 dark:focus:bg-blue-900/30 dark:focus:text-blue-300"
                                              onClick={() => {
                                                setEditingShift({
                                                  employeeId: employee.id,
                                                  locationId: employee.locationId || 1,
                                                  date: day,
                                                  startTime: mergeDateAndTime(day, "09:00", timeZone),
                                                  endTime: mergeDateAndTime(day, "17:00", timeZone),
                                                  shiftTypeId: shiftTypes?.[0]?.id || 1,
                                                  shiftType: shiftTypes?.[0] || { id: 1, name: "training", label: "Training", color: "bg-blue-100" },
                                                  status: "Scheduled",
                                                });
                                                setShowShiftDialog(true);
                                              }}
                                            >
                                              <Plus className="mr-2 h-4 w-4" />
                                              Add Shift
                                            </ContextMenuItem>
                                          )}

                                          {!hasLeave && (
                                            <ContextMenuItem
                                              className="focus:bg-green-50 focus:text-green-700 dark:focus:bg-green-900/30 dark:focus:text-green-300"
                                              onClick={() => {
                                                setCopiedShifts([shift]);
                                                setClipboardMode('copy');
                                                toast({ title: "Shift copied", description: "Use right-click > Paste on another cell." });
                                              }}>
                                              <Copy className="mr-2 h-4 w-4" />
                                              Copy
                                            </ContextMenuItem>
                                          )}

                                          <ContextMenuItem
                                            className="focus:bg-orange-50 focus:text-orange-700 dark:focus:bg-orange-900/30 dark:focus:text-orange-300"
                                            onClick={() => {
                                              setCopiedShifts([shift]);
                                              setClipboardMode('cut');
                                              toast({ title: "Shift cut", description: "Use Paste to move it to another cell." });
                                            }}>
                                            <Scissors className="mr-2 h-4 w-4" />
                                            Cut
                                          </ContextMenuItem>
                                          {!hasLeave && (
                                            <>
                                              <ContextMenuSeparator />
                                              <ContextMenuItem
                                                className="focus:bg-purple-50 focus:text-purple-700 dark:focus:bg-purple-900/30 dark:focus:text-purple-300"
                                                onClick={() => {
                                                  setLeaveDialogData({
                                                    employeeId: employee.id,
                                                    employeeName: `${employee.firstName} ${employee.lastName}`,
                                                    date: moment.tz(day, timeZone).toDate()
                                                  });
                                                  setShowLeaveDialog(true);
                                                }}
                                              >
                                                <PlaneTakeoff className="mr-2 h-4 w-4" />
                                                Add Leave
                                              </ContextMenuItem>
                                            </>
                                          )}

                                          <ContextMenuItem
                                            className="text-red-600 focus:text-red-600 focus:bg-red-50"
                                            onClick={() => {
                                              deleteShift.mutate(shift.id);
                                            }}
                                          >
                                            <Trash2 className="mr-2 h-4 w-4" />
                                            Delete
                                          </ContextMenuItem>
                                        </ContextMenuContent>
                                      </ContextMenu>
                                    );
                                  })}

                                  {/* Add shift button for empty cells */}
                                  {cellShifts.length === 0 && isSelected && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="w-full h-full border-2 border-dashed border-muted-foreground/25 hover:border-muted-foreground/50 p-1 sm:p-2"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setEditingShift({
                                          employeeId: employee.id,
                                          locationId: employee.locationId || 1,
                                          date: day,
                                          startTime: mergeDateAndTime(day, "09:00", timeZone),
                                          endTime: mergeDateAndTime(day, "17:00", timeZone),
                                          shiftTypeId: shiftTypes?.[0]?.id || 1,
                                          shiftType:
                                            shiftTypes?.[0] || {
                                              id: 1,
                                              name: "training",
                                              label: "Training",
                                              color: "bg-blue-100",
                                            },
                                          status: "Scheduled",
                                        });
                                        setShowShiftDialog(true);
                                      }}
                                    >
                                      <Plus className="h-3 w-3 sm:h-4 sm:w-4" />
                                    </Button>
                                  )}
                                </div>
                              </div>
                            </ContextMenuTrigger>
                            <ContextMenuContent className="w-56">
                              {!hasLeave && (
                                <>
                                  <ContextMenuItem
                                    className="focus:bg-blue-50 focus:text-blue-700 dark:focus:bg-blue-900/30 dark:focus:text-blue-300"
                                    onClick={() => {
                                      setEditingShift({
                                        employeeId: employee.id,
                                        locationId: employee.locationId || 1,
                                        date: day,
                                        startTime: mergeDateAndTime(day, "09:00", timeZone),
                                        endTime: mergeDateAndTime(day, "17:00", timeZone),
                                        shiftTypeId: shiftTypes?.[0]?.id || 1,
                                        shiftType:
                                          shiftTypes?.[0] || {
                                            id: 1,
                                            name: "training",
                                            label: "Training",
                                            color: "bg-blue-100",
                                          },
                                        status: "Scheduled",
                                      });
                                      setShowShiftDialog(true);
                                    }}
                                  >
                                    <Plus className="mr-2 h-4 w-4" />
                                    Add Shift
                                  </ContextMenuItem>

                                  {copiedShifts.length > 0 && (
                                    <ContextMenuItem
                                      className="focus:bg-teal-50 focus:text-teal-700 dark:focus:bg-teal-900/30 dark:focus:text-teal-300"
                                      onClick={() => handlePasteShifts(employee.id, day)}
                                    >
                                      <Clipboard className="mr-2 h-4 w-4" />
                                      Paste {clipboardMode === 'cut' ? 'Cut' : 'Copied'} Shift{copiedShifts.length > 1 ? 's' : ''}
                                    </ContextMenuItem>
                                  )}

                                  <ContextMenuItem
                                    className="focus:bg-purple-50 focus:text-purple-700 dark:focus:bg-purple-900/30 dark:focus:text-purple-300"
                                    onClick={() => {
                                      setLeaveDialogData({
                                        employeeId: employee.id,
                                        employeeName: `${employee.firstName} ${employee.lastName}`,
                                        date: moment.tz(day, timeZone).toDate()
                                      });
                                      setShowLeaveDialog(true);
                                    }}
                                  >
                                    <PlaneTakeoff className="mr-2 h-4 w-4" />
                                    Add Leave
                                  </ContextMenuItem>
                                </>
                              )}

                              {cellShifts.length > 0 && (
                                <>
                                  <ContextMenuSeparator />
                                  <ContextMenuItem
                                    className="text-red-600 focus:text-red-600 focus:bg-red-50"
                                    onClick={() => {
                                      cellShifts.forEach(shift => {
                                        if (shift.id) deleteShift.mutate(shift.id);
                                      });
                                    }}
                                  >
                                    <Trash2 className="mr-2 h-4 w-4" />
                                    Delete All Shifts
                                  </ContextMenuItem>
                                </>
                              )}
                            </ContextMenuContent>
                          </ContextMenu>
                        );
                      })}
                      </>)
                      }
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

        </main>
      </div>
      {/* Publish Schedule Dialog */}
      <PublishScheduleDialog
        open={showPublishDialog}
        onOpenChange={setShowPublishDialog}
        employees={filteredEmployees}
        shifts={shifts}
        onPublish={(employeeIds) => publishSchedule.mutate(employeeIds)}
        isPublishing={publishSchedule.isPending}
        weekStart={weekStart}
        weekEnd={weekEnd}
        showProfilePhoto={showProfilePhoto}
        getShiftsForEmployee={getShiftsForEmployee}
        timeZone={timeZone}
      />

      <AddLeaveDialog
        isOpen={showLeaveDialog}
        onOpenChange={setShowLeaveDialog}
        employeeId={leaveDialogData.employeeId}
        employeeName={leaveDialogData.employeeName}
        date={leaveDialogData.date}
        timeZone={timeZone}
      />

      {/* Shift Dialog */}
      <Dialog open={showShiftDialog} onOpenChange={setShowShiftDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingShift?.id ? 'Edit Shift' : selectedCells.size > 1 ? `Create ${selectedCells.size} Shifts` : `Create Shift - ${editingShift?.date ? moment.tz(editingShift.date, timeZone).format("MMM D, YYYY") : ''}`}
            </DialogTitle>
          </DialogHeader>
          <ShiftForm
            shift={editingShift}
            employees={employees}
            locations={locations}
            departments={departments}
            shiftTypes={shiftTypes}
            selectedCells={selectedCells}
            timeZone={timeZone}
            onSave={(shift) => {
              if (selectedCells.size > 1) {
                createBulkShifts(shift);
              } else if (editingShift?.id) {
                updateShift.mutate({ ...editingShift, ...shift });
              } else {
                createShift.mutate({ ...editingShift, ...shift } as Omit<ScheduleShift, 'id'>);
              }
              setShowShiftDialog(false);
              setEditingShift(null);
            }}
            onCancel={() => {
              setShowShiftDialog(false);
              setEditingShift(null);
            }}
            onDelete={(id) => {
              deleteShift.mutate(id);
              setShowShiftDialog(false);
              setEditingShift(null);
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Shift Requests Dialog */}
      {/* <Dialog open={showRequests} onOpenChange={setShowRequests}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Shift Requests</DialogTitle>
          </DialogHeader>
          <ShiftRequestsPanel 
            requests={shiftRequests?.filter((r: any) => r.status === 'pending') || []}
            employees={employees}
            onApprove={(id) => handleShiftRequest.mutate({ id, action: 'approve' })}
            onReject={(id) => handleShiftRequest.mutate({ id, action: 'reject' })}
          />
        </DialogContent>
      </Dialog> */}

      {/* Templates Dialog */}
      <Dialog open={showTemplates} onOpenChange={setShowTemplates}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Schedule Templates</DialogTitle>
          </DialogHeader>
          <TemplatesPanel
            templates={templates || []}
            selectedCells={selectedCells}
            onApplyTemplate={(template) => {
              applyTemplate(template);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Helper function to format time from timestamp or time string to HH:MM format
function formatTimeForInput(timeValue: string | Date | undefined): string {
  if (!timeValue) return '09:00';

  let dateObj: Date;
  if (typeof timeValue === 'string') {
    // If it's already in HH:MM format, return as is
    if (/^\d{2}:\d{2}$/.test(timeValue)) {
      return timeValue;
    }
    // If it's a timestamp string, parse it
    dateObj = new Date(timeValue);
  } else if (timeValue instanceof Date) {
    dateObj = timeValue;
  } else {
    return '09:00';
  }

  // Format to HH:MM
  return dateObj.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit'
  });
}

import { useShiftValidation } from "@/hooks/use-shift-validation";
import { validateSaveButton } from "@/utils/shift-validation";

// Shift Form Component
function ShiftForm({
  shift,
  employees,
  locations,
  departments,
  shiftTypes,
  selectedCells,
  onSave,
  onCancel,
  onDelete,
  timeZone,
}: {
  shift: ScheduleShift | null;
  employees: any[];
  locations: any[];
  departments: any[];
  shiftTypes: any[];
  selectedCells?: Set<string>;
  onSave: (shift: Partial<ScheduleShift>) => void;
  onCancel: () => void;
  onDelete?: (id: number) => void;
  timeZone: string;
}) {
  const [formData, setFormData] = useState<Partial<ScheduleShift>>({
    employeeId: shift?.employeeId,
    locationId: shift?.locationId || 1,
    departmentId: shift?.departmentId,
    startTime: moment.utc(shift?.startTime).tz("Australia/Melbourne").format("HH:mm"),
    endTime: moment.utc(shift?.endTime).tz("Australia/Melbourne").format("HH:mm"),
    shiftTypeId: shift?.shiftTypeId || shiftTypes?.[0]?.id || 1,
    shiftType: shift?.shiftType || shiftTypes?.[0] || { id: 1, name: 'training', label: 'Training', color: 'bg-blue-100' },
    status: shift?.status || 'Scheduled',
    comments: shift?.notes || ''
  });

  const { checkTimeOverlap, getOverlapErrorMessage } = useShiftValidation({ timeZone });

  // Parse selected cells to get affected employees and dates
  const getSelectedCellsInfo = () => {
    if (!selectedCells || selectedCells.size === 0) return { employees: [], dates: [] };

    const employeeIds = new Set<number>();
    const dates = new Set<string>();

    selectedCells.forEach(cellKey => {
      const [employeeIdStr, ...dateParts] = cellKey.split('-');
      const employeeId = parseInt(employeeIdStr);
      const dateStr = dateParts.join('-');

      employeeIds.add(employeeId);
      dates.add(dateStr);
    });

    const selectedEmployees = employees?.filter(emp => employeeIds.has(emp.id)) || [];
    const selectedDates = Array.from(dates).map(d => new Date(d));

    return { employees: selectedEmployees, dates: selectedDates };
  };

  const selectedInfo = getSelectedCellsInfo();
  const isMultipleCells = selectedCells && selectedCells.size > 1;

  const isSaveDisabled = () => validateSaveButton({
    formData,
    isMultipleCells: !!isMultipleCells,
    selectedCells,
    shift,
    timeZone,
    checkTimeOverlap
  });

  // Update form data when shift prop changes
  useEffect(() => {
    if (shift) {
      setFormData({
        employeeId: shift.employeeId,
        locationId: shift.locationId || 1,
        departmentId: shift.departmentId,
        startTime: moment.utc(shift?.startTime).tz(timeZone).format("HH:mm"),
        endTime: moment.utc(shift?.endTime).tz(timeZone).format("HH:mm"),
        shiftTypeId: shift.shiftTypeId || shiftTypes?.[0]?.id || 1,
        shiftType: shift.shiftType || shiftTypes?.[0] || { id: 1, name: 'training', label: 'Training', color: 'bg-blue-100' },
        status: shift.status || 'Scheduled',
        comments: shift.notes || ''
      });
    }
  }, [shift, shiftTypes]);

  return (
    <div className="space-y-4">
      {/* Show selected cells info when multiple cells are selected */}
      {isMultipleCells && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="font-medium text-blue-900 mb-2">Selected Cells</h4>
          <div className="space-y-2">
            <div>
              <span className="text-sm font-medium text-blue-800">Employees: </span>
              <span className="text-sm text-blue-700">
                {selectedInfo.employees.map(emp => `${emp.firstName} ${emp.lastName}`).join(', ')}
              </span>
            </div>
            <div>
              <span className="text-sm font-medium text-blue-800">Dates: </span>
              <span className="text-sm text-blue-700">
                {selectedInfo.dates.map(date => moment.tz(date, timeZone).format("MMM D, YYYY")).join(', ')}
              </span>
            </div>
            <p className="text-xs text-blue-600 mt-2">
              The shift details below will be applied to all {selectedCells.size} selected cells.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="employee">Employee</Label>
          {isMultipleCells ? (
            <div className="p-2 border rounded-md bg-muted text-sm">
              Multiple employees selected ({selectedInfo.employees.length})
            </div>
          ) : (
            <Select
              value={formData.employeeId?.toString()}
              onValueChange={(value) => setFormData(prev => ({ ...prev, employeeId: parseInt(value) }))}
              disabled={!shift?.id}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select employee" />
              </SelectTrigger>
              <SelectContent>
                {employees?.map((emp: any) => (
                  <SelectItem key={emp.id} value={emp.id.toString()}>
                    {emp.firstName} {emp.lastName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </div>

        <div>
          <Label htmlFor="location">Location</Label>
          <Select
            value={formData.locationId?.toString()}
            onValueChange={(value) => setFormData(prev => ({ ...prev, locationId: parseInt(value) }))}
          >
            <SelectTrigger>
              <SelectValue placeholder="Select location" />
            </SelectTrigger>
            <SelectContent>
              {locations?.map((loc: any) => (
                <SelectItem key={loc.id} value={loc.id.toString()}>
                  {loc.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="startTime">Start Time</Label>
          <Input
            id="startTime"
            type="time"
            value={formData.startTime}
            onChange={(e) => setFormData(prev => ({ ...prev, startTime: e.target.value }))}
          />
        </div>

        <div>
          <Label htmlFor="endTime">End Time</Label>
          <Input
            id="endTime"
            type="time"
            value={formData.endTime}
            onChange={(e) => setFormData(prev => ({ ...prev, endTime: e.target.value }))}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="shiftTypeId">Shift Type</Label>
          <Select
            value={formData.shiftTypeId?.toString()}
            onValueChange={(value) => {
              const shiftTypeId = parseInt(value);
              const shiftType = shiftTypes?.find(t => t.id === shiftTypeId);
              setFormData(prev => ({
                ...prev,
                shiftTypeId,
                shiftType: shiftType || { id: shiftTypeId, name: 'unknown', label: 'Unknown', color: 'bg-gray-100' }
              }));
            }}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {shiftTypes?.map(type => (
                <SelectItem key={type.id} value={type.id.toString()}>
                  <div className="flex items-center gap-2">
                    <div className={`w-3 h-3 rounded ${type.color}`} />
                    {type.label}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label htmlFor="status">Status</Label>
          <Select
            value={formData.status}
            onValueChange={(value) => setFormData(prev => ({ ...prev, status: value as any }))}
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="scheduled">Scheduled</SelectItem>
              <SelectItem value="confirmed">Confirmed</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div>
        <Label htmlFor="comments">Comments</Label>
        <Textarea
          id="comments"
          placeholder="Add any notes or comments..."
          value={formData.comments}
          onChange={(e) => setFormData(prev => ({ ...prev, comments: e.target.value }))}
        />
      </div>

      {getOverlapErrorMessage(formData, employees, !!isMultipleCells, selectedCells, shift) && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3 mt-2">
          <div className="text-sm text-red-800">
            {getOverlapErrorMessage(formData, employees, !!isMultipleCells, selectedCells, shift)}
          </div>
        </div>
      )}

      <div className="flex justify-between">
        <div>
          {shift?.id && onDelete && (
            <Button variant="destructive" onClick={() => onDelete(shift.id!)}>
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
          )}
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button 
            onClick={() => onSave(formData)}
            disabled={isSaveDisabled()}
          >
            Save
          </Button>
        </div>
      </div>
    </div>
  );
}

// Shift Requests Panel Component
function ShiftRequestsPanel({
  requests,
  employees,
  onApprove,
  onReject
}: {
  requests: ShiftRequest[];
  employees: any[];
  onApprove: (id: number) => void;
  onReject: (id: number) => void;
}) {
  const getEmployeeName = (employeeId: number) => {
    const emp = employees?.find((e: any) => e.id === employeeId);
    return emp ? `${emp.firstName} ${emp.lastName}` : 'Unknown';
  };

  return (
    <ScrollArea className="h-96">
      <div className="space-y-4">
        {requests.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            No pending requests
          </div>
        ) : (
          requests.map((request) => (
            <Card key={request.id}>
              <CardContent className="p-4">
                <div className="flex justify-between items-start">
                  <div className="space-y-1">
                    <div className="font-medium">
                      {getEmployeeName(request.employeeId)}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {request.type === 'swap' && 'Shift Swap Request'}
                      {request.type === 'time-off' && 'Time Off Request'}
                      {request.type === 'availability' && 'Availability Change'}
                    </div>
                    <div className="text-sm">
                      {request.reason}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Requested: {format(new Date(request.createdAt), 'MMM d, yyyy')}
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => onReject(request.id)}
                    >
                      <XCircle className="h-4 w-4 mr-1" />
                      Reject
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => onApprove(request.id)}
                    >
                      <CheckCircle className="h-4 w-4 mr-1" />
                      Approve
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </ScrollArea>
  );
}

// Templates Panel Component
function TemplatesPanel({
  templates,
  selectedCells,
  onApplyTemplate
}: {
  templates: any[];
  selectedCells: Set<string>;
  onApplyTemplate: (template: any) => void;
}) {
  return (
    <div className="space-y-4">
      <div className="text-sm text-muted-foreground">
        Apply a template to {selectedCells.size} selected cells
      </div>

      <ScrollArea className="h-96">
        <div className="grid grid-cols-2 gap-4">
          {templates.map((template) => {
            const templateData = typeof template.templateData === 'string'
              ? JSON.parse(template.templateData)
              : template.templateData;

            return (
              <Card key={template.id} className="cursor-pointer hover:bg-muted/50" onClick={() => onApplyTemplate(template)}>
                <CardContent className="p-4">
                  <div className="space-y-2">
                    <div className="font-medium">{template.name}</div>
                    <div className="text-sm text-muted-foreground">{template.description}</div>
                    <Badge variant="secondary" className="text-xs">
                      {template.category}
                    </Badge>
                    {templateData?.shifts && templateData.shifts.length > 0 && (
                      <div className="text-xs text-muted-foreground">
                        {templateData.shifts.map((shift: any, index: number) => (
                          <div key={index} className="flex items-center gap-1">
                            <Clock className="h-3 w-3" />
                            {shift.startTime} - {shift.endTime}
                            {shift.shiftType && ` (${shift.shiftType})`}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}


function EmployeeSchedulingSidebar({
  weekStart,
  timeZone,
  navigateWeek,
  goToToday,
  searchTerm,
  setSearchTerm,
  selectedLocation,
  setSelectedLocation,
  locations,
  selectedDepartment,
  setSelectedDepartment,
  departments,
  setShowShiftDialog,
  selectedCells,
  filteredEmployees,
  selectedEmployee,
  shiftTypes,
  setEditingShift,
  setShowTemplates,
}) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex relative">
      {/* Sidebar */}
      <div
        className={`relative bg-card border-r overflow-y-auto transition-all duration-300 ${collapsed ? "w-0 p-0 overflow-hidden" : "w-80 p-4"
          }`}
      >
        {/* Collapse Button */}
        {!collapsed && (
          <div className="absolute top-6 right-[20px] z-20">
            <Button
              size="icon"
              variant="default"
              className="h-6 w-6 rounded-full shadow-md"
              onClick={() => setCollapsed(true)}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
          </div>
        )}

        {/* Sidebar Content */}
        {!collapsed && (
          <div className="space-y-4">
            {/* Header */}
            <div>
              <h2 className="text-xl font-semibold">Employee Roster</h2>
              <p className="text-sm text-muted-foreground">
                Drag & drop to manage shifts
              </p>
            </div>



            {/* Filters */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Filters</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <Label htmlFor="search">Search Employees</Label>
                  <div className="relative">
                    <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="search"
                      placeholder="Search by name..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-8"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="location">Location</Label>
                  <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Locations</SelectItem>
                      {locations?.map((location: any) => (
                        <SelectItem key={location.id} value={location.id.toString()}>
                          {location.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="department">Department</Label>
                  <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Departments</SelectItem>
                      {departments?.map((dept: any) => (
                        <SelectItem key={dept.id} value={dept.id.toString()}>
                          {dept.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start"
                  onClick={() => {
                    setShowShiftDialog(true);
                    const employee = filteredEmployees?.find(
                      (e) => e.id === selectedEmployee.id
                    );
                    setEditingShift({
                      employeeId: employee.id,
                      locationId: employee.locationId || 1,
                      date: selectedEmployee?.date,
                      startTime: "09:00",
                      endTime: "17:00",
                      shiftTypeId: shiftTypes?.[0]?.id || 1,
                      shiftType:
                        shiftTypes?.[0] || {
                          id: 1,
                          name: "training",
                          label: "Training",
                          color: "bg-blue-100",
                        },
                      status: "Scheduled",
                    });
                  }}
                  disabled={selectedCells.size === 0}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add Shift ({selectedCells.size} selected)
                </Button>

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-start"
                  onClick={() => setShowTemplates(true)}
                  disabled={selectedCells.size === 0}
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Apply Template ({selectedCells.size} selected)
                </Button>

              </CardContent>
            </Card>

            {/* Legend */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm">Shift Types</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {shiftTypes?.map((type) => (
                  <div key={type.name} className="flex items-center space-x-2">
                    <div
                      className={`w-3 h-3 rounded ${type.color || "bg-gray-100"}`}
                    />
                    <span className="text-sm">{type.label || type.name}</span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        )}
      </div>

      {/* Expand Button (visible when sidebar is collapsed) */}
      {collapsed && (
        <div className="absolute top-14 -left-3 z-20">
          <Button
            size="icon"
            variant="default"
            className="h-8 w-8 rounded-full shadow-md"
            onClick={() => setCollapsed(false)}
          >
            <ChevronRight className="h-7 w-" />
          </Button>
        </div>
      )}


    </div>
  );
}



const handlePrintSchedule = () => {
  const printStyle = document.createElement("style");

  printStyle.textContent = `
                  @media print {

                    /* ===============================
                       FORCE LIGHT MODE FOR PRINT
                       =============================== */
                    html,
                    body {
                    background: #ffffff !important;
                  color: #000000 !important;
      }

                  html.dark,
                  body.dark,
                  .dark {
                    background: #ffffff !important;
                  color: #000000 !important;
      }

                  /* Prevent dark empty pages */
                  * {
                    background - color: transparent !important;
                  box-shadow: none !important;
      }

                  /* ===============================
                     VISIBILITY CONTROL
                     =============================== */
                  body * {
                    visibility: hidden;
      }

                  .print-only,
                  .print-only * {
                    visibility: visible;
      }

                  .print-only {
                    display: block;
                  position: absolute;
                  inset: 0;
                  padding: 14px;
                  background: #ffffff !important;
                  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      }

                  /* ===============================
                     PAGE SETUP
                     =============================== */
                  @page {
                    size: landscape;
                  margin: 0.6cm;
      }

                  /* ===============================
                     HIDE UI ELEMENTS
                     =============================== */
                  button,
                  img:not(.print-logo img),
                  [class*="sidebar"],
                  [class*="mobile-nav"],
                  [class*="toolbar"],
                  [class*="popover"],
                  [class*="dropdown"],
                  .no-print {
                    display: none !important;
      }

                  /* ===============================
                     HEADER (LOGO ONLY)
                     =============================== */
                  .print-header {
                    display: flex;
                  justify-content: center;
                  margin-bottom: 6px;
      }

                  .print-logo img,
                  .print-logo svg {
                    max - height: 60px;
      }

                  /* ===============================
                     TABLE
                     =============================== */
                  .print-calendar-table {
                    width: 100%;
                  border-collapse: collapse;
                  font-size: 9.5px;
      }

                  .print-calendar-table th,
                  .print-calendar-table td {
                    border: 1px solid #334155;
                  padding: 3px 4px;
                  vertical-align: top;
      }

                  .print-calendar-table th {
                    background: #f1f5f9 !important;
                  font-weight: 600;
                  text-align: center;
                  white-space: nowrap;
                  color: #0f172a !important;
      }

                  /* ===============================
                     EMPLOYEE COLUMN
                     =============================== */
                  .print-emp-header {
                    background: #e2e8f0 !important;
      }

                  .print-emp {
                    background: #e2e8f0 !important;
                  font-weight: 700;
                  font-size: 9.5px;
                  white-space: nowrap;
                  color: #020617 !important;
      }

                  /* ===============================
                     SHIFTS (COLOR PRESERVED)
                     =============================== */
                  .print-shift {
                    font - size: 8.5px;
                  line-height: 1.25;
                  margin-bottom: 2px;
                  padding: 2px 4px;
                  color: #020617 !important;
                  print-color-adjust: exact !important;
                  -webkit-print-color-adjust: exact !important;
      }

                  .print-time {
                    font - weight: 600;
      }

                  .print-type {
                    font - size: 7.5px;
                  opacity: 0.75;
      }

                  /* ===============================
                     LEAVE
                     =============================== */
                  .print-leave {
                    font - size: 8px;
                  font-weight: 700;
                  text-align: center;
                  color: #7f1d1d !important;
                  background: #fee2e2 !important;
                  padding: 3px 4px;
                  border-radius: 3px;
      }

                  /* ===============================
                     FOOTER
                     =============================== */
                  .print-footer {
                    margin - top: 6px;
                  padding-top: 4px;
                  border-top: 1px solid #cbd5f5;
                  font-size: 9px;
                  text-align: center;
                  color: #475569 !important;
      }

                  /* ===============================
                     PAGE BREAK SAFETY
                     =============================== */
                  table {
                    page -break-inside: auto;
      }

                  tr {
                    page -break-inside: avoid;
                  page-break-after: auto;
      }

                  .sticky {
                    position: static !important;
      }

                  .overflow-auto {
                    overflow: visible !important;
      }
    }
                  `;

  document.head.appendChild(printStyle);
  window.print();

  setTimeout(() => {
    document.head.removeChild(printStyle);
  }, 800);
};



