import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useEffect, useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";

import {
  Plus,
  Edit,
  Trash2,
  Calendar,
  MapPin,
  Building2,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { usePermissions } from "@/hooks/use-permissions";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Sidebar } from "@/components/layout/sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { convertUTCToLocalTime, getWorkplaceTimezone } from "@/lib/date-utils";
import { parseISO } from "date-fns";
import moment from "moment-timezone";
import { setTimeInTimeZone } from "@/utils";
import { useAuth } from "@/hooks/use-auth";
import { DataTable } from "@/components/ui/data-table";

// Types - matching backend schema
interface PayRateException {
  id: number;
  employeeId: number;
  workplaceId: number;
  description: string;
  code?: string;
  rate: string;
  rateType: "hourly" | "daily" | "fixed";
  dayOfWeek?: string;
  timeStart?: string;
  timeEnd?: string;
  locationId?: number;
  departmentId?: number;
  startDate?: string;
  endDate?: string;
  minAge?: number;
  maxAge?: number;
  splitShifts: boolean;
  priority: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface Employee {
  id: number;
  firstName: string;
  lastName: string;
  employeeId: string;
}

interface Location {
  id: number;
  name: string;
}

interface Department {
  id: number;
  name: string;
}

const payRateExceptionSchema = z.object({
  employeeId: z
    .string()
    .min(1, "Employee is required")
    .transform((val) => parseInt(val)),
  description: z.string().min(1, "Description is required"),
  code: z.string().optional(),
  rate: z.string().min(1, "Rate is required"),
  rateType: z.enum(["hourly", "daily", "fixed"]),
  dayOfWeek: z.string().optional(),
  timeStart: z.string().optional(),
  timeEnd: z.string().optional(),
  locationId: z
    .string()
    .optional()
    .transform((val) => (val && val !== "any" ? parseInt(val) : undefined)),
  departmentId: z
    .string()
    .optional()
    .transform((val) => (val && val !== "any" ? parseInt(val) : undefined)),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  minAge: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val) : undefined)),
  maxAge: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val) : undefined)),
  splitShifts: z.boolean().default(false),
  priority: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val) : 100)),
  isActive: z.boolean().default(true),
});

type PayRateExceptionFormData = z.infer<typeof payRateExceptionSchema>;

export default function PayRateExceptionsPage() {
   const { user } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingException, setEditingException] =
    useState<PayRateException | null>(null);
  const { toast } = useToast();
  const { hasPermission, canAccessNavItem } = usePermissions();

  // Queries
  const { data: exceptions = [], isLoading } = useQuery<PayRateException[]>({
    queryKey: ["/api/pay-rate-exceptions"],
  });

  const { data: employees = [] } = useQuery<Employee[]>({
    queryKey: ["/api/employees"],
  });

const updatedExceptions = exceptions.map(ex => {
  const emp = employees.find(e => e.id === ex.employeeId);
  return {
    ...ex,
    status:"active",
    employeeName: emp ? `${emp.firstName} ${emp.lastName}` : "Unknown",
    profilePhoto:emp ? emp.profilePhoto :  ""
  };
});

  // Form setup
  const form = useForm<PayRateExceptionFormData>({
    resolver: zodResolver(payRateExceptionSchema),
    defaultValues: {
      employeeId: "",
      description: "",
      code: "",
      rate: "",
      rateType: "hourly",
      dayOfWeek: undefined,
      timeStart: "",
      timeEnd: "",
      locationId: "",
      departmentId: "",
      startDate: "",
      endDate: "",
      minAge: "",
      maxAge: "",
      splitShifts: false,
      priority: "100",
      isActive: true,
    },
  });

  // Create exception mutation
  const createExceptionMutation = useMutation({
    mutationFn: async (data: PayRateExceptionFormData) => {
      return await apiRequest("/api/pay-rate-exceptions", "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pay-rate-exceptions"] });
      setIsDialogOpen(false);
      setEditingException(null);
      form.reset();
      toast({
        title: "Success",
        description: "Pay rate exception created successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create pay rate exception",
        variant: "destructive",
      });
    },
  });

  // Update exception mutation
  const updateExceptionMutation = useMutation({
    mutationFn: async (data: PayRateExceptionFormData) => {
      return await apiRequest(
        `/api/pay-rate-exceptions/${editingException?.id}`,
        "PUT",
        data
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pay-rate-exceptions"] });
      setIsDialogOpen(false);
      setEditingException(null);
      form.reset();
      toast({
        title: "Success",
        description: "Pay rate exception updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update pay rate exception",
        variant: "destructive",
      });
    },
  });

  // Delete exception mutation
  const deleteExceptionMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/pay-rate-exceptions/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/pay-rate-exceptions"] });
      toast({
        title: "Success",
        description: "Pay rate exception deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete pay rate exception",
        variant: "destructive",
      });
    },
  });

  function convertUTCToLocalDateForInput(value: string | Date): string {
    if (!value) return "";
    const date = new Date(value); // ISO or UTC string

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`; // Format for <input type="date" />
  }

    const exceptionColumns = [
    { key: 'employeeName', header: 'Employee' },
    { key: 'rate', header: 'Rate' }, 
    { key: 'dayOfWeek', header: 'Day' }, 
    { key: 'startDate', header: 'Start Date', format: 'date' as const }, 
    { key: 'endDate', header: 'End Date', format: 'date' as const }, 
    { key: 'timeStart', header: 'Time Start' },
    { key: 'timeEnd', header: 'Time End' },
    { key: 'status', header: 'Status' },
    { key: 'createdAt', header: 'createdAt', format: 'date' as const }, 
    {key:"action",header: "Actions",utils:["update","delete"]}
  ];

const formatTime = (
  dateString?: string | null,
  timezone = "Australia/Brisbane"
) => {
  if (!dateString) return "";

  return moment.utc(dateString).tz(timezone).format("YYYY-MM-DD");
};
  // Handler functions
  const handleEdit = (exception: PayRateException) => {
    setEditingException(exception);
    form.reset({
      employeeId: exception.employeeId.toString(),
      description: exception.description,
      code: exception.code || "",
      rate: exception.rate,
      rateType: exception.rateType,
      dayOfWeek: exception?.dayOfWeek || undefined,
      timeStart: exception.timeStart || "",
      timeEnd: exception.timeEnd || "",
      locationId: exception.locationId?.toString() || "",
      departmentId: exception.departmentId?.toString() || "",
      startDate: formatTime(exception.startDate, timezone) || "",
      endDate: formatTime(exception.endDate, timezone) || "",
      minAge: exception.minAge?.toString() || "",
      maxAge: exception.maxAge?.toString() || "",
      splitShifts: exception.splitShifts,
      priority: exception.priority.toString(),
      isActive: exception.isActive,
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: number) => {
      deleteExceptionMutation.mutate(id);
  };

  
  const timezone = user?.workPlaceTz || "Australia/Melbourne"; 

  const onSubmit = (data: PayRateExceptionFormData) => {

    const updatedData = {
      ...data,
      startDate: data.startDate
        ? setTimeInTimeZone(
            moment.tz(data.startDate, timezone).startOf("day").toDate(),
            "00:00",
            timezone
          )
        : "",

      endDate: data.endDate
        ? setTimeInTimeZone(
            moment.tz(data.endDate, timezone).startOf("day").toDate(),
            "23:59",
            timezone
          )
        : "",
    };
    if (editingException) {
      updateExceptionMutation.mutate(updatedData);
    } else {
      createExceptionMutation.mutate(updatedData);
    }
  };

  useEffect(() => {
    if (!isDialogOpen) {
      form.reset({
        employeeId: "",
        description: "",
        code: "",
        rate: "",
        rateType: "hourly",
        dayOfWeek: undefined,
        timeStart: "",
        timeEnd: "",
        locationId: "",
        departmentId: "",
        startDate: "",
        endDate: "",
        minAge: "",
        maxAge: "",
        splitShifts: false,
        priority: "100",
        isActive: true,
      });
    }
  }, [isDialogOpen]);



  return (
    <div className="flex h-screen bg-background">
      {/* <Sidebar /> */}
      <div className="flex-1 flex flex-col overflow-hidden">
         <header className="bg-card shadow-sm border-b border-border px-6 pt-4 pb-2">
            {/* Header */}
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-2xl font-bold">Pay Rate Exceptions</h1>
                <p className="text-sm text-muted-foreground">
                  Manage special pay rates for specific conditions and employees
                </p>
              </div>
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button
                    onClick={() => {
                      setEditingException(null);
                      form.reset();
                    }}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Create Exception
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>
                      {editingException ? "Edit" : "Create"} Pay Rate Exception
                    </DialogTitle>
                    <DialogDescription>
                      Set special pay rates for specific employees based on
                      conditions like time, location, or day of week.
                    </DialogDescription>
                  </DialogHeader>
                  <Form {...form}>
                    <form
                      onSubmit={form.handleSubmit(onSubmit)}
                      className="space-y-6"
                    >
                      {/* Employee Selection */}
                      <FormField
                        control={form.control}
                        name="employeeId"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Employee *</FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Select employee" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {employees.map((employee) => (
                                  <SelectItem
                                    key={employee.id}
                                    value={employee.id.toString()}
                                  >
                                    {employee.firstName} {employee.lastName} (
                                    {employee.id})
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Basic Fields */}
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="description"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Description *</FormLabel>
                              <FormControl>
                                <Input
                                  placeholder="e.g., Weekend Premium"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="code"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Code (Optional)</FormLabel>
                              <FormControl>
                                <Input placeholder="WKD_PREM" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Rate Information */}
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="rate"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Rate Amount *</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  step="0.01"
                                  placeholder="35.00"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="rateType"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Rate Type *</FormLabel>
                              <Select
                                onValueChange={field.onChange}
                                defaultValue={field.value}
                                disabled
                              >
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Select rate type" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="hourly">Hourly</SelectItem>
                                  <SelectItem value="daily">Daily</SelectItem>
                                  <SelectItem value="fixed">
                                    Fixed Amount
                                  </SelectItem>
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Date Range */}
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="startDate"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Start Date (Optional)</FormLabel>
                              <FormControl>
                                <Input type="date" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="endDate"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>End Date (Optional)</FormLabel>
                              <FormControl>
                                <Input type="date" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Day of Week */}
                      <FormField
                        control={form.control}
                        name="dayOfWeek"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Day of Week (Optional)</FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              defaultValue={field.value}
                            >
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue placeholder="Any day" />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                <SelectItem value="monday">Monday</SelectItem>
                                <SelectItem value="tuesday">Tuesday</SelectItem>
                                <SelectItem value="wednesday">
                                  Wednesday
                                </SelectItem>
                                <SelectItem value="thursday">
                                  Thursday
                                </SelectItem>
                                <SelectItem value="friday">Friday</SelectItem>
                                <SelectItem value="saturday">
                                  Saturday
                                </SelectItem>
                                <SelectItem value="sunday">Sunday</SelectItem>
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      {/* Time Range */}
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="timeStart"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Start Time (Optional)</FormLabel>
                              <FormControl>
                                <Input type="time" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="timeEnd"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>End Time (Optional)</FormLabel>
                              <FormControl>
                                <Input type="time" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Location and Department */}
                      {/* <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="locationId"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Location (Optional)</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Any location" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="any">Any Location</SelectItem>
                                  {locations.map((location) => (
                                    <SelectItem key={location.id} value={location.id.toString()}>
                                      {location.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="departmentId"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Department (Optional)</FormLabel>
                              <Select onValueChange={field.onChange} defaultValue={field.value}>
                                <FormControl>
                                  <SelectTrigger>
                                    <SelectValue placeholder="Any department" />
                                  </SelectTrigger>
                                </FormControl>
                                <SelectContent>
                                  <SelectItem value="any">Any Department</SelectItem>
                                  {departments.map((department) => (
                                    <SelectItem key={department.id} value={department.id.toString()}>
                                      {department.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div> */}

                      {/* Age Range */}
                      {/* <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="minAge"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Minimum Age (Optional)</FormLabel>
                              <FormControl>
                                <Input type="number" placeholder="18" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="maxAge"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Maximum Age (Optional)</FormLabel>
                              <FormControl>
                                <Input type="number" placeholder="65" {...field} />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div> */}

                      {/* Additional Settings */}
                      <div className="grid grid-cols-2 gap-4">
                        <FormField
                          control={form.control}
                          name="splitShifts"
                          render={({ field }) => (
                            <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                              <div className="space-y-0.5">
                                <FormLabel className="text-base">
                                  Split Shifts
                                </FormLabel>
                                <div className="text-sm text-muted-foreground">
                                  Apply to split shifts only
                                </div>
                              </div>
                              <FormControl>
                                <Switch
                                  checked={field.value}
                                  onCheckedChange={field.onChange}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                        <FormField
                          control={form.control}
                          name="priority"
                          render={({ field }) => (
                            <FormItem>
                              <FormLabel>Priority</FormLabel>
                              <FormControl>
                                <Input
                                  type="number"
                                  placeholder="100"
                                  {...field}
                                />
                              </FormControl>
                              <FormMessage />
                            </FormItem>
                          )}
                        />
                      </div>

                      {/* Status */}
                      <FormField
                        control={form.control}
                        name="isActive"
                        render={({ field }) => (
                          <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-0.5">
                              <FormLabel className="text-base">
                                Active
                              </FormLabel>
                              <div className="text-sm text-muted-foreground">
                                Exception is currently active
                              </div>
                            </div>
                            <FormControl>
                              <Switch
                                checked={field.value}
                                onCheckedChange={field.onChange}
                              />
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <div className="flex justify-end space-x-2">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => {
                            setIsDialogOpen(false);
                            setEditingException(null);
                            form.reset();
                          }}
                        >
                          Cancel
                        </Button>
                        <Button
                          type="submit"
                          disabled={
                            createExceptionMutation.isPending ||
                            updateExceptionMutation.isPending
                          }
                        >
                          {editingException ? "Update" : "Create"} Exception
                        </Button>
                      </div>
                    </form>
                  </Form>
                </DialogContent>
              </Dialog>
            </div>
         </header>
        <main className="flex-1 p-6 overflow-auto">
       
        
              
              <DataTable
                columns={exceptionColumns}
                data={
                Array.isArray(updatedExceptions) ? updatedExceptions : []
                }
                searchable={true}
                pageSize={5}
                searchPlaceholder="Search employees..."
                timeZone={timezone}
                handleEdit={handleEdit}
                handleDelete={handleDelete}
                isLoading={isLoading}
              />
            
          
        </main>
        <MobileNav />
      </div>
    </div>
  );
}
