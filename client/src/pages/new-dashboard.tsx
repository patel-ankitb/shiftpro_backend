import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Sidebar from "@/components/layout/sidebar";
import MobileNav from "@/components/layout/mobile-nav";
import EmployeeDashboard from "@/components/dashboard/employee-dashboard";
import { useAuth } from "@/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";
import { useTheme } from "@/contexts/theme-context";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { z } from "zod";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import {
  Users,
  Clock,
  DollarSign,
  Calendar,
  TrendingUp,
  TrendingDown,
  AlertTriangle,
  CheckCircle,
  MapPin,
  Building2,
  Plus,
  Download,
  RefreshCw,
  BarChart3,
  PieChart,
  Activity,
  Target,
  Bell,
  Settings,
  Search,
  Filter,
  MoreHorizontal,
  ArrowUpRight,
  ArrowDownRight,
  Zap,
  Shield,
  Globe,
  Info,
  Coffee,
  Plane,
  ChevronRight,
  Check,
  X
} from "lucide-react";
import { Department, Employee } from "@shared/schema";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { getUpcomingShifts } from "@/utils";
import moment from "moment-timezone";
import { usePlan } from "@/contexts/plan-context";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { UserAvatar } from "@/components/ui/user-avatar";

interface DashboardStats {
  totalStaff: number;
  scheduledHours: number;
  openShifts: number;
  labourCost: number;
  attendanceRate: number;
  overtimeHours: number;
  leaveRequests: number;
  complianceScore: number;
}

interface RecentActivity {
  id: number;
  type: 'shift_created' | 'time_entry' | 'leave_request' | 'employee_added';
  description: string;
  timestamp: Date;
  user: string;
}

interface LocationMetrics {
  id: number;
  name: string;
  staffCount: number;
  hoursScheduled: number;
  utilization: number;
  revenue: number;
}

interface Alert {
  id: number;
  type: 'warning' | 'error' | 'info';
  title: string;
  message: string;
  timestamp: Date;
}

export default function NewDashboard() {
  const { user } = useAuth();
  const { plan, refetchPlan } = usePlan();
  const { hasPermission } = usePermissions();
  const { settings } = useTheme();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedPeriod, setSelectedPeriod] = useState("week");
  const [selectedLocation, setSelectedLocation] = useState("all");
  const [refreshing, setRefreshing] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  // Fetch dashboard data with proper authentication

  const STATUS_META: Record<
    string,
    { label: string; icon: any; color: string }
  > = {
    onDuty: {
      label: "On Duty",
      icon: Users,
      color: "bg-green-100 text-green-700",
    },
    onBreak: {
      label: "On Break",
      icon: Coffee,
      color: "bg-yellow-100 text-yellow-700",
    },
    absent: {
      label: "Absent",
      icon: AlertTriangle,
      color: "bg-red-100 text-red-700",
    },
    // onLeave: {
    //   label: "On Leave",
    //   icon: Plane,
    //   color: "bg-blue-100 text-blue-700",
    // },
    lateCheckIns: {
      label: "Late Check-ins",
      icon: Clock,
      color: "bg-orange-100 text-orange-700",
    },
  };

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: [`/api/dashboard/stats?period=${selectedPeriod}&location=${selectedLocation}`],
    refetchInterval: 30000, // Refresh every 30 seconds
  });

  console.log("dashboard count comes properlyyy hereeeee")
  console.log(stats)
  const { data: locations } = useQuery({
    queryKey: ['/api/locations'],
  });

  const { data: employees } = useQuery({
    queryKey: ['/api/employees'],
  });

  const { data: shifts } = useQuery({
    queryKey: ['/api/shifts'],
  });

  const { data: leaveRequests } = useQuery({
    queryKey: ['/api/leave-requests'],
  });

  const pendingLeaves = leaveRequests?.filter((req: any) => req.status === "pending") || [];

  const { data: activityData } = useQuery({
    queryKey: ['/api/dashboard/activity'],
    refetchInterval: 60000, // Refresh every minute
  });

  const { data: alertsData } = useQuery({
    queryKey: ['/api/dashboard/alerts'],
    refetchInterval: 60000, // Refresh every minute
  });

  const { data: employeeStatusData } = useQuery({
    queryKey: ['/api/dashboard/employee-status'],
    refetchInterval: 30000, // Refresh every 30 seconds 
  });
  console.log("🚀 ~ NewDashboard ~ employeeStatusData:", employeeStatusData)

  const { data: locationMetricsData } = useQuery({
    queryKey: ['/api/dashboard/locations-metrics'],
    refetchInterval: 120000, // Refresh every 2 minutes
  });

  const { data: departments } = useQuery<Department[]>({
    queryKey: ["/api/departments"],
  });

  const timeZone = user?.workPlaceTz || "Australia/Melbourne";
  // Form validation schema
  const employeeFormSchema = z
    .object({
      firstName: z.string().min(1, "First name is required"),
      lastName: z.string().min(1, "Last name is required"),
      phone: z.string().optional(),
      address: z.string().optional(),
      emergencyContact: z.string().optional(),
      employmentType: z.enum(["full-time", "part-time", "casual", "contract"]),
      position: z.string().min(1, "Position is required"),
      department: z.string().optional(),
      hourlyRate: z.string().optional(),
      weeklyHours: z.string().optional(),
      startDate: z.string().min(1, "Start date is required"),
      isActive: z.boolean().default(true),
      locationId: z.string().optional(),
      createUserAccount: z.boolean().default(true),
      email: z.string().optional(),
      username: z.string().optional(),
      password: z.string().optional(),
    })
    .refine(
      (data) => {
        if (data.createUserAccount) {
          return data.email && data.username && data.password;
        }
        return true;
      },
      {
        message:
          "Email, username, and password are required when creating a user account",
        path: ["createUserAccount"],
      }
    )
    .refine(
      (data) => {
        if (data.createUserAccount && data.email) {
          return z.string().email().safeParse(data.email).success;
        }
        return true;
      },
      {
        message: "Valid email is required when creating a user account",
        path: ["email"],
      }
    )
    .refine(
      (data) => {
        if (data.createUserAccount && data.username) {
          return data.username.length >= 3;
        }
        return true;
      },
      {
        message: "Username must be at least 3 characters",
        path: ["username"],
      }
    )
    .refine(
      (data) => {
        if (data.createUserAccount && data.password) {
          return data.password.length >= 6;
        }
        return true;
      },
      {
        message: "Password must be at least 6 characters",
        path: ["password"],
      }
    );

  type EmployeeFormData = z.infer<typeof employeeFormSchema>;

  const form = useForm<EmployeeFormData>({
    resolver: zodResolver(employeeFormSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      phone: "",
      address: "",
      emergencyContact: "",
      employmentType: "full-time",
      position: "",
      department: "",
      hourlyRate: "25",
      weeklyHours: "40",
      startDate: new Date().toISOString().split("T")[0], // Today's date as default
      isActive: true,
      locationId: "",
      createUserAccount: true,
      email: "",
      username: "",
      password: "",
    },
  });


  // Use API data with fallbacks
  const recentActivity: RecentActivity[] = Array.isArray(activityData) ? activityData : [];
  const locationMetrics: LocationMetrics[] = Array.isArray(locationMetricsData) ? locationMetricsData : [];
  const alerts: Alert[] = Array.isArray(alertsData) ? alertsData : [];

  // Quick actions
  const quickCreateShift = useMutation({
    mutationFn: async () => {
      // Quick shift creation logic would go here
      const today = new Date().toISOString().split('T')[0];
      return apiRequest('/api/shifts', 'POST', {
        workplaceId: user?.workplaceId || 1,
        employeeId: 1, // Default to first employee - this should be selected by user in real scenario
        locationId: 1, // Default to first location - this should be selected by user in real scenario
        startTime: `${today}T09:00:00`, // Full ISO string format
        endTime: `${today}T17:00:00`, // Full ISO string format
        shiftType: 'morning', // Required field
        status: 'scheduled',
        breakMinutes: 30,
        notes: 'Quick shift created from dashboard'
      });
    },
    onSuccess: () => {
      toast({
        title: "Success",
        description: "Quick shift created successfully",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/shifts'] });
    }
  });

  const updateLeaveRequestMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const response = await apiRequest(`/api/leave-requests/${id}`, "PUT", { status });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leave-requests"] });
      // Invalidate dashboard stats to reflect potential changes
      queryClient.invalidateQueries({
        queryKey: [
          `/api/dashboard/stats?period=${selectedPeriod}&location=${selectedLocation}`,
        ],
      });

      toast({
        title: "Leave request updated",
        description: "The leave request status has been updated.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update leave request. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleApproval = (id: number, status: "approved" | "rejected") => {
    updateLeaveRequestMutation.mutate({ id, status });
  };
  // Create employee mutation
  const createEmployeeMutation = useMutation({
    mutationFn: async (data: EmployeeFormData) => {
      const employeeData = {
        ...data,
        // workplaceId will be automatically set by the server based on authenticated user
        hourlyRate: data.hourlyRate ? parseFloat(data.hourlyRate) : undefined,
        weeklyHours: data.weeklyHours ? parseInt(data.weeklyHours) : undefined,
        locationId: data.locationId ? parseInt(data.locationId) : undefined,
      };
      return await apiRequest("/api/employees", "POST", employeeData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      setIsDialogOpen(false);
      form.reset();
      toast({
        title: "Success",
        description: "Employee created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create employee",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: EmployeeFormData) => {
    createEmployeeMutation.mutate(data);
  };

  const closeDialog = () => {
    setIsDialogOpen(false);
    form.reset();
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await queryClient.refetchQueries({
      queryKey: [
        `/api/dashboard/stats?period=${selectedPeriod}&location=${selectedLocation}`,
      ],
    });
    setTimeout(() => setRefreshing(false), 1000);
  };

  const formatTime = (
    date: Date | string,
    timeZone: string = moment.tz.guess()
  ) => {
    const now = moment().tz(timeZone);
    const target = moment(date).tz(timeZone);

    const diffSeconds = target.diff(now, "seconds");

    if (Math.abs(diffSeconds) < 60) {
      return moment.duration(diffSeconds, "seconds").humanize(true);
    }

    return target.from(now); // auto handles minutes, hours, days, etc.
  };

  useEffect(() => {
    if (user?.role !== "super_admin")
      refetchPlan()
  }, [])

  // If user is an employee, show employee-specific dashboard
  if (user?.role === 'employee') {
    return (
      <div className="flex h-screen bg-background">
        {/* <Sidebar /> */}
        <div className="flex-1 overflow-auto p-6">
          <EmployeeDashboard />
        </div>
        <MobileNav />
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background">
      {/* <Sidebar /> */}
      <div className="flex-1 flex flex-col">
        {/* Enhanced Header */}
        <header className="bg-card shadow-sm border-b border-border px-6 pt-4 pb-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div>
                <h1 className="text-2xl font-bold">Workforce Dashboard</h1>
                <p className="text-sm text-muted-foreground">
                  Real-time insights and workforce management
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-3">
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="week">This Week</SelectItem>
                  <SelectItem value="month">This Month</SelectItem>
                  <SelectItem value="quarter">This Quarter</SelectItem>
                </SelectContent>
              </Select>

              <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Locations</SelectItem>
                  {Array.isArray(locations) ? locations.map((location: any) => (
                    <SelectItem key={location.id} value={location.id.toString()}>
                      {location.name}
                    </SelectItem>
                  )) : null}
                </SelectContent>
              </Select>

              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={refreshing}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${refreshing ? 'animate-spin' : ''}`} />
                Refresh
              </Button>

              {/* <Button size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Quick Actions
              </Button> */}
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-auto p-6">
          <div className="space-y-6">

            {settings.dashboardWidgetStats && stats ? (

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">

                {/* TOTAL STAFF */}
                <Card className="group relative overflow-hidden border-muted/60 transition-all hover:shadow-md">
                  <CardHeader className="flex flex-row items-center justify-between py-3">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-foreground/70" />
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        Total Staff
                      </CardTitle>
                    </div>

                    <div className="p-1">

                      <InfoPopover
                        title="How this is calculated"
                        description="Counts all active employees in this workplace."
                      />
                    </div>
                  </CardHeader>

                  <CardContent className="pt-1 pb-3">
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-bold tracking-tight">
                        {stats?.totalStaff ?? 0}
                      </span>
                      <span className="text-sm text-muted-foreground">employees</span>
                    </div>

                    <p className="mt-1 text-xs text-muted-foreground">
                      Active employees
                    </p>
                  </CardContent>
                </Card>

                {/* SCHEDULED HOURS */}
                <Card className="group relative overflow-hidden border-muted/60 transition-all hover:shadow-md">
                  <CardHeader className="flex flex-row items-center justify-between py-3">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-foreground/70" />
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        Scheduled Hours
                      </CardTitle>
                    </div>

                    <div className="p-1">

                      <InfoPopover
                        title="How this is calculated"
                        description="Total hours from all scheduled shifts in the selected period."
                      />
                    </div>
                  </CardHeader>

                  <CardContent className="pt-1 pb-3">
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-bold tracking-tight">
                        {stats?.scheduledHours ?? 0}
                      </span>
                      <span className="text-sm text-muted-foreground">hrs</span>
                    </div>

                    <p className="mt-1 text-xs text-muted-foreground">
                      Planned working time
                    </p>
                  </CardContent>
                </Card>

                {/* LABOUR COST */}
                <Card className="group relative overflow-hidden border-muted/60 transition-all hover:shadow-md">
                  <CardHeader className="flex flex-row items-center justify-between py-3">
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-foreground/70" />
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        Labour Cost
                      </CardTitle>
                    </div>

                    <div className="p-1">

                      <InfoPopover
                        title="How this is calculated"
                        description="Projected payroll cost based on scheduled shifts for this period."
                      />
                    </div>
                  </CardHeader>

                  <CardContent className="pt-1 pb-3">
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-bold tracking-tight">
                        ${(stats?.labourCost ?? 0).toLocaleString()}
                      </span>
                    </div>

                    <p className="mt-1 text-xs text-muted-foreground">
                      Actual payroll cost
                    </p>
                  </CardContent>
                </Card>

                {/* ATTENDANCE RATE */}
                <Card className="group relative overflow-hidden border-muted/60 transition-all hover:shadow-md">
                  <CardHeader className="flex flex-row items-center justify-between py-3">
                    <div className="flex items-center gap-2">
                      <Target className="h-4 w-4 text-foreground/70" />
                      <CardTitle className="text-sm font-medium text-muted-foreground">
                        Attendance Rate
                      </CardTitle>
                    </div>

                    <div className="p-1">

                      <InfoPopover
                        title="How this is calculated"
                        description="Percentage of scheduled time covered by real-time attendance."
                      />
                    </div>
                  </CardHeader>

                  <CardContent className="pt-1 pb-3">
                    <div className="flex items-baseline gap-2">
                      <span className="text-3xl font-bold tracking-tight">
                        {(stats?.attendanceRate ?? 0).toFixed(1)}%
                      </span>
                    </div>

                    <Progress
                      value={stats?.attendanceRate ?? 0}
                      className="mt-2 h-2"
                    />

                    <p className="mt-1 text-xs text-muted-foreground">
                      Worked vs scheduled time
                    </p>
                  </CardContent>
                </Card>

              </div>
            ) : (
              <Card>
                <CardContent className="py-6 text-center text-muted-foreground text-sm">
                  Dashboard statistics widget is hidden in settings.
                </CardContent>
              </Card>
            )}

            {/* ======================
        4 MAIN DASHBOARD CARDS
       ====================== */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

              {/* RECENT ACTIVITY */}
              <Card className="h-full">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2">
                    <Activity className="h-5 w-5" />
                    Recent Activity
                  </CardTitle>
                  <CardDescription>Latest system updates</CardDescription>
                </CardHeader>

                <CardContent className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
                  {recentActivity?.length ? (
                    recentActivity.slice(0, 20).map((a: any) => {
                      const isClockOut = a.type === "time_entry" && a.description.includes("clocked out");

                      return (
                        <div
                          key={a.id}
                          className="flex items-start gap-3 p-3 border rounded-lg hover:bg-muted/40 transition"
                        >
                          {/* ICON */}
                          <div className="mt-0.5">
                            {a.type === "shift_created" && (
                              <Calendar className="h-4 w-4 text-blue-500" />
                            )}

                            {a.type === "time_entry" && !isClockOut && (
                              <ArrowUpRight className="h-4 w-4 text-green-500" />
                            )}

                            {a.type === "time_entry" && isClockOut && (
                              <ArrowDownRight className="h-4 w-4 text-orange-500" />
                            )}

                            {a.type === "leave_requested" && (
                              <Clock className="h-4 w-4 text-yellow-500" />
                            )}

                            {a.type === "leave_approved" && (
                              <CheckCircle className="h-4 w-4 text-emerald-500" />
                            )}
                          </div>

                          {/* CONTENT */}
                          <div className="flex-1">
                            <p className="text-sm font-medium leading-snug">
                              {a.description}
                            </p>
                            <p className="text-xs text-muted-foreground mt-0.5">
                              {a.user} • {formatTime(a.timestamp)}
                            </p>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-6">
                      No recent activity
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* EMPLOYEE STATUS */}
              <Card className="h-full">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    Employee Status
                  </CardTitle>
                  <CardDescription>Live workforce status</CardDescription>
                </CardHeader>

                <CardContent className="space-y-3">
                  {(employeeStatusData || []).map((status: any) => {
                    const meta = STATUS_META[status.key];
                    if (!meta) return null;

                    const Icon = meta.icon;
                    const count = status.count || status.employees?.length || 0;

                    return (
                      <div
                        key={status.key}
                        className="group flex items-center justify-between px-3 py-4 rounded-lg border   transition-all duration-200"
                      >
                        {/* Left Section */}
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <div className={`rounded-md p-1.5 ${meta.color}`}>
                            <Icon className="h-4 w-4" />
                          </div>

                          <div className="flex-1 min-w-0">
                            <span className="text-sm font-medium text-gray-900 dark:text-gray-100">
                              {meta.label}
                            </span>

                          </div>


                        </div>

                        {/* Right Section */}
                        {status.employees?.length > 0 && (
                          <div className="ml-3 flex-shrink-0">
                            <EmployeeAvatars employees={status.employees} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </CardContent>
              </Card>






              {/* UPCOMING SHIFTS */}
              <Card className="h-full">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2">
                    <Calendar className="h-5 w-5" />
                    Upcoming Shifts
                  </CardTitle>
                  <CardDescription>Next 24 hours</CardDescription>
                </CardHeader>

                <CardContent className="pt-0">
                  <div className="max-h-[280px] overflow-y-auto space-y-2 pr-1">
                    {getUpcomingShifts(shifts, timeZone, "24h").length ? (
                      getUpcomingShifts(shifts, timeZone, "24h").map((shift: any) => (
                        <div
                          key={shift.id}
                          className="p-4 border rounded-lg flex justify-between"
                        >
                          <div>
                            <p className="font-medium">
                              {shift.employee
                                ? `${shift.employee.firstName} ${shift.employee.lastName}`
                                : "Unassigned"}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {moment
                                .tz(shift.startTime, timeZone)
                                .format("ddd, MMM D • HH:mm")} –{" "}
                              {moment.tz(shift.endTime, timeZone).format("HH:mm")}
                            </p>
                          </div>
                          <Badge variant="outline">
                            {shift.location?.name || "Main Store"}
                          </Badge>
                        </div>
                      ))
                    ) : (
                      <p className="text-sm text-muted-foreground text-center py-6">
                        No upcoming shifts
                      </p>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* PENDING ACTIONS */}
              <Card className="h-full">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center gap-2">
                    <AlertTriangle className="h-5 w-5 text-yellow-500" />
                    Pending Actions
                  </CardTitle>
                  <CardDescription>Requires attention</CardDescription>
                </CardHeader>

                <CardContent className="pt-0">
                  <div className="max-h-[300px] overflow-y-auto space-y-2 pr-1 custom-scrollbar">
                    {pendingLeaves.length > 0 ? (
                      pendingLeaves.map((request: any) => (
                        <div
                          key={request.id}
                          className="group flex items-center justify-between p-3 rounded-lg border bg-card/50 hover:bg-accent/50 transition-all duration-200"
                        >
                          <div className="flex items-center gap-3 overflow-hidden">
                            <UserAvatar
                              user={{
                                firstName: request.employee?.firstName,
                                lastName: request.employee?.lastName,
                                profilePicture: request.employee?.profilePhoto
                              }}
                              size="sm"
                              className="ring-2 ring-background shrink-0"
                            />
                            <div className="flex flex-col min-w-0">
                              <p className="text-sm font-medium truncate leading-none mb-1">
                                {request.employee?.firstName} {request.employee?.lastName}
                              </p>
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <Badge variant="outline" className="h-5 px-1.5 font-normal capitalize bg-background">
                                  {request.leaveType}
                                </Badge>
                                <span className="truncate">
                                  {moment.tz(request.startDate, timeZone).format("MMM D")} - {moment.tz(request.endDate, timeZone).format("MMM D")}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0 ml-2 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-8 w-8 text-green-600 hover:text-green-700 hover:bg-green-100 dark:hover:bg-green-900/30 rounded-full"
                                    onClick={() => handleApproval(request.id, "approved")}
                                    disabled={updateLeaveRequestMutation.isPending}
                                  >
                                    <Check className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Approve</TooltipContent>
                              </Tooltip>
                            </TooltipProvider>

                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    size="icon"
                                    variant="ghost"
                                    className="h-8 w-8 text-red-600 hover:text-red-700 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-full"
                                    onClick={() => handleApproval(request.id, "rejected")}
                                    disabled={updateLeaveRequestMutation.isPending}
                                  >
                                    <X className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>Reject</TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="flex flex-col items-center justify-center h-40 text-muted-foreground/50">
                        <CheckCircle className="h-10 w-10 mb-2 opacity-20" />
                        <p className="text-sm font-medium">All caught up!</p>
                        <p className="text-xs">No pending requests</p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

            </div>
          </div>
        </main>



      </div>
      <MobileNav />

      {/* Employee Form Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Add New Employee
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form
              onSubmit={form.handleSubmit(onSubmit)}
              className="space-y-6"
            >
              {/* Personal Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">
                  Personal Information
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="firstName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>First Name *</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="John" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="lastName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Last Name *</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Doe" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="phone"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone Number</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="0400 000 000" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="emergencyContact"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Emergency Contact</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="Contact name and phone"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <FormField
                  control={form.control}
                  name="address"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Address</FormLabel>
                      <FormControl>
                        <Input
                          {...field}
                          placeholder="123 Main St, City, State"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              {/* Employment Information */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">
                  Employment Information
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="position"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Position *</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="Sales Assistant" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="department"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Department</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select department" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {departments?.map((dept) => (
                              <SelectItem key={dept.id} value={dept.name}>
                                {dept.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="employmentType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Employment Type *</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="full-time">
                              Full-time
                            </SelectItem>
                            <SelectItem value="part-time">
                              Part-time
                            </SelectItem>
                            <SelectItem value="casual">Casual</SelectItem>
                            <SelectItem value="contract">Contract</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="locationId"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Location</FormLabel>
                        <Select
                          onValueChange={field.onChange}
                          value={field.value}
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select location" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {Array.isArray(locations) &&
                              locations.map((location) => (
                                <SelectItem
                                  key={location.id}
                                  value={location.id.toString()}
                                >
                                  {location.name}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="hourlyRate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Hourly Rate (AUD)</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="25.00"
                            type="number"
                            step="0.01"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="weeklyHours"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Weekly Hours</FormLabel>
                        <FormControl>
                          <Input {...field} placeholder="40" type="number" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="startDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Start Date *</FormLabel>
                        <FormControl>
                          <Input {...field} type="date" />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <div /> {/* Empty div to maintain grid layout */}
                </div>
              </div>

              {/* User Account Settings - Only show for new employees */}
              {/* {!editingEmployee && ( */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">System Access</h3>
                <FormField
                  control={form.control}
                  name="createUserAccount"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">
                          Create User Account
                        </FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Allow this employee to log in to the web
                          application with their own account.
                        </div>
                      </div>
                      <FormControl>
                        <input
                          type="checkbox"
                          checked={field.value}
                          onChange={field.onChange}
                          className="w-4 h-4 text-blue-600 bg-gray-100 border-gray-300 rounded focus:ring-blue-500"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />

                {/* User Account Fields - Only show when createUserAccount is checked */}
                {form.watch("createUserAccount") && (
                  <div className="space-y-4 mt-4">
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="email"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Email *</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                placeholder="john.doe@example.com"
                                type="email"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="username"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Username *</FormLabel>
                            <FormControl>
                              <Input {...field} placeholder="johndoe" />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-4">
                      <FormField
                        control={form.control}
                        name="password"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Password *</FormLabel>
                            <FormControl>
                              <Input
                                {...field}
                                placeholder="Enter password"
                                type="password"
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </div>
                )}
              </div>


              {/* Form Actions */}
              <div className="flex justify-end space-x-3 pt-4 border-t">
                <Button type="button" variant="outline" onClick={closeDialog}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={
                    createEmployeeMutation.isPending
                  }
                >
                  {createEmployeeMutation.isPending ? (
                    <div className="flex items-center">
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                      Creating...
                    </div>
                  ) : (
                    "Create Employee"
                  )}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}


function InfoPopover({ title, description }: { title?: string; description: string }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button className="text-muted-foreground hover:text-foreground">
          <Info className="h-4 w-4" />
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 text-sm">
        <p className="font-medium mb-1">{title}</p>
        <p className="text-muted-foreground leading-relaxed">
          {description}
        </p>
      </PopoverContent>
    </Popover>
  );
}


// Compact EmployeeAvatars Component
function EmployeeAvatars({
  employees,
  max = 3,
}: {
  employees: {
    id: number;
    firstName: string;
    lastName: string;
    profileUrl?: string | null;
    workedHours?: number;
  }[];
  max?: number;
}) {
  const [isOpen, setIsOpen] = useState(false);

  if (!employees?.length) return null;

  const visible = employees.slice(0, max);
  const hidden = employees.slice(max);

  const initials = (e: any) =>
    `${e.firstName?.[0] ?? ""}${e.lastName?.[0] ?? ""}`.toUpperCase();

  const avatarColors = [
    "bg-gradient-to-br from-indigo-500 to-indigo-600",
    "bg-gradient-to-br from-purple-500 to-purple-600",
    "bg-gradient-to-br from-blue-500 to-blue-600",
    "bg-gradient-to-br from-emerald-500 to-emerald-600",
    "bg-gradient-to-br from-rose-500 to-rose-600",
    "bg-gradient-to-br from-amber-500 to-amber-600",
    "bg-gradient-to-br from-cyan-500 to-cyan-600",
  ];

  const renderAvatar = (emp: any, index: number, size = "h-6 w-6") => {
    if (emp.profileUrl) {
      return (
        <img
          src={emp.profileUrl}
          alt={`${emp.firstName} ${emp.lastName}`}
          className={`${size} rounded-full object-cover ring-2 ring-white dark:ring-gray-800`}
        />
      );
    }

    return (
      <div
        className={`
          ${size} rounded-full flex items-center justify-center
          text-white text-[10px] font-semibold
          ring-2 ring-white dark:ring-gray-800
          ${avatarColors[index % avatarColors.length]}
        `}
      >
        {initials(emp)}
      </div>
    );
  };

  return (
    <div className="relative">
      {/* Trigger */}
      <button
        onClick={() => setIsOpen((v) => !v)}
        className="flex items-center hover:opacity-80 transition-opacity focus:outline-none"
      >
        <div className="flex -space-x-2">
          {visible.map((emp, index) => (
            <div key={emp.id}>{renderAvatar(emp, index)}</div>
          ))}
        </div>

        {hidden.length > 0 && (
          <div className="ml-1 px-1.5 h-6 rounded-full bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-200 text-[10px] font-semibold flex items-center justify-center ring-2 ring-white dark:ring-gray-800">
            +{hidden.length}
          </div>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setIsOpen(false)}
          />
          <div className="absolute right-0 top-full mt-1 z-50 w-64 animate-in fade-in slide-in-from-top-1 duration-150">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
              <div className="px-3 py-2 bg-gray-50 dark:bg-gray-900 border-b border-gray-200 dark:border-gray-700">
                <div className="flex items-center gap-2">
                  <Users className="h-3.5 w-3.5 text-gray-500" />
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                    {employees.length} Members
                  </span>
                </div>
              </div>

              <div className="max-h-60 overflow-y-auto">
                {employees.map((emp, index) => (
                  <div
                    key={emp.id}
                    className="px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors flex items-center gap-2"
                  >
                    {renderAvatar(emp, index, "h-7 w-7")}
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-medium text-gray-900 dark:text-gray-100 truncate">
                        {emp.firstName} {emp.lastName}
                      </p>
                    </div>
                    {emp.workedHours !== undefined && (
                      <div className="flex items-center gap-0.5 text-xs font-medium text-gray-600 dark:text-gray-400">
                        {emp.workedHours > 0 && <span className="text-green-600 dark:text-green-400">+</span>}
                        <span>{emp.workedHours.toFixed(1)} hr</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}



