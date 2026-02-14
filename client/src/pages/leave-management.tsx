import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Plus, Calendar as CalendarIcon, Check, X, Clock, User, FileText } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { cn } from "@/lib/utils";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { UserAvatar } from "@/components/ui/user-avatar";
import Sidebar from "@/components/layout/sidebar";
import moment from "moment-timezone";
import { getWorkplaceTimezone } from "@/lib/date-utils";
import { DataTable } from "@/components/ui/data-table";
import { Setting } from "@shared/schema";

// Form validation schema
const leaveRequestSchema = z.object({
  startDate: z.date({ required_error: "Start date is required" }),
  endDate: z.date({ required_error: "End date is required" }),
  leaveType: z.string().min(1, "Leave type is required"),
  reason: z.string().optional(),
}).refine((data) => data.endDate >= data.startDate, {
  message: "End date must be after start date",
  path: ["endDate"],
});

interface LeaveRequest {
  id: number;
  employeeId: number;
  employee?: {
    firstName: string;
    lastName: string;
  };
  startDate: string;
  endDate: string;
  leaveType: string;
  status: "pending" | "approved" | "rejected";
  reason?: string;
  approvedBy?: number;
  approvedAt?: string;
  createdAt: string;
}
 
const defaultFormValues = {
  startDate: undefined,
  endDate: undefined,
  leaveType: "",
  reason: "",
};


export default function LeaveManagement() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedTab, setSelectedTab] = useState("requests");
  const [balanceError, setBalanceError] = useState<string | null>(null);
  const [noticeError, setNoticeError] = useState<string | null>(null);
  const [minLeaveNotice,setMinDaysNotice] = useState(0)
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const isEmployee = user?.role === 'employee';
  const isManager = user?.role === 'manager' || user?.role === 'workspace_admin' || user?.role === 'super_admin';
  const isSalaryEmployee = user?.employee?.payRateType === "salary"
  const { data: leaveRequests, isLoading } = useQuery<LeaveRequest[]>({
    queryKey: ["/api/leave-requests"],
  });
 
const { data: leaveCount } = useQuery<any[]>({
  queryKey: [`/api/leave-count?workplaceId=${user?.workplaceId}&employeeId=${user?.employeeId}`],
   enabled: !!user, // ⬅️ only run when user is loaded
});

  const { data: employees } = useQuery({
    queryKey: ["/api/employees"],
    enabled: isManager, // Only fetch employees if user is a manager
  });

  // Get current employee profile for the logged-in user
  const { data: currentEmployee } = useQuery({
    queryKey: ["/api/employees/profile"],
  });
   
  
     const { data: settings = [], } = useQuery<Setting[]>({
        queryKey: ["/api/settings"],
      });

       const minLeaveNoticeDays = settings?.find((s)=> s.settingKey === "min_leave_notice_days")?.settingValue 

  useEffect(()=> {
    if(minLeaveNoticeDays || minLeaveNoticeDays === 0){
    setMinDaysNotice(minLeaveNoticeDays)
    }
  },[minLeaveNoticeDays])
  const timeZone = user?.workPlaceTz || "Australia/Melbourne";
  const form = useForm<z.infer<typeof leaveRequestSchema>>({
    resolver: zodResolver(leaveRequestSchema),
    defaultValues: defaultFormValues,
  });
   
      const leaveColumn = [
      { key: 'requestedBy', header: 'Requested By' },
      { key: 'startDate', header: 'start date',format: 'date' as const },
      { key: 'endDate', header: 'end date',format: 'date' as const },
      { key: 'status', header: 'status'},
      { key: 'reason', header: 'reason' ,  maxLength: 10},
...(isManager
  ? [{ key: "action", header: "Actions", utils: ["Approve", "Reject"] }]
    : [])
  ];
const watchLeaveType = form.watch("leaveType");
const watchStartDate = form.watch("startDate");
const watchEndDate = form.watch("endDate");
  const createLeaveRequestMutation = useMutation({
    mutationFn: async (data: any) => {
      const response = await apiRequest("/api/leave-requests", "POST", data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leave-requests"] });
      setIsDialogOpen(false);
      form.reset();
      toast({
        title: "Leave request submitted",
        description: "Your leave request has been submitted for approval.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to submit leave request. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateLeaveRequestMutation = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const response = await apiRequest(`/api/leave-requests/${id}`, "PUT", { status });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leave-requests"] });

      // Invalidate leave balance so dropdown updates
      queryClient.invalidateQueries({
        queryKey: [
          `/api/leave-count?workplaceId=${user?.workplaceId}&employeeId=${user?.employeeId}`,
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

  const onSubmit = (data: any) => {
    if (!user) {
      toast({
        title: "Error",
        description: "User not authenticated",
        variant: "destructive",
      });
      return;
    }

    if (!currentEmployee) {
      toast({
        title: "Error",
        description: "Employee profile not found",
        variant: "destructive",
      });
      return;
    }
   
    if(balanceError){
      toast({
        title: "OOPS!",
        description: `${balanceError}`,
        variant: "destructive",
      });


     return
    }

    if (noticeError) {
  toast({
    title: "OOPS!",
    description: noticeError,
    variant: "destructive",
  });
  return;
}
    const formattedData = {
      employeeId: currentEmployee?.id, // Use current employee's ID
      startDate: moment.tz(data.startDate, timeZone).startOf("day").toISOString(),
      endDate: moment.tz(data.endDate, timeZone).endOf("day").toISOString(),
      leaveType: data.leaveType,
      reason: data.reason,
      status: "pending",
    };
    
    createLeaveRequestMutation.mutate(formattedData);
  };

  const handleApproval = (id: number, status: "approved" | "rejected") => {
    updateLeaveRequestMutation.mutate({ id, status });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "approved":
        return <Badge className="bg-green-100 text-green-800">Approved</Badge>;
      case "rejected":
        return <Badge className="bg-red-100 text-red-800">Rejected</Badge>;
      default:
        return <Badge className="bg-yellow-100 text-yellow-800">Pending</Badge>;
    }
  };

  const getLeaveTypeColor = (type: string) => {
    switch (type) {
      case "annual":
        return "bg-blue-100 text-blue-800";
      case "sick":
        return "bg-red-100 text-red-800";
      case "personal":
        return "bg-purple-100 text-purple-800";
      case "emergency":
      case "unpaid":
        return "bg-orange-100 text-orange-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  // Filter requests based on user role
  const userLeaveRequests = isEmployee 
    ? leaveRequests?.filter(req => req.employeeId === currentEmployee?.id).map((req)=> ({
      ...req,
      requestedBy:`${req.employee.firstName} ${req.employee.lastName}`,
      profilePhoto:req.employee.profilePhoto || ""
    })) || []
    : leaveRequests?.map((req)=> ({
      ...req,
      requestedBy:`${req.employee.firstName} ${req.employee.lastName}`,
      profilePhoto:req.employee.profilePhoto || ""
    })) || [];
   

  const filteredRequests = {
    pending: userLeaveRequests.filter(req => req.status === "pending"),
    approved: userLeaveRequests.filter(req => req.status === "approved"),
    rejected: userLeaveRequests.filter(req => req.status === "rejected"),
    all: userLeaveRequests,
  };
  
  useEffect(() => {
    if (!isDialogOpen) {
      form.reset(defaultFormValues);
    }
  }, [isDialogOpen, form]);

useEffect(() => {
  if (
    !watchLeaveType ||
    !watchStartDate ||
    !watchEndDate ||
    !isSalaryEmployee
  ) {
    setBalanceError(null);
    return;
  }

  const start = moment.tz(watchStartDate, timeZone).startOf("day");
  const end = moment.tz(watchEndDate, timeZone).endOf("day");

  if (!start.isValid() || !end.isValid()) {
    setBalanceError(null);
    return;
  }

  // Inclusive duration (e.g. Sep 10–Sep 12 = 3 days)
  const duration = end.diff(start, "days") + 1;

  const employee = leaveCount?.[0];
  const annualRemaining =
    (employee?.totalAnnualAllowance || 0) -
    (employee?.numberOfAnnualLeave || 0);
  const sickRemaining =
    (employee?.totalSickAllowance || 0) - (employee?.sickLeave || 0);

  if (watchLeaveType === "annual" && duration > annualRemaining) {
    setBalanceError(
      `Not enough annual leave. You have ${annualRemaining} days left.`
    );
  } else if (watchLeaveType === "sick" && duration > sickRemaining) {
    setBalanceError(
      `Not enough sick leave. You have ${sickRemaining} days left.`
    );
  } else {
    setBalanceError(null);
  }
}, [watchLeaveType, watchStartDate, watchEndDate, leaveCount, isSalaryEmployee]);
 
useEffect(() => {
  if (!watchStartDate || !minLeaveNotice || isManager) {
    setNoticeError(null);
    return;
  }

  const today = moment.tz(timeZone).startOf("day");
  const start = moment.tz(watchStartDate, timeZone).startOf("day");

  const daysDiff = start.diff(today, "days");

  if (daysDiff < minLeaveNotice) {
     setNoticeError(
      `Leave must be applied ${minLeaveNotice}+ day${
        minLeaveNotice > 1 ? "s" : ""
      } in advance. Contact your manager.`
    );
  } else {
    setNoticeError(null);
  }
}, [watchStartDate, minLeaveNotice, timeZone]);

 
  return (
    <div className="flex h-screen bg-background">
      {/* <Sidebar /> */}
         <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-card shadow-sm border-b border-border px-6 pt-4 pb-2">
           
             <div className="flex items-center justify-between">
               <div>
                 <h1 className="text-2xl font-bold">Leave Management</h1>
              <p className="text-sm text-muted-foreground">
                {isEmployee 
                  ? "Submit and track your leave requests"
                  : "Manage employee leave requests and approvals"
                }
              </p>
               </div>
               

            
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="h-4 w-4 mr-2" />
                  Request Leave
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md">
                <DialogHeader>
                  <DialogTitle>Request Leave</DialogTitle>
                </DialogHeader>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <FormField
                        control={form.control}
                        name="startDate"
                        render={({ field }) => (
                          <FormItem className="flex flex-col">
                            <FormLabel>Start Date</FormLabel>
                            <Popover>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant="outline"
                                    className={cn(
                                      "pl-3 text-left font-normal",
                                      !field.value && "text-muted-foreground"
                                    )}
                                  >
                                    {field.value ? (
                                      moment
                                        .tz(field.value, timeZone)
                                        .format("LL")
                                    ) : (
                                      <span>Pick a date</span>
                                    )}
                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                  mode="single"
                                  selected={field.value ?? undefined}
                                  onSelect={(date: Date | undefined) => {
                                    if (!date) return;
                                    field.onChange(date);
                                  }}
                                  disabled={(date) =>
                                    date < new Date(new Date().setHours(0, 0, 0, 0))
                                  }
                                  initialFocus
                                />
                              </PopoverContent>
                            </Popover>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="endDate"
                        render={({ field }) => (
                          <FormItem className="flex flex-col">
                            <FormLabel>End Date</FormLabel>
                            <Popover>
                              <PopoverTrigger asChild>
                                <FormControl>
                                  <Button
                                    variant="outline"
                                    className={cn(
                                      "pl-3 text-left font-normal",
                                      !field.value && "text-muted-foreground"
                                    )}
                                  >
                                    {field.value ? (
                                      moment
                                        .tz(field.value, timeZone)
                                        .format("LL")
                                    ) : (
                                      <span>Pick a date</span>
                                    )}
                                    <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                                  </Button>
                                </FormControl>
                              </PopoverTrigger>
                              <PopoverContent className="w-auto p-0" align="start">
                                <Calendar
                                  mode="single"
                              
                                  selected={field.value ?? undefined}
                                  onSelect={(date: Date | undefined) => {
                                    if (!date) return;

                                    field.onChange(date);
                                  }}
                                  disabled={(date) =>
                                    date < new Date(new Date().setHours(0, 0, 0, 0))
                                  }
                                  initialFocus
                                />
                              </PopoverContent>
                            </Popover>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <FormField
                      control={form.control}
                      name="leaveType"
                      render={({ field }) => {
                        const employee = leaveCount?.[0];
                        const annualRemaining =
                          (employee?.totalAnnualAllowance || 0) -
                          (employee?.numberOfAnnualLeave || 0);
                        const sickRemaining =
                          (employee?.totalSickAllowance || 0) -
                          (employee?.sickLeave || 0);

                        return (
                          <FormItem>
                            <FormLabel>Leave Type</FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              value={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem
                                  value="annual"
                                  disabled={annualRemaining <= 0 && isSalaryEmployee}
                                  className="flex justify-between"
                                >
                                  <span>Annual Leave</span>
                                  {isSalaryEmployee && <span className="ml-3 text-sm text-muted-foreground">
                                    {annualRemaining > 0
                                      ? `${annualRemaining} days`
                                      : "Not Available"}
                                  </span>}
                                </SelectItem>

                                <SelectItem
                                  value="sick"
                                  disabled={sickRemaining <= 0 &&  isSalaryEmployee}
                                  className="flex justify-between"
                                >
                                  <span>Sick Leave</span>
                                 {isSalaryEmployee && <span className="ml-3 text-sm text-muted-foreground">
                                    {sickRemaining > 0
                                      ? `${sickRemaining} days`
                                      : "Not Available"}
                                  </span>} 
                                </SelectItem>

                                <SelectItem
                                  value="unpaid"
                                  className="flex justify-between"
                                >
                                  <span>Unpaid Leave</span>
                                  {isSalaryEmployee && <span className="ml-3 text-sm text-muted-foreground">
                                    infinite balance
                                  </span>}
                                </SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        );
                      }}
                    />

                    <FormField
                      control={form.control}
                      name="reason"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Reason (Optional)</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Provide additional details about your leave request..."
                              className="resize-none"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex justify-end space-x-2 pt-4">
                      <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button
                        type="submit"
                        disabled={createLeaveRequestMutation.isPending}
                      >
                        {createLeaveRequestMutation.isPending
                          ? "Submitting..."
                          : "Submit Request"}
                      </Button>
                    </div>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
                          
             </div>
            
        </header>
         <main className="flex-1 overflow-auto p-6">

      <DataTable 
               
                                          columns={leaveColumn}
                                          data={
                                          Array.isArray(userLeaveRequests) ? userLeaveRequests : []
                                          }
                                          isTabs={true}
                                          tabs={[
    { value: "all", label: "All" },
    { value: "rejected", label: "Rejected" },
    { value: "pending", label: "Pending" },
    { value: "approved", label: "Approved" }
  ]}
                                          searchable={true}
                                          pageSize={5}
                                          searchPlaceholder="Search..."
                                          timeZone={timeZone}
                                          handleApprove={(id) => handleApproval(id, "approved")}
                                          handleReject={(id) => handleApproval(id, "rejected")}
            isLoading={isLoading}
                                          // handleEdit={handleEdit}
                                          // handleDelete={handleDelete}
                                        />
   </main>
         </div>
      
  
    </div>
  );
}
