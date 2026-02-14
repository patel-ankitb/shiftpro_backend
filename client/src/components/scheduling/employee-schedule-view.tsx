import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Clock,
  MapPin,
  Building2,
  ChevronLeft,
  ChevronRight,
  Eye,
  Calendar,
} from "lucide-react";
import { getAllWeekDays, getEndOfWeek, getShiftStyles, getStartOfWeek, getUpcomingShifts } from "@/utils";
import { getWorkplaceTimezone } from "@/lib/date-utils";
import moment from "moment-timezone";
import { TooltipContent, TooltipProvider, TooltipTrigger } from "../ui/tooltip";
import { Tooltip } from "@radix-ui/react-tooltip";
import { Setting } from "@shared/schema";

interface EmployeeShift {
  id: number;
  startTime: string;
  endTime: string;
  status: string;
  notes?: string;
  employee?: {
    id: number;
    firstName: string;
    lastName: string;
    position?: string;
  };
  location?: {
    name: string;
  };
  shiftType?: {
    name: string;
    color?: string;
  };
  breakMinutes?: number;
}

interface EmployeeProfile {
  id: number;
  firstName: string;
  lastName: string;
  position?: string;
  [key: string]: any;
}

export default function EmployeeScheduleView() {
  const { user } = useAuth();
  const [currentWeek, setCurrentWeek] = useState(new Date());

  // Fetch current employee profile to get name
  const { data: employeeProfile } = useQuery<EmployeeProfile>({
    queryKey: ["/api/employees/profile"],
    enabled: !!user?.id && user.role === "employee",
  });

  const { data: settings = [], isLoading } = useQuery<Setting[]>({
    queryKey: ["/api/settings"],
  });

  const allowEmployeeViewOtherShifts = settings?.find((s)=> s.settingKey === "allowEmployeeViewOtherShifts")?.settingValue 

  const weekStartSetting = settings?.find((s)=> s.settingKey === "week_start")?.settingValue || 'monday' 

  // Get workplace settings for timezone
  const timeZone = user?.workPlaceTz || "Australia/Melbourne";

  // Calculate week range
  const weekStart = getStartOfWeek(currentWeek, timeZone, weekStartSetting);
  const weekEnd = getEndOfWeek(currentWeek, timeZone, weekStartSetting);
  const startDate = weekStart.toISOString();
  const endDate = weekEnd.toISOString();
  const weekDays = getAllWeekDays(currentWeek, timeZone, weekStartSetting);

  const weekStartTz = moment(weekStart).tz(timeZone);
  const weekEndTz = moment(weekStart).tz(timeZone).add(6, "days");

  // Shifts for current week
  const { data: weekShifts = [], isLoading: weekLoading } = useQuery<EmployeeShift[]>({
    queryKey: [`/api/shifts?startDate=${startDate}&endDate=${endDate}`, user?.id],
    enabled: !!user?.id,
  });

  // Upcoming shifts (independent of week)
  const { data: upcomingShifts = [], isLoading: upcomingLoading } = useQuery<EmployeeShift[]>({
    queryKey: ["/api/employees/my-shifts"],
    enabled: !!user?.id,
  });

  // Navigation
  const goToPreviousWeek = () =>
    setCurrentWeek((prev) => moment(prev).subtract(7, "days").toDate());
  const goToNextWeek = () =>
    setCurrentWeek((prev) => moment(prev).add(7, "days").toDate());
  const goToToday = () => setCurrentWeek(new Date());

  // Helpers
  const getShiftsForEmployee = (employeeId: string, day: Date) => {
    return weekShifts.filter(
      (shift: EmployeeShift) =>
        shift.employee &&
        shift.employee.firstName + shift.employee.lastName === employeeId &&
        moment(shift.startTime)
          .tz(timeZone)
          .isSame(moment(day).tz(timeZone), "day")
    );
  };

  const getUniqueEmployees = () => {
    const employeeMap = new Map();
    weekShifts.forEach((shift: EmployeeShift) => {
      if (shift.employee) {
        employeeMap.set(shift.employee.firstName + shift.employee.lastName, {
          id: shift.employee.firstName + shift.employee.lastName,
          firstName: shift.employee.firstName,
          lastName: shift.employee.lastName,
          position: shift.employee.position,
          isLoginedEmployee: shift.employee.id === user?.employeeId,
          color: shift.shiftType?.color,
        });
      }
    });
    return Array.from(employeeMap.values());
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "scheduled":
        return "bg-blue-100 text-blue-800";
      case "confirmed":
        return "bg-green-100 text-green-800";
      case "pending":
        return "bg-yellow-100 text-yellow-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <div className="flex h-screen overflow-hidden">
      {/* Header */}
       <div className="flex-1 flex flex-col overflow-hidden">
          <header className="bg-card shadow-sm border-b border-border px-6 pt-4 pb-2">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold">All Employees View</h2>
            <p className="text-sm text-muted-foreground">
              View upcoming shifts and schedule for all employees
            </p>
          </div>
        </div>
       </header>
    
        
   

      {/* Main Content Area */}
      <div className="flex-1 overflow-auto p-4 space-y-4">
        {/* Week Navigation */}
        <Card>
          <CardHeader className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={goToPreviousWeek}
                  className="h-8 w-8 p-0"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>

                <div className="text-center">
                  <div className="text-lg font-semibold">
                    {weekStartTz.format("MMM D")} -{" "}
                    {weekEndTz.format("MMM D, YYYY")}
                  </div>
                  <div className="text-sm text-muted-foreground">
                    Week of {weekStartTz.format("MMMM D")}
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={goToNextWeek}
                  className="h-8 w-8 p-0"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent>
            {/* Employee-centric Schedule Grid */}
            <div className="overflow-auto w-full max-h-[calc(100vh-200px)]">
              <div className="min-w-max">
                {/* Header Row */}
                <div className="sticky top-0 z-40 bg-background border-b-2 border-border">
                  <div className="flex">
                    <div className="w-32 sm:w-40 md:w-48 lg:w-52 xl:w-56 p-3 border-r bg-background flex-shrink-0 sticky left-0 z-50">
                      <span className="font-semibold text-sm text-muted-foreground">All Employee</span>
                    </div>

                    {weekDays.map((day, index) => {
                      const dayInTz = moment(day).tz(timeZone);
                      const isCurrentDay = dayInTz.isSame(
                        moment().tz(timeZone),
                        "day"
                      );

                      return (
                        <div
                          key={index}
                          className="flex-1 min-w-20 sm:min-w-24 md:min-w-28 lg:min-w-32 xl:min-w-36 p-3 border-r text-center"
                        >
                          <div className="text-xs font-medium text-muted-foreground uppercase">
                            {dayInTz.format("ddd")}
                          </div>
                          <div
                            className={`text-sm font-semibold ${
                              isCurrentDay
                                ? "text-blue-600 dark:text-blue-400"
                                : "text-foreground"
                            }`}
                          >
                            {dayInTz.format("MMM D")}
                          </div>
                          {isCurrentDay && (
                            <div className="mt-1 text-xs font-medium text-blue-600 dark:text-blue-400">
                              Today
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {weekLoading ? (
                  <div className="flex items-center justify-center h-64">
                    <div className="animate-spin rounded-full h-10 w-10 border-t-2 border-b-2 border-blue-500"></div>
                  </div>
                ) : weekShifts.length === 0 ? (
                  // Empty State
                  <div className="text-center py-16 text-muted-foreground">
                    <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No shifts scheduled this week</p>
                  </div>
                ) : (
                  <>
                    {/* Employee Rows */}
                    <div className="divide-y">
                      {getUniqueEmployees().filter((emp)=> {
                        if(!allowEmployeeViewOtherShifts){
                          return emp.isLoginedEmployee
                        }
                       return emp
                      }).map((employee) => {
                        return (
                          <div
                            key={employee.id}
                            className={`flex hover:bg-muted/30 transition-colors ${
                              employee.isLoginedEmployee
                                ? "bg-blue-50/60 dark:bg-blue-950/20"
                                : ""
                            }`}
                          >
                            {/* Employee Name */}
                            <div className="w-32 sm:w-40 md:w-48 lg:w-52 xl:w-56 border-r bg-background flex-shrink-0 md:sticky md:left-0 md:z-20 p-3">
                              <div className="flex items-center gap-4">
                                <div
                                  className={`bg-blue-100 rounded-full flex items-center justify-center }`}
                                >
                                  <span
                                    className={`font-medium text-blue-700 p-1 pr-2 pl-2`}
                                  >
                                    {employee.firstName?.[0]}
                                    {employee.lastName?.[0]}
                                  </span>
                                </div>
                                <div>
                                  <div className="font-medium text-sm flex items-center gap-2">
                                    {employee.firstName} {employee.lastName}
                                    {employee.isLoginedEmployee && (
                                      <span className="ml-1 px-2 py-0.5 text-xs rounded-full bg-green-100 text-green-700">
                                        You
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-xs text-muted-foreground">
                                    {employee.position || "Staff"}
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Daily Shifts */}
                            {weekDays.map((day, dayIndex) => {
                              const dayInTz = moment(day).tz(timeZone);
                              const dayShifts = getShiftsForEmployee(
                                employee.id,
                                day
                              );

                              return (
                                <div
                                  key={dayIndex}
                                  className="flex-1 min-w-20 sm:min-w-24 md:min-w-28 lg:min-w-32 xl:min-w-36 p-2 border-r min-h-[80px] text-foreground"
                                >
                                  {dayShifts.length === 0 ? (
                                    <div className="h-full flex items-center justify-center">
                                      <span className="text-xs text-muted-foreground">
                                        -
                                      </span>
                                    </div>
                                  ) : (
                                    <div className="space-y-1">
                                      {dayShifts.map((shift) => {
                                        const start = moment(shift.startTime).tz(
                                          timeZone
                                        );
                                        const end = moment(shift.endTime).tz(
                                          timeZone
                                        );

                                        const shiftColor =
                                          shift.shiftType?.color ||
                                          employee?.color ||
                                          "#6b7280";

                                        const shiftStyles =
                                          getShiftStyles(shiftColor);

                                        return (
                                          <div
                                            key={shift.id}
                                            className={`r rounded-lg transition-all relative p-2 ${shiftStyles} bg-gray-50 hover:bg-gray-100 dark:bg-gray-800 dark:hover:bg-gray-700`}
                                          >
                                            {/* Status indicator dot */}
                                            <TooltipProvider>
                                              <Tooltip>
                                                <TooltipTrigger asChild>
                                                  <div
                                                    className={`absolute top-2 right-2 w-2 h-2 rounded-full ${
                                                      shift.status === "confirmed"
                                                        ? "bg-green-500"
                                                        : shift.status ===
                                                          "Scheduled"
                                                        ? "bg-blue-500"
                                                        : shift.status === "pending"
                                                        ? "bg-yellow-500"
                                                        : shift.status ===
                                                          "cancelled"
                                                        ? "bg-red-500"
                                                        : "bg-blue-500"
                                                    }`}
                                                  />
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                  <p>{shift.status}</p>
                                                </TooltipContent>
                                              </Tooltip>
                                            </TooltipProvider>

                                            {/* Shift type */}
                                            <div className="flex items-center gap-2 mb-2">
                                              <div className="text-sm truncate text-gray-800 dark:text-gray-200">
                                                {shift.shiftType?.name || "Shift"}
                                              </div>
                                            </div>

                                            {/* Time */}
                                            <div className="flex items-center gap-1 mb-2">
                                              <Clock className="w-3 h-3 text-gray-400 dark:text-gray-600" />
                                              <div className="text-xs text-gray-800 dark:text-gray-200">
                                                {start.format("HH:mm")} -{" "}
                                                {end.format("HH:mm")}
                                              </div>
                                            </div>

                                            {/* Location */}
                                            <div className="flex items-center gap-1 mb-1">
                                              <MapPin className="w-3 h-3 opacity-150 text-gray-600 dark:text-gray-400" />
                                              <div className="text-xs truncate text-gray-700 dark:text-gray-300">
                                                {shift.location?.name ||
                                                  "Main Store"}
                                              </div>
                                            </div>

                                            {/* Break time if exists */}
                                            {shift.breakMinutes &&
                                              employee.isLoginedEmployee && (
                                                <div className="flex items-center gap-1">
                                                  <div className="w-3 h-3 flex items-center justify-center">
                                                  <div className="w-1.5 h-1.5 rounded-full bg-gray-600 dark:bg-gray-400" />
                                                  </div>
                                                <div className="text-xs text-gray-700 dark:text-gray-300">
                                                    {shift.breakMinutes} min break
                                                  </div>
                                                </div>
                                              )}

                                            {/* Hover effect overlay */}
                                            <div
                                              className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200 rounded-lg pointer-events-none"
                                              style={{
                                                background: `linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.2) 100%)`,
                                              }}
                                            />
                                          </div>
                                        );
                                      })}
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}

              
              </div>
              
            </div>
              <div className="mt-4 flex items-center gap-4 text-xs text-muted-foreground border-t pt-4">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-green-500"></div>
                    <span>Confirmed</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                    <span>Scheduled</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
                    <span>Pending</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500"></div>
                    <span>Cancelled</span>
                  </div>
                </div>
          </CardContent>
        </Card>

        {/* Upcoming Shifts */}
        <Card className="flex-shrink-0">
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Clock className="h-5 w-5" />
              <span>Upcoming Shifts</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-64 w-full">
              <div className="space-y-3">
                {upcomingShifts.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No upcoming shifts scheduled
                  </div>
                ) : (
                  getUpcomingShifts(upcomingShifts, timeZone,'7d').map(
                    (shift, index) => (
                      <div key={shift.id}>
                        <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                          <div className="space-y-1">
                            {/* Date */}
                            <div className="font-medium">
                              {moment(shift.date)
                                .tz(timeZone)
                                .format("dddd, MMM D")}
                            </div>

                            <div className="text-sm text-muted-foreground">
                              {moment
                                .tz(shift.startTime, timeZone)
                                .format("HH:mm")}{" "}
                              -{" "}
                              {moment.tz(shift.endTime, timeZone).format("HH:mm")}
                            </div>
                            {/* Shift Details */}
                            <div className="flex items-center space-x-4 text-sm">
                              <div className="flex items-center space-x-1">
                                <Building2 className="h-3 w-3" />
                                <span>{shift.department || "Shift"}</span>
                              </div>
                              <div className="flex items-center space-x-1">
                                <MapPin className="h-3 w-3" />
                                <span>{shift.location || "Location"}</span>
                              </div>
                            </div>

                            {/* Employee Info */}
                            {shift.employee && (
                              <div className="text-sm text-muted-foreground mt-1">
                                <span className="font-medium">
                                  {shift.employee.firstName}{" "}
                                  {shift.employee.lastName}
                                </span>
                                {shift.employee.position && (
                                  <span> • {shift.employee.position}</span>
                                )}
                              </div>
                            )}
                          </div>

                          {/* Status + Action */}
                          <div className="flex items-center space-x-2">
                            <Badge
                              variant="secondary"
                              className={getStatusColor(shift.status)}
                            >
                              {shift.status}
                            </Badge>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 w-8 p-0"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                        {index < upcomingShifts.length - 1 && (
                          <Separator className="my-2" />
                        )}
                      </div>
                    ))
                )}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
       </div>
     
    </div>
  );
}
