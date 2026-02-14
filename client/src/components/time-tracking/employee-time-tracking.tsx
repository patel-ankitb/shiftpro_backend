import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { 
  Clock, 
  Play, 
  Square, 
  Calendar,
  MapPin,
  Building2,
  Timer,
  CheckCircle,
  AlertCircle
} from "lucide-react";
import { format, isToday, differenceInMinutes, differenceInHours } from "date-fns";
import moment from "moment-timezone";
import { getWorkplaceTimezone } from "@/lib/date-utils";

interface TimeEntry {
  id: number;
  workplaceId: number;
  employeeId: number;
  shiftId?: number;
  clockIn: string;
  clockOut: string | null;
  breakStart: string | null;
  breakEnd: string | null;
  breakMinutes: number;
  location: string;
  notes: string;
  status: 'active' | 'on_break' | 'completed';
  createdAt: string;
}

export default function EmployeeTimeTracking() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update current time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  // Fetch current employee profile to get employee ID
  const { data: currentEmployee } = useQuery({
    queryKey: ['/api/employees/profile'],
    enabled: !!user?.id,
  });

  // Fetch employee's time entries
  const { data: timeEntries = [] } = useQuery({
    queryKey: ['/api/time-entries', { employeeId: user?.id }],
  });
 
   const timeZone = user?.workPlaceTz || "Australia/Melbourne"; 
   
  // Get today's time entry
  const todayEntry = (timeEntries as TimeEntry[]).find(entry => 
    entry.clockIn && isToday(new Date(entry.clockIn))
  );
  
  const isClockedIn = todayEntry && todayEntry.clockIn && !todayEntry.clockOut;
  const hasCompletedToday = todayEntry && todayEntry.clockIn && todayEntry.clockOut;
  const isOnBreak = todayEntry && todayEntry.status === 'on_break' && todayEntry.breakStart && !todayEntry.breakEnd;

  // Calculate hours worked today
  const hoursWorkedToday = () => {
    if (!todayEntry || !todayEntry.clockIn) return 0;
    
    try {
      const clockInTime = new Date(todayEntry.clockIn);
      const clockOutTime = todayEntry.clockOut 
        ? new Date(todayEntry.clockOut)
        : currentTime;
      
      const minutes = differenceInMinutes(clockOutTime, clockInTime);
      return Math.max(0, minutes / 60);
    } catch (error) {
      console.error('Error calculating hours worked:', error);
      return 0;
    }
  };

  // Clock in mutation
  const clockInMutation = useMutation({
    mutationFn: (data: any) => apiRequest('/api/time-entries', 'POST', data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/time-entries'] });
      toast({
        title: "Clocked In",
        description: "You have successfully clocked in for today.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to clock in. Please try again.",
        variant: "destructive",
      });
    }
  });

  // Clock out mutation
  const clockOutMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/time-entries/${id}`, 'PUT', { 
      clockOut: currentTime.toISOString(),
      status: 'completed'
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/time-entries'] });
      toast({
        title: "Clocked Out",
        description: "You have successfully clocked out for today.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to clock out. Please try again.",
        variant: "destructive",
      });
    }
  });

  // Break start mutation
  const breakStartMutation = useMutation({
    mutationFn: (id: number) => {
      return apiRequest(`/api/time-entries/${id}`, 'PUT', {
        breakStart: currentTime.toISOString(),
        status: 'on_break'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/time-entries'] });
      toast({
        title: "Break Started",
        description: "You have started your break.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to start break. Please try again.",
        variant: "destructive",
      });
    }
  });

  // Break end mutation  
  const breakEndMutation = useMutation({
    mutationFn: (id: number) => {
      if (!todayEntry?.breakStart) {
        throw new Error("No break start time found");
      }
      
      const breakStartTime = new Date(todayEntry.breakStart);
      const breakDuration = differenceInMinutes(currentTime, breakStartTime);
      
      return apiRequest(`/api/time-entries/${id}`, 'PUT', {
        breakEnd: currentTime.toISOString(),
        breakMinutes: breakDuration,
        status: 'active'
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/time-entries'] });
      toast({
        title: "Break Ended",
        description: "You have ended your break and returned to work.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to end break. Please try again.",
        variant: "destructive",
      });
    }
  });

  const handleClockIn = () => {
    if (!currentEmployee?.id) {
      toast({
        title: "Error",
        description: "Employee profile not found. Please contact support.",
        variant: "destructive",
      });
      return;
    }
    
    clockInMutation.mutate({
      workplaceId: 1, // Default workplace
      employeeId: currentEmployee.id,
      clockIn: currentTime.toISOString(),
      location: "Main Store", // Default location
      notes: "",
      status: "active"
    });
  };

  const handleClockOut = () => {
    if (todayEntry) {
      clockOutMutation.mutate(todayEntry.id);
    }
  };

  const handleBreakStart = () => {
    if (todayEntry) {
      breakStartMutation.mutate(todayEntry.id);
    }
  };

  const handleBreakEnd = () => {
    if (todayEntry) {
      breakEndMutation.mutate(todayEntry.id);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'on_break':
        return 'bg-orange-100 text-orange-800';
      case 'completed':
        return 'bg-blue-100 text-blue-800';
      case 'pending_approval':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Time Tracking</h2>
          <p className="text-muted-foreground">
            Clock in and out, manage your work hours
          </p>
        </div>
        <div className="text-right">
          <div className="text-2xl font-mono font-bold">
            {moment.tz(currentTime, timeZone).format("HH:mm:ss")}
          </div>
          <div className="text-sm text-muted-foreground">
            {moment.tz(currentTime, timeZone).format("dddd, MMM D, YYYY")}
          </div>
        </div>
      </div>

      {/* Today's Time Card */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Clock className="h-5 w-5" />
              <span>Today's Time</span>
            </div>
            {isClockedIn && (
              <Badge variant="outline" className="bg-green-50 text-green-700">
                Currently Working
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {/* Clock In/Out Status */}
            <div className="flex items-center justify-between p-4 rounded-lg bg-muted/50">
              <div className="space-y-1">
                <div className="font-medium">
                  {isClockedIn ? 'Working Since' : hasCompletedToday ? 'Work Completed' : 'Not Clocked In'}
                </div>
                <div className="text-sm text-muted-foreground">
                  {todayEntry?.clockIn ? (
                    <div>
                      {(() => {
                        try {
                          const startTime = moment
                            .tz(todayEntry.clockIn, timeZone)
                            .format("HH:mm");

                          const endTime = todayEntry.clockOut
                            ? moment
                                .tz(todayEntry.clockOut, timeZone)
                                .format("HH:mm")
                            : null;
                          return `Started: ${startTime}${
                            endTime ? ` • Ended: ${endTime}` : ""
                          }`;
                        } catch (error) {
                          return 'Invalid time data';
                        }
                      })()}
                    </div>
                  ) : (
                    "Ready to start your workday"
                  )}
                </div>
                {isClockedIn && (
                  <div className="text-lg font-semibold text-primary">
                    {hoursWorkedToday().toFixed(1)} hours worked
                  </div>
                )}
              </div>
              <div className="flex items-center space-x-2">
                {/* {!isClockedIn && !hasCompletedToday && (
                  <Button
                    onClick={handleClockIn}
                    disabled={clockInMutation.isPending}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <Play className="h-4 w-4 mr-2" />
                    Clock In
                  </Button>
                )} */}
                {/* {isClockedIn && (
                  <>
                    {!isOnBreak ? (
                      <Button
                        variant="outline"
                        onClick={handleBreakStart}
                        disabled={breakStartMutation.isPending}
                        className="bg-orange-50 hover:bg-orange-100 text-orange-700 border-orange-200"
                      >
                        <Timer className="h-4 w-4 mr-2" />
                        Start Break
                      </Button>
                    ) : (
                      <Button
                        variant="outline"
                        onClick={handleBreakEnd}
                        disabled={breakEndMutation.isPending}
                        className="bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200"
                      >
                        <Timer className="h-4 w-4 mr-2" />
                        End Break
                      </Button>
                    )}
                    <Button
                      onClick={handleClockOut}
                      disabled={clockOutMutation.isPending || isOnBreak}
                      className="bg-red-600 hover:bg-red-700"
                      title={isOnBreak ? "End your break first before clocking out" : "Clock out for the day"}
                    >
                      <Square className="h-4 w-4 mr-2" />
                      Clock Out
                    </Button>
                  </>
                )} */}
                {hasCompletedToday && (
                  <div className="flex items-center space-x-2 text-green-600">
                    <CheckCircle className="h-5 w-5" />
                    <span className="font-medium">Day Complete</span>
                  </div>
                )}
              </div>
            </div>

            {/* Break Status */}
            {todayEntry &&
              (todayEntry.breakStart ||
                todayEntry.breakEnd ||
                todayEntry.breakMinutes > 0) && (
                <div
                  className={`p-3 rounded-lg border ${
                    isOnBreak
                      ? "bg-orange-50 border-orange-200"
                      : "bg-blue-50 border-blue-200"
                  }`}
                >
                  <div
                    className={`flex items-center space-x-2 ${
                      isOnBreak ? "text-orange-800" : "text-blue-800"
                    }`}
                  >
                    <Timer className="h-4 w-4" />
                    <span className="font-medium">
                      {isOnBreak ? "Currently on Break" : "Break Information"}
                    </span>
                  </div>
                  <div
                    className={`text-sm mt-1 ${
                      isOnBreak ? "text-orange-700" : "text-blue-700"
                    }`}
                  >
                    {todayEntry.breakStart && (
                      <div>
                        Break started:{" "}
                        {moment
                          .tz(todayEntry.breakStart, timeZone)
                          .format("HH:mm")}
                        {todayEntry.breakEnd && (
                          <span>
                            {" "}
                            • Ended:{" "}
                            {moment
                              .tz(todayEntry.breakEnd, timeZone)
                              .format("HH:mm")}
                          </span>
                        )}
                        {!todayEntry.breakEnd && isOnBreak && (
                          <span>
                            {" "}
                            • Duration:{" "}
                            {differenceInMinutes(
                              currentTime,
                              new Date(todayEntry.breakStart)
                            )}{" "}
                            minutes
                          </span>
                        )}
                      </div>
                    )}
                    {todayEntry.breakMinutes > 0 && todayEntry.breakEnd && (
                      <div>
                        Total break time: {todayEntry.breakMinutes} minutes
                      </div>
                    )}
                  </div>
                </div>
              )}
          </div>
        </CardContent>
      </Card>

      {/* Recent Time Entries */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Calendar className="h-5 w-5" />
            <span>Recent Time Entries</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-64">
            <div className="space-y-3">
              {timeEntries.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No time entries recorded yet
                </div>
              ) : (
                (timeEntries as TimeEntry[]).map((entry, index) => (
                  <div key={entry.id}>
                    <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                      <div className="space-y-1">
                        <div className="font-medium">
                          {entry.clockIn
                            ? (() => {
                                try {
                                  return moment
                                    .tz(entry.clockIn, timeZone)
                                    .format("dddd, MMM D, YYYY");
                                } catch (error) {
                                  return "Invalid date";
                                }
                              })()
                            : "No date"}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {entry.clockIn ? (
                            <div>
                              {(() => {
                                try {
                                const clockInTime = moment
                                  .tz(entry.clockIn,timeZone)
                                  .format("HH:mm");

                                const clockOutTime = entry.clockOut
                                  ? moment
                                      .tz(entry.clockOut, timeZone)
                                      .format("HH:mm")
                                  : "Still working";
                                  return `${clockInTime} - ${clockOutTime}`;
                                } catch (error) {
                                  return "Invalid time data";
                                }
                              })()}
                              {entry.clockOut && (
                                <span className="ml-2 font-medium">
                                  ({(() => {
                                    const hours = differenceInHours(new Date(entry.clockOut), new Date(entry.clockIn));
                                    return hours > 0 ? `${hours.toFixed(1)} hours` : 'Less than 1 hour';
                                  })()})
                                </span>
                              )}
                            </div>
                          ) : (
                            "No time recorded"
                          )}
                        </div>
                        <div className="flex items-center space-x-4 text-sm">
                          <div className="flex items-center space-x-1">
                            <MapPin className="h-3 w-3" />
                            <span>{entry.location}</span>
                          </div>
                          {entry.notes && (
                            <div className="flex items-center space-x-1">
                              <AlertCircle className="h-3 w-3" />
                              <span>{entry.notes}</span>
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge 
                          variant="secondary" 
                          className={getStatusColor(entry.status)}
                        >
                          {entry.status.replace('_', ' ')}
                        </Badge>
                      </div>
                    </div>
                    {index < timeEntries.length - 1 && <Separator className="my-2" />}
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
