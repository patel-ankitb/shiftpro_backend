import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { useAuth } from "@/hooks/use-auth";
import { UserAvatar } from "@/components/ui/user-avatar";
import { 
  Clock, 
  Calendar,
  Plane,
  CheckCircle,
  AlertTriangle,
  TrendingUp,
  MapPin,
  Plus,
  User
} from "lucide-react";
import { format, isToday, isYesterday } from "date-fns";
import moment from "moment-timezone";
import { getWorkplaceTimezone } from "@/lib/date-utils";
  import { getUpcomingShifts } from "@/utils";

interface EmployeeShift {
  id: number;
  date: string;
  startTime: string;
  endTime: string;
  location: string;
  department: string;
  status: string;
}

interface EmployeeTimeEntry {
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
  status: string;
  createdAt: string;
}

interface EmployeeLeaveRequest {
  id: number;
  type: string;
  startDate: string;
  endDate: string;
  status: string;
  reason: string;
}

// Helper function to calculate total hours from timestamps
function calculateTotalHours(clockIn: string, clockOut: string | null, breakMinutes: number = 0): number {
  if (!clockIn || !clockOut) return 0;
  
  try {
    const startTime = new Date(clockIn);
    const endTime = new Date(clockOut);
    
    if (isNaN(startTime.getTime()) || isNaN(endTime.getTime())) return 0;
    
    const diffInMs = endTime.getTime() - startTime.getTime();
    const diffInHours = diffInMs / (1000 * 60 * 60);
    
    // Subtract break time (convert minutes to hours)
    const breakHours = breakMinutes / 60;
    
    return Math.max(0, diffInHours - breakHours);
  } catch (error) {
    return 0;
  }
}

// Helper function to format date for display
function formatDateForDisplay(dateString: string, timeZone:string): string {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Invalid date';
    
    if (isToday(date)) {
      return 'Today';
    } else if (isYesterday(date)) {
      return 'Yesterday';
    } else {
      return moment.tz(date, timeZone).format("MMM D");
    }
  } catch (error) {
    return 'Invalid date';
  }
}

// Helper function to format time for display
function formatTimeForDisplay(timeString: string, timeZone:string): string {
  try {
    const time = new Date(timeString);
    if (isNaN(time.getTime())) return "Invalid time";

    return moment.tz(time, timeZone).format("HH:mm");
  } catch (error) {
    return 'Invalid time';
  }
}

export default function EmployeeDashboard() {
  const { user } = useAuth();

  // Fetch employee-specific data
  const { data: upcomingShifts, isLoading: shiftsLoading, error: shiftsError } = useQuery({
    queryKey: ['/api/employees/my-shifts'],
  });

  // Debug logging
  console.log('Employee Dashboard - Upcoming Shifts:', upcomingShifts);
  console.log('Employee Dashboard - Shifts Loading:', shiftsLoading);
  console.log('Employee Dashboard - Shifts Error:', shiftsError);

  const { data: timeEntries } = useQuery({
    queryKey: ["/api/time-entries", { employeeId: user?.id }],
  });
 
    // Get current employee profile for the logged-in user
    const { data: currentEmployee } = useQuery({
      queryKey: ["/api/employees/profile"],
    });

  const { data: leaveRequests } = useQuery({
    queryKey: ['/api/leave-requests', { employeeId: user?.id }],
  });
  // Filter requests based on user role

    const isEmployee = user?.role === "employee";
    const userLeaveRequests = isEmployee
      ? leaveRequests?.filter(
          (req) => req.employeeId === currentEmployee?.id
        ) || []
      : leaveRequests || [];

  const { data: myProfile } = useQuery({
    queryKey: ['/api/employees/profile'],
  });

  // Fetch user profile data for profile picture
  const { data: userProfile } = useQuery({
    queryKey: [`/api/users/${user?.id}`],
    enabled: !!user?.id,
  });

  // Fetch employee details to get employee profile photo
  const { data: employeeDetails } = useQuery({
    queryKey: [`/api/employees`],
    select: (data: any[]) => data.find((emp: any) => emp.userId === user?.id),
    enabled: !!user?.id,
  });

      const timeZone = user?.workPlaceTz || "Australia/Melbourne";

  // Calculate weekly hours from time entries
  const thisWeekHours = timeEntries ? 
    (timeEntries as EmployeeTimeEntry[])
      .filter(entry => {
        if (!entry.clockIn) return false;
        const entryDate = new Date(entry.clockIn);
        const weekStart = new Date();
        weekStart.setDate(weekStart.getDate() - weekStart.getDay());
        return entryDate >= weekStart;
      })
      .reduce((total, entry) => {
        const hours = calculateTotalHours(entry.clockIn, entry.clockOut, entry.breakMinutes);
        return total + hours;
      }, 0) : 0;

  const nextShift =
    upcomingShifts && getUpcomingShifts(upcomingShifts, timeZone, "7d")[0]
      ? (getUpcomingShifts(upcomingShifts, timeZone,"7d")[0] as EmployeeShift)
      : null;
  const pendingLeave = leaveRequests
    ? (leaveRequests as EmployeeLeaveRequest[]).filter(
        (req) => req.status === "pending"
      ).length
    : 0;

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <UserAvatar 
            user={{
              firstName: userProfile?.firstName || employeeDetails?.firstName,
              lastName: userProfile?.lastName || employeeDetails?.lastName,
              username: user?.username,
              profilePicture: employeeDetails?.profilePhoto || userProfile?.profilePicture
            }}
            size="lg"
            className="h-12 w-12"
          />
          <div>
            <h1 className="text-2xl font-bold">
              Welcome back, {(userProfile?.firstName || employeeDetails?.firstName) && (userProfile?.lastName || employeeDetails?.lastName)
                ? `${userProfile?.firstName || employeeDetails?.firstName} ${userProfile?.lastName || employeeDetails?.lastName}`
                : user?.username}!
            </h1>
            <p className="text-muted-foreground">Here's your personal workspace overview</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
            <User className="h-3 w-3 mr-1" />
            Employee
          </Badge>
        </div>
      </div>

      {/* Personal Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">This Week's Hours</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{thisWeekHours.toFixed(1)}h</div>
            <p className="text-xs text-muted-foreground">
              {thisWeekHours > 40 ? `+${(thisWeekHours - 40).toFixed(1)}h overtime` : `${(40 - thisWeekHours).toFixed(1)}h remaining`}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Next Shift</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {nextShift
                ? moment.tz(nextShift.startTime, timeZone).format("ddd")
                : "None"}
            </div>
            <p className="text-xs text-muted-foreground">
              {nextShift
                ? `${moment
                    .tz(nextShift.startTime, timeZone)
                    .format("HH:mm")} - ${moment
                    .tz(nextShift.endTime, timeZone)
                    .format("HH:mm")}`
                : "No upcoming shifts"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Leave Requests</CardTitle>
            <Plane className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingLeave}</div>
            <p className="text-xs text-muted-foreground">
              {pendingLeave > 0 ? 'pending approval' : 'all approved'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Attendance Rate</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">98.5%</div>
            <p className="text-xs text-muted-foreground">
              <TrendingUp className="inline h-3 w-3 mr-1" />
              Excellent record
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Upcoming Shifts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Upcoming Shifts
            </CardTitle>
            <CardDescription>
              Your scheduled shifts for the next 24 hours
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {(getUpcomingShifts(upcomingShifts, timeZone, "24h") &&
                (
                  getUpcomingShifts(
                    upcomingShifts,
                    timeZone,
                    "24h"
                  ) as EmployeeShift[]
                )
                  .slice(0, 5)
                  .map((shift) => (
                    <div
                      key={shift.id}
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                          <Calendar className="h-5 w-5 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium">
                            {moment
                              .tz(shift.startTime, timeZone)
                              .format("dddd, MMM D")}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            {moment
                              .tz(shift.startTime, timeZone)
                              .format("HH:mm")}{" "}
                            -{" "}
                            {moment.tz(shift.endTime, timeZone).format("HH:mm")}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <Badge variant="outline">{shift.location}</Badge>
                        <p className="text-xs text-muted-foreground mt-1">
                          {shift.department}
                        </p>
                      </div>
                    </div>
                  ))) || (
                <div className="text-center py-8 text-muted-foreground">
                  <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No upcoming shifts scheduled</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>Common tasks you can perform</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <Button variant="outline" className="h-20 flex flex-col gap-2">
                <Clock className="h-5 w-5" />
                <span className="text-sm">Clock In/Out</span>
              </Button>
              <Button variant="outline" className="h-20 flex flex-col gap-2">
                <Plane className="h-5 w-5" />
                <span className="text-sm">Request Leave</span>
              </Button>
              <Button variant="outline" className="h-20 flex flex-col gap-2">
                <Calendar className="h-5 w-5" />
                <span className="text-sm">View Schedule</span>
              </Button>
              <Button variant="outline" className="h-20 flex flex-col gap-2">
                <User className="h-5 w-5" />
                <span className="text-sm">My Profile</span>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity & Notifications */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Time Entries */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Recent Time Entries
            </CardTitle>
            <CardDescription>Your clock in/out history</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {timeEntries &&
                (timeEntries as EmployeeTimeEntry[])
                  .slice(0, 5)
                  .map((entry) => {
                    const totalHours = calculateTotalHours(
                      entry.clockIn,
                      entry.clockOut,
                      entry.breakMinutes
                    );
                    return (
                      <div
                        key={entry.id}
                        className="flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-3 h-3 rounded-full ${
                              entry.status === "completed"
                                ? "bg-green-500"
                                : entry.status === "active"
                                ? "bg-blue-500"
                                : entry.status === "on_break"
                                ? "bg-yellow-500"
                                : "bg-gray-500"
                            }`}
                          />
                          <div>
                            <p className="font-medium">
                              {formatDateForDisplay(entry.clockIn, timeZone)}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {formatTimeForDisplay(entry.clockIn, timeZone)} -{" "}
                              {entry.clockOut
                                ? formatTimeForDisplay(entry.clockOut, timeZone)
                                : "In progress"}
                              {entry.breakMinutes > 0 &&
                                entry.status === "completed" && (
                                  <span className="text-orange-600 ml-2">
                                    ({entry.breakMinutes}min break)
                                  </span>
                                )}
                            </p>
                            {(entry.location || entry.notes) && (
                              <div className="text-xs text-muted-foreground space-y-1">
                                {entry.location && (
                                  <p className="flex items-center gap-1">
                                    <MapPin className="h-3 w-3" />
                                    {entry.location}
                                  </p>
                                )}
                                {entry.notes && (
                                  <p className="text-xs text-muted-foreground italic">
                                    {entry.notes}
                                  </p>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-medium">
                            {totalHours > 0 ? `${totalHours.toFixed(1)}h` : "-"}
                          </p>
                          <Badge
                            variant={
                              entry.status === "completed"
                                ? "default"
                                : "secondary"
                            }
                          >
                            {entry.status.replace("_", " ")}
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
              {(!timeEntries || timeEntries.length === 0) && (
                <div className="text-center py-4 text-muted-foreground">
                  <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No recent time entries</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Leave Requests */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Plane className="h-5 w-5" />
              Leave Requests
            </CardTitle>
            <CardDescription>Your submitted leave requests</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(userLeaveRequests &&
                (userLeaveRequests as EmployeeLeaveRequest[])
                  .slice(0, 5)
                  .map((request) => (
                    <div
                      key={request.id}
                      className="flex items-center justify-between"
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-3 h-3 rounded-full ${
                            request.status === "approved"
                              ? "bg-green-500"
                              : request.status === "pending"
                              ? "bg-yellow-500"
                              : "bg-red-500"
                          }`}
                        />
                        <div>
                          <p className="font-medium">{request.type}</p>
                          <p className="text-sm text-muted-foreground">
                            {`${moment
                              .tz(request.startDate, timeZone)
                              .format("MMM D, YYYY")} - ${moment
                              .tz(request.endDate, timeZone)
                              .format("MMM D, YYYY")}`}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant={
                          request.status === "approved"
                            ? "default"
                            : request.status === "pending"
                            ? "secondary"
                            : "destructive"
                        }
                      >
                        {request.status}
                      </Badge>
                    </div>
                  ))) || (
                <div className="text-center py-4 text-muted-foreground">
                  <Plane className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">No leave requests</p>
                </div>
              )}
              <Separator />
              <Button variant="outline" className="w-full">
                <Plus className="h-4 w-4 mr-2" />
                Request New Leave
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
