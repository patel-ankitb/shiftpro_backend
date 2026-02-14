import { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Plus, Search, MoreVertical, Phone, Mail, MapPin, Edit, Trash2, User, Calendar, Clock, DollarSign, Building, Filter, X, UserPlus, KeyRound, Shield, ShieldOff, LockKeyhole, EyeOff, Eye, MailCheck, Calculator } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { UserAvatar } from "@/components/ui/user-avatar";
import type { Employee, Location, Department } from "@/types";
import Sidebar from "@/components/layout/sidebar";
import { DialogDescription } from "@radix-ui/react-dialog";
import { useAuth } from "@/hooks/use-auth";
import { PayRateException, Setting } from "@shared/schema";
import ExceptionFormDialog from "@/components/employees/exception-from";
import moment from "moment-timezone";

const defaultFormValues: EmployeeFormData = {
  firstName: "",
  lastName: "",
  phone: "",
  address: "",
  emergencyContact: "",
  employmentType: "full-time",
  position: "",
  department: "",
  hourlyRate: "0",
  dayRate: "0",
  salary: "0",
  payRateType: "hourly",
  taxRate: "0",
  chargeOutRate: "",
  overtimeRate: "0",
  holidayRate: "0",
  holidayAllowance: "20",
  sickAllowance: "10",
  weeklyHours: "40",
  startDate: new Date().toISOString().split("T")[0], // Today's date as default
  isActive: true,
  locationId: "",
  createUserAccount: true,
  email: "",
  username: "",
  password: "",
};
// Form validation schema
const employeeFormSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phone: z.string().optional(),
  address: z.string().optional(),
  emergencyContact: z.string().optional(),
  employmentType: z.enum(["full-time", "part-time", "casual", "contract"]),
  position: z.string().min(1, "Position is required"),
  department: z.string().optional(),
  hourlyRate: z.string().optional(),
  dayRate: z.string().optional(),
  salary: z.string().optional(),
  payRateType: z.enum(["hourly", "daily", "salary"]).default("hourly"),
  taxRate: z.string().optional(),
  chargeOutRate: z.string().optional(),
  overtimeRate: z.string().optional(),
  holidayRate: z.string().optional(),
  holidayAllowance: z.string().optional(),
  sickAllowance: z.string().optional(),
  weeklyHours: z.string().optional(),
  startDate: z.string().min(1, "Start date is required"),
  isActive: z.boolean().default(true),
  locationId: z.string().min(1, "Location is required"),
  createUserAccount: z.boolean().default(true),
  email: z.string().optional(),
  username: z.string().optional(),
  password: z.string().optional(),
}).refine((data) => {
  if (data.createUserAccount) {
    return data.email && data.username && data.password;
  }
  return true;
}, {
  message: "Email, username, and password are required when creating a user account",
  path: ["createUserAccount"]
}).refine((data) => {
  if (data.createUserAccount && data.email) {
    return z.string().email().safeParse(data.email).success;
  }
  return true;
}, {
  message: "Valid email is required when creating a user account",
  path: ["email"]
}).refine((data) => {
  if (data.createUserAccount && data.username) {
    return data.username.length >= 3;
  }
  return true;
}, {
  message: "Username must be at least 3 characters",
  path: ["username"]
}).refine((data) => {
  if (data.createUserAccount && data.password) {
    return data.password.length >= 6;
  }
  return true;
}, {
  message: "Password must be at least 6 characters",
  path: ["password"]
});


const createUserFormSchema = z.object({
  email: z
    .string()
    .min(1, "Email is required")
    .email("Invalid email format"),
  username: z
    .string()
    .min(3, "Username must be at least 3 characters"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
});

const resetPinFormSchema = z
  .object({
    pin: z.string().regex(/^\d{4}$/, "PIN must be 4 digits"),
    confirmPin: z.string().regex(/^\d{4}$/, "Confirm PIN must be 4 digits"),
  })
  .refine((data) => data.pin === data.confirmPin, {
    message: "PINs do not match",
    path: ["confirmPin"], // Error will appear under confirmPin field
  });
type EmployeeFormData = z.infer<typeof employeeFormSchema>;

export default function Employees() {
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState("");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedEmployee,setSelectedEmployee] = useState<any>(null)
  const [isCreatingUser, setIsCreatingUser] = useState(false);
  const [isResettingPin, setIsResettingPin] = useState(false);
  const [isViewingExceptions, setIsViewingExceptions] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [filterLocation, setFilterLocation] = useState<string>("all");
  const [filterEmploymentType, setFilterEmploymentType] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [exceptionsPage, setExceptionsPage] = useState(1);
  const [exceptionDialogOpen, setExceptionDialogOpen] = useState(false);
  const [editingException, setEditingException] = useState<PayRateException | null>(null);
  const [showPin, setShowPin] = useState<Record<string, boolean>>({});
  const { toast } = useToast();
  const queryClient = useQueryClient();


  const timezone = user?.workPlaceTz || "Australia/Melbourne";

  // Fetch employees, locations, and departments
  const { data: employees, isLoading: employeesLoading } = useQuery<Employee[]>({
    queryKey: ["/api/employees"],
  });

  const { data: locations } = useQuery<Location[]>({
    queryKey: ["/api/locations"],
  });

  const { data: departments } = useQuery<Department[]>({
    queryKey: ["/api/departments"],
  });
  
  // Queries
  const { data: exceptions = [], isLoading } = useQuery<PayRateException[]>({
    queryKey: ["/api/pay-rate-exceptions"],
  });

    const { data: settings = [], } = useQuery<Setting[]>({
                queryKey: ["/api/settings"],
              });
        
  const customTaxSettings = settings?.find((s) => s.settingKey === "custom_tax_settings")?.settingValue || false;  

  const form = useForm<EmployeeFormData>({
    resolver: zodResolver(employeeFormSchema),
    defaultValues: defaultFormValues,
  });
  
  const createUserForm = useForm<any>({
    resolver: zodResolver(createUserFormSchema),
    defaultValues: {
      password: "",
      username: "",
      email: "",
    },
  });
  
  const resetPinForm = useForm<any>({
    resolver: zodResolver(resetPinFormSchema),
    defaultValues: {
      pin: "",
      confirmPin: "",
    },
  });
  const {
    formState: { isSubmitted },
    control,
    setValue,
    trigger,
    reset
  } = resetPinForm;

  useEffect(() => {
  if(!isResettingPin){
      reset()
    }
  }, [isResettingPin]);

  useEffect(() => {
    if (!isViewingExceptions){
      setExceptionsPage(1);
    }
  }, [isViewingExceptions])
  // Reset form when editing employee changes
  useEffect(() => {
    if (editingEmployee) {
      form.reset({
        firstName: editingEmployee.firstName,
        lastName: editingEmployee.lastName,
        phone: editingEmployee.phone || "",
        address: editingEmployee.address || "",
        emergencyContact: editingEmployee.emergencyContact || "",
        employmentType: editingEmployee.employmentType as any,
        position: editingEmployee.position,
        department: editingEmployee.department || "",
        hourlyRate: editingEmployee.hourlyRate?.toString() || "",
        dayRate: (editingEmployee as any).dayRate?.toString() || "",
        salary: (editingEmployee as any).salary?.toString() || "",
        payRateType: (editingEmployee as any).payRateType || "hourly",
        taxRate: (editingEmployee as any).taxRate?.toString() || "",
        chargeOutRate: (editingEmployee as any).chargeOutRate?.toString() || "",
        overtimeRate: (editingEmployee as any).overtimeRate?.toString() || "", 
        holidayRate: (editingEmployee as any).holidayRate?.toString() || "",
        holidayAllowance: (editingEmployee as any).holidayAllowance?.toString() || "",
        sickAllowance: (editingEmployee as any).sickAllowance?.toString() || "",
        weeklyHours: editingEmployee.weeklyHours?.toString() || "",
        startDate: editingEmployee.startDate ? new Date(editingEmployee.startDate).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
        isActive: editingEmployee.isActive,
        locationId: editingEmployee.locationId?.toString() || "",
        createUserAccount: false, // Don't show this option for existing employees
      });
    } else {
      form.reset({
        firstName: "",
        lastName: "",
        phone: "",
        address: "",
        emergencyContact: "",
        employmentType: "full-time",
        position: "",
        department: "",
        hourlyRate: "0",
        dayRate: "0",
        salary: "0",
        payRateType: "hourly",
        taxRate: "0",
        chargeOutRate: "",
        overtimeRate: "0",
        holidayRate: "0",
        holidayAllowance: "20",
        sickAllowance: "10",
        weeklyHours: "40",
        startDate: new Date().toISOString().split('T')[0],
        isActive: true,
        locationId: "",
        createUserAccount: true,
        email: "",
        username: "",
        password: "",
      });
    }
  }, [editingEmployee, form]);

  // Create employee mutation
  const createEmployeeMutation = useMutation({
    mutationFn: async (data: EmployeeFormData) => {
      const employeeData = {
        ...data,
        // workplaceId will be automatically set by the server based on authenticated user
        hourlyRate: data.hourlyRate ? parseFloat(data.hourlyRate) : undefined,
        dayRate: data.dayRate ? parseFloat(data.dayRate) : undefined,
        salary: data.salary ? parseFloat(data.salary) : undefined,
        taxRate: data.taxRate ? parseFloat(data.taxRate) : undefined,
        chargeOutRate: data.chargeOutRate ? parseFloat(data.chargeOutRate) : undefined,
        overtimeRate: data.overtimeRate ? parseFloat(data.overtimeRate) : undefined,
        holidayRate: data.holidayRate ? parseFloat(data.holidayRate) : undefined,
        holidayAllowance: data.holidayAllowance ? parseInt(data.holidayAllowance) : undefined,
        sickAllowance: data.sickAllowance ? parseInt(data.sickAllowance) : undefined,
        weeklyHours: data.weeklyHours ? parseInt(data.weeklyHours) : undefined,
        locationId: data.locationId ? parseInt(data.locationId) : undefined,
      };
      return await apiRequest("/api/employees", "POST", employeeData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      setIsDialogOpen(false);
      setEditingEmployee(null);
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

  // Update employee mutation
  const updateEmployeeMutation = useMutation({
    mutationFn: async (data: EmployeeFormData) => {
      if (!editingEmployee) return;
      const employeeData = {
        ...data,
        hourlyRate: data.hourlyRate ? parseFloat(data.hourlyRate) : undefined,
        dayRate: data.dayRate ? parseFloat(data.dayRate) : undefined,
        salary: data.salary ? parseFloat(data.salary) : undefined,
        taxRate: data.taxRate ? parseFloat(data.taxRate) : undefined,
        chargeOutRate: data.chargeOutRate ? parseFloat(data.chargeOutRate) : undefined,
        overtimeRate: data.overtimeRate ? parseFloat(data.overtimeRate) : undefined,
        holidayRate: data.holidayRate ? parseFloat(data.holidayRate) : undefined,
        holidayAllowance: data.holidayAllowance ? parseInt(data.holidayAllowance) : undefined,
        sickAllowance: data.sickAllowance ? parseInt(data.sickAllowance) : undefined,
        weeklyHours: data.weeklyHours ? parseInt(data.weeklyHours) : undefined,
        locationId: data.locationId ? parseInt(data.locationId) : undefined,
      };
      return await apiRequest(`/api/employees/${editingEmployee.id}`, "PUT", employeeData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      setIsDialogOpen(false);
      setEditingEmployee(null);
      form.reset();
      toast({
        title: "Success",
        description: "Employee updated successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update employee",
        variant: "destructive",
      });
    },
  });

  // Delete employee mutation
  const deleteEmployeeMutation = useMutation({
    mutationFn: async (id: number) => {
      return await apiRequest(`/api/employees/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      toast({
        title: "Success",
        description: "Employee deleted successfully",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete employee",
        variant: "destructive",
      });
    },
  });

  // Create user account mutation
  const createUserAccountMutation = useMutation({
    mutationFn: async (data) => {
      return await apiRequest(`/api/employees/${selectedEmployee}/create-user-account`, "POST",data);
    },
    onSuccess: (data: any) => {
      setIsCreatingUser(false)
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
  toast({
  title: "User Account Created Successfully",
  description: "Please check your email for login details.",
});

    },
    onError: (error: any) => {
        setIsCreatingUser(false)
      toast({
        title: "Error",
        description: error.message || "Failed to create user account",
        variant: "destructive",
      });
    },
  });
  // Create user account mutation
  const updatePinMutation = useMutation({
    mutationFn: async (data) => {
      const updateData = {
        employeeId: selectedEmployee,
        pin: data.pin,
        workplaceId: user?.workplaceId || 1,
      };
      return await apiRequest(`/api/station/setup/pin`, "POST", updateData);
    },
    onSuccess: (data: any) => {
      setIsResettingPin(false);
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      toast({
        title: "New pin added Successfully",
        // description: "Please check your email for login details.",
      });
    },
    onError: (error: any) => {
      setIsResettingPin(false);
      toast({
        title: "Error",
        description: error.message || "Unable to set the pin",
        variant: "destructive",
      });
    },
  });

  // Reset password mutation
  const resetPasswordMutation = useMutation({
    mutationFn: async (employeeId: number) => {
      return await apiRequest(`/api/employees/${employeeId}/reset-password`, "POST");
    },
    onSuccess: (data: any) => {
      const tempPassword = data?.tempPassword || "generated but not displayed";
      toast({
        title: "Password Reset",
        description: `New temporary password: ${tempPassword}. An email has been sent to the employee with login instructions.`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to reset password",
        variant: "destructive",
      });
    },
  });

  const resendcredentials = useMutation({
    mutationFn: async (employeeId: number) => {
      return await apiRequest(`/api/auth/resend-credentials`, "POST", { employeeId });
    },
    onSuccess: () => {
      toast({
        title: "Credentials Resent",
        description: "Login credentials have been resent to the employee's email.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to resend credentials",
        variant: "destructive",
      });
    },
  }) 

  // Toggle web access mutation
  const toggleWebAccessMutation = useMutation({
    mutationFn: async ({ employeeId, isActive }: { employeeId: number; isActive: boolean }) => {
      return await apiRequest(`/api/employees/${employeeId}/toggle-web-access`, "POST", { isActive });
    },
    onSuccess: (data: any, variables: any) => {
      queryClient.invalidateQueries({ queryKey: ["/api/employees"] });
      toast({
        title: "Web Access Updated",
        description: `Web access ${variables.isActive ? 'enabled' : 'disabled'} successfully`,
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update web access",
        variant: "destructive",
      });
    },
  });

  // Create exception mutation
  const createExceptionMutation = useMutation({
    mutationFn: async (data: any) => {
      const updateData = { ...data };
      if (data.dayOfWeek) {
        updateData.dayOfWeek = data.dayOfWeek;
      } else {
        delete updateData.dayOfWeek
      }
      return await apiRequest("/api/pay-rate-exceptions", "POST", updateData);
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
    mutationFn: async (data: any) => {
        const updateData = { ...data };
      if (data.dayOfWeek) {
        updateData.dayOfWeek = data.dayOfWeek;
        }else{
        delete updateData.dayOfWeek
      }
      return await apiRequest(
        `/api/pay-rate-exceptions/${editingException?.id}`,
        "PUT",
        updateData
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

  const onSubmit = (data: EmployeeFormData) => {
    if (editingEmployee) {
      updateEmployeeMutation.mutate(data);
    } else {
      createEmployeeMutation.mutate(data);
    }
  };

  const onCreateUserFormSubmit = (data: any) => { 
  createUserAccountMutation.mutate(data)
  }
  const onResetPinFormSubmit = (data: any) => {
    updatePinMutation.mutate(data);
  };

  const openEditDialog = (employee: Employee) => {
    setEditingEmployee(employee);
    setIsDialogOpen(true);
  };

  const openCreateDialog = () => {
    setEditingEmployee(null);
    setIsDialogOpen(true);
  };
  
  useEffect(() => {
    if (!isDialogOpen) {
      setEditingEmployee(null);
      form.reset(defaultFormValues);
    }
  }, [isDialogOpen, form]);

  const handleEditClick = (exception: PayRateException) => {
    setEditingException(exception);
    setExceptionDialogOpen(true);
  };

const closeDialog = () => {
  setIsDialogOpen(false);
  setEditingEmployee(null);
  form.reset(defaultFormValues);
};

  // Filter employees based on search term and filters
  const filteredEmployees = employees?.filter(employee => {
    const matchesSearch = 
      `${employee.firstName} ${employee.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
      employee.position.toLowerCase().includes(searchTerm.toLowerCase()) ||
      employee.department?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesLocation = filterLocation === "all" || employee.locationId?.toString() === filterLocation;
    const matchesEmploymentType = filterEmploymentType === "all" || employee.employmentType === filterEmploymentType;
    const matchesStatus = filterStatus === "all" || 
      (filterStatus === "active" && employee.isActive) ||
      (filterStatus === "inactive" && !employee.isActive);

    return matchesSearch && matchesLocation && matchesEmploymentType && matchesStatus;
  }) || [];

  const getStatusColor = (isActive: boolean) => {
    return isActive 
      ? "bg-green-100 text-green-800 border-green-200 dark:bg-green-900 dark:text-green-300 dark:border-green-700"
      : "bg-red-100 text-red-800 border-red-200 dark:bg-red-900 dark:text-red-300 dark:border-red-700";
  };

  const getEmploymentTypeColor = (type: string) => {
    switch (type) {
      case "full-time":
        return "bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900 dark:text-blue-300 dark:border-blue-700";
      case "part-time":
        return "bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900 dark:text-purple-300 dark:border-purple-700";
      case "casual":
        return "bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900 dark:text-orange-300 dark:border-orange-700";
      case "contract":
        return "bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-900 dark:text-gray-300 dark:border-gray-700";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-900 dark:text-gray-300 dark:border-gray-700";
    }
  };

  const getLocationName = (locationId: number | null) => {
    if (!locationId) return "Unassigned";
    return locations?.find(loc => loc.id === locationId)?.name || "Unknown";
  };

  const clearFilters = () => {
    setFilterLocation("all");
    setFilterEmploymentType("all");
    setFilterStatus("all");
    setSearchTerm("");
  };

  const hasActiveFilters = filterLocation !== "all" || filterEmploymentType !== "all" || filterStatus !== "all" || searchTerm !== "";
  
  // get the payRateType field value 
  const payRateType = form.watch("payRateType");


  if (employeesLoading) {
    return (
      <div className="flex min-h-screen bg-background">
        {/* <Sidebar /> */}
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-muted-foreground">Loading employees...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background">
      {/* <Sidebar /> */}
      <div className="flex-1 flex flex-col overflow-hidden">

        <header className="bg-card shadow-sm border-b border-border px-6 pt-4 pb-2">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Employee Management</h1>
            <p className="text-sm text-muted-foreground">Manage your workforce and employee information</p>
          </div>
          
          <Button onClick={openCreateDialog} className="bg-primary hover:bg-primary/90">
            <Plus className="h-4 w-4 mr-2" />
            Add Employee
          </Button>
        </div>
            </header>
    <main className="flex-1 overflow-auto p-6 space-y-6">
  {/* Filters and Search */}
  <Card className=" backdrop-blur-lg shadow-lg border-slate-200  dark:border-slate-700">
    <CardHeader className="border-b border-slate-200  from-slate-50 to-blue-50 dark:border-slate-700 ">
      <CardTitle className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
        <Filter className="h-5 w-5 text-blue-600 dark:text-blue-400" />
        Filters & Search
      </CardTitle>
    </CardHeader>
    <CardContent className="pt-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="lg:col-span-2">
          <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 block">Search Employees</label>
          <div className="relative">
            <Search className="h-4 w-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 dark:text-slate-500" />
            <Input
              placeholder="Search by name, position, or department..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 border-slate-300 focus:ring-2 focus:ring-blue-500 dark:border-slate-600  dark:text-slate-100 dark:placeholder:text-slate-400"
            />
          </div>
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 block">Location</label>
          <Select value={filterLocation} onValueChange={setFilterLocation}>
            <SelectTrigger className="border-slate-300 focus:ring-2 focus:ring-blue-500 dark:border-slate-600  dark:text-slate-100">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="dark:border-slate-600">
              <SelectItem value="all" className="dark:focus:bg-slate-700">All Locations</SelectItem>
              {locations?.map(location => (
                <SelectItem key={location.id} value={location.id.toString()} className="dark:focus:bg-slate-700">
                  {location.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 block">Employment Type</label>
          <Select value={filterEmploymentType} onValueChange={setFilterEmploymentType}>
            <SelectTrigger className="border-slate-300 focus:ring-2 focus:ring-blue-500 dark:border-slate-600  dark:text-slate-100">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className=" dark:border-slate-600">
              <SelectItem value="all" className="dark:focus:bg-slate-700">All Types</SelectItem>
              <SelectItem value="full-time" className="dark:focus:bg-slate-700">Full-time</SelectItem>
              <SelectItem value="part-time" className="dark:focus:bg-slate-700">Part-time</SelectItem>
              <SelectItem value="casual" className="dark:focus:bg-slate-700">Casual</SelectItem>
              <SelectItem value="contract" className="dark:focus:bg-slate-700">Contract</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <label className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 block">Status</label>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="border-slate-300 focus:ring-2 focus:ring-blue-500 dark:border-slate-600  dark:text-slate-100">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className=" dark:border-slate-600">
              <SelectItem value="all" className="dark:focus:bg-slate-700">All Status</SelectItem>
              <SelectItem value="active" className="dark:focus:bg-slate-700">Active</SelectItem>
              <SelectItem value="inactive" className="dark:focus:bg-slate-700">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {hasActiveFilters && (
        <div className="mt-4 flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg dark:bg-blue-900/30 dark:border-blue-800">
          <span className="text-sm text-blue-700 font-medium dark:text-blue-300">
            {filteredEmployees.length} employee{filteredEmployees.length !== 1 ? 's' : ''} found
          </span>
          <Button 
            variant="outline" 
            onClick={clearFilters} 
            className="flex items-center gap-2 border-blue-300 text-blue-700 hover:bg-blue-100 dark:border-blue-600 dark:text-blue-300 dark:hover:bg-blue-800"
          >
            <X className="h-4 w-4" />
            Clear Filters
          </Button>
        </div>
      )}
    </CardContent>
  </Card>

  {/* Employee List */}
  <Card className="backdrop-blur-lg shadow-lg border-slate-200 dark:border-slate-700">
    <CardHeader className="border-b border-slate-200 from-slate-50 to-blue-50 dark:border-slate-700">
      <div className="flex items-center justify-between">
        <CardTitle className="text-slate-900 dark:text-slate-100">All Employees ({filteredEmployees.length})</CardTitle>
        <div className="text-sm text-slate-600 bg-white px-3 py-1 rounded-lg border border-slate-200 dark:text-slate-300 dark:bg-slate-700 dark:border-slate-600">
          {filteredEmployees.length} of {employees?.length || 0} employees
        </div>
      </div>
    </CardHeader>
    <CardContent className="pt-6">
      <div className="space-y-4">
        {filteredEmployees.length === 0 ? (
          <div className="text-center py-16">
            <div className="w-20 h-20 bg-gradient-to-br from-slate-100 to-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-4 dark:from-slate-700 dark:to-blue-900">
              <User className="h-10 w-10 text-slate-400 dark:text-slate-500" />
            </div>
            <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">No employees found</h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              {hasActiveFilters ? "Try adjusting your filters" : "Get started by adding your first employee"}
            </p>
            {!hasActiveFilters && (
              <Button 
                onClick={openCreateDialog} 
                className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 shadow-lg shadow-blue-500/30 dark:shadow-blue-900/30"
              >
                <Plus className="h-4 w-4 mr-2" />
                Add Employee
              </Button>
            )}
          </div>
        ) : (
          filteredEmployees.map((employee) => (
            <div
              key={employee.id}
              className="group relative border border-slate-200 rounded-xl p-5 bg-background
               hover:shadow-md hover:border-blue-300 transition-all
               dark:border-slate-600 dark:hover:border-blue-600"
            >
              {/* ================= TOP BAR ================= */}
              <div className="flex items-center justify-between gap-4 mb-4">
                {/* Left: Avatar + Name */}
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <UserAvatar
                      user={{
                        firstName: employee.firstName,
                        lastName: employee.lastName,
                        username: `${employee.firstName} ${employee.lastName}`,
                        profilePicture: employee.profilePhoto
                      }}
                      size="lg"
                      className="h-14 w-14 shadow"
                    />
                   
                  </div>

                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {employee.firstName} {employee.lastName}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {employee.position}
                      {employee.department && ` • ${employee.department}`}
                    </p>
                  </div>
                </div>

                {/* Right: Status + Actions */}
                <div className="flex items-center gap-3">
                  <Badge className={getStatusColor(employee.user.isActive)}>
                    {employee.user.isActive ? "Active" : "Inactive"}
                  </Badge>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-8 w-8 p-0 dark:hover:bg-slate-700">
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-56 dark:bg-slate-800 dark:border-slate-600">
                    <DropdownMenuItem 
                      onClick={() => openEditDialog(employee)}
                      className="dark:focus:bg-slate-700"
                    >
                      <Edit className="h-4 w-4 mr-2 text-blue-600 dark:text-blue-400" />
                      Edit Employee
                    </DropdownMenuItem>

                    <DropdownMenuItem
                      onClick={() => {
                        setIsResettingPin(true);
                        setSelectedEmployee(employee.id);
                      }}
                      className="dark:focus:bg-slate-700"
                    >
                      <LockKeyhole className="h-4 w-4 mr-2 text-amber-600 dark:text-amber-400" />
                      Add new PIN
                    </DropdownMenuItem>
                    <DropdownMenuItem
                      onClick={() => {
                        resendcredentials.mutate(employee.id)
                        setSelectedEmployee(employee.id);
                      }}
                      className="flex items-center gap-2 dark:focus:bg-slate-700"
                    >
                      <MailCheck className="h-4 w-4 mr-2 text-blue-600 dark:text-blue-400" />
                     Resend credentials
                    </DropdownMenuItem>



                    
          
                    
                    {!employee.userId ? (
                      <DropdownMenuItem 
                        onClick={() => {
                          setIsCreatingUser(true)
                          setSelectedEmployee(employee.id)
                        }}
                        className="dark:focus:bg-slate-700"
                      >
                        <UserPlus className="h-4 w-4 mr-2 text-green-600 dark:text-green-400" />
                        Create User Account
                      </DropdownMenuItem>
                    ) : (
                      <>
                        <DropdownMenuItem 
                          onClick={() => resetPasswordMutation.mutate(employee.id)}
                          className="dark:focus:bg-slate-700"
                        >
                          <KeyRound className="h-4 w-4 mr-2 text-purple-600 dark:text-purple-400" />
                          Reset Password
                        </DropdownMenuItem>
                        <DropdownMenuItem 
                          onClick={() => toggleWebAccessMutation.mutate({ 
                            employeeId: employee.id, 
                            isActive: !employee.user?.isActive 
                          })}
                          className="dark:focus:bg-slate-700"
                        >
                          {employee.user?.isActive ? (
                            <>
                              <ShieldOff className="h-4 w-4 mr-2 text-orange-600 dark:text-orange-400" />
                              Disable Web Access
                            </>
                          ) : (
                            <>
                              <Shield className="h-4 w-4 mr-2 text-green-600 dark:text-green-400" />
                              Enable Web Access
                            </>
                          )}
                        </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={() => {
                                    setIsViewingExceptions(true);
                                    setSelectedEmployee(employee.id);
                                  }}
                                  className="flex items-center gap-2 dark:focus:bg-slate-700"
                                >
                                  <Calculator className="h-4 w-4 mr-2 text-blue-600 dark:text-blue-400" />
                                  Exceptions
                                </DropdownMenuItem>
                      </>
                    )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>


              {/* ================= DETAILS ================= */}
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-3 text-sm">

                {/* Location */}
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                  <MapPin className="h-4 w-4 text-blue-500" />
                  <span>
                    {getLocationName(employee.locationId) || "—"}
                  </span>
                </div>

                {/* Phone */}
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                  <Phone className="h-4 w-4 text-blue-500" />
                  <span>
                    {employee.phone || "—"}
                  </span>
                </div>

                {/* Hourly Rate */}
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                  <DollarSign className="h-4 w-4 text-green-500" />
                  <span className="font-semibold">
                    {employee.hourlyRate ? `$${employee.hourlyRate}/hr` : "—"}
                  </span>
                </div>

                {/* Weekly Hours */}
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                  <Clock className="h-4 w-4 text-blue-500" />
                  <span>
                    {employee.weeklyHours ? `${employee.weeklyHours}h/week` : "—"}
                  </span>
                </div>

                {/* Web Access */}
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                  <Shield className="h-4 w-4 text-green-500" />
                  <span>
                    {employee.user?.isActive ? "Enabled" : "—"}
                  </span>
                </div>

                {/* Clock-in PIN */}
                <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400">
                  <KeyRound className="h-4 w-4 text-blue-500" />
                  <span className="font-medium">
                    {employee.clockInPin
                      ? showPin[employee.id]
                        ? employee.clockInPin
                        : "••••"
                      : "—"}
                  </span>

                  {employee.clockInPin && (
                    <button
                      onClick={() =>
                        setShowPin((prev) => ({
                          ...prev,
                          [employee.id]: !prev[employee.id],
                        }))
                      }
                      className="ml-1 text-slate-500 hover:text-blue-600"
                    >
                      {showPin[employee.id] ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  )}
                </div>

              </div>

            </div>
          ))
        )}
      </div>
    </CardContent>
  </Card>
</main>
       

        {/* Employee Form Dialog */}
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>
                {editingEmployee ? "Edit Employee" : "Add New Employee"}
              </DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-10">

                {/* ================= PERSONAL INFORMATION ================= */}
                <section className="space-y-4">
                  <h3 className="text-lg font-semibold border-b pb-2">Personal Information</h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="firstName" render={({ field }) => (
                      <FormItem>
                        <FormLabel>First Name *</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <FormField control={form.control} name="lastName" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Last Name *</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="phone" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Phone Number</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <FormField control={form.control} name="emergencyContact" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Emergency Contact</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>

                  <FormField control={form.control} name="address" render={({ field }) => (
                    <FormItem>
                      <FormLabel>Address</FormLabel>
                      <FormControl><Input {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )} />
                </section>

                {/* ================= EMPLOYMENT INFORMATION ================= */}
                <section className="space-y-4">
                  <h3 className="text-lg font-semibold border-b pb-2">Employment Information</h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="position" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Position *</FormLabel>
                        <FormControl><Input {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <FormField control={form.control} name="department" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Department</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                          <SelectContent>
                            {departments?.map(d => (
                              <SelectItem key={d.id} value={d.name}>{d.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField control={form.control} name="employmentType" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Employment Type *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="full-time">Full-time</SelectItem>
                            <SelectItem value="part-time">Part-time</SelectItem>
                            <SelectItem value="casual">Casual</SelectItem>
                            <SelectItem value="contract">Contract</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <FormField control={form.control} name="locationId" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Location</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                          <SelectContent>
                            {locations?.map(l => (
                              <SelectItem key={l.id} value={l.id.toString()}>{l.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <FormField control={form.control} name="startDate" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Start Date *</FormLabel>
                        <FormControl><Input {...field} type="date" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </section>

                {/* ================= PAYROLL & COMPENSATION ================= */}
                <section className="space-y-4">
                  <h3 className="text-lg font-semibold border-b pb-2">Payroll & Compensation</h3>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <FormField control={form.control} name="payRateType" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Pay Rate Type *</FormLabel>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl><SelectTrigger><SelectValue /></SelectTrigger></FormControl>
                          <SelectContent>
                            <SelectItem value="hourly">Hourly</SelectItem>
                            <SelectItem value="daily">Daily</SelectItem>
                            <SelectItem value="salary">Salary</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <FormField control={form.control} name="weeklyHours" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Weekly Hours</FormLabel>
                        <FormControl><Input {...field} type="number" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    {payRateType === "hourly" && (
                      <FormField control={form.control} name="hourlyRate" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Hourly Rate (AUD)</FormLabel>
                          <FormControl><Input {...field} type="number" step="0.01" /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    )}

                    {payRateType === "daily" && (
                      <FormField control={form.control} name="dayRate" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Day Rate (AUD)</FormLabel>
                          <FormControl><Input {...field} type="number" step="0.01" /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    )}

                    {payRateType === "salary" && (
                      <FormField control={form.control} name="salary" render={({ field }) => (
                        <FormItem>
                          <FormLabel>Annual Salary (AUD)</FormLabel>
                          <FormControl><Input {...field} type="number" step="0.01" /></FormControl>
                          <FormMessage />
                        </FormItem>
                      )} />
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="overtimeRate" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Overtime Rate (AUD)</FormLabel>
                        <FormControl><Input {...field} type="number" step="0.01" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <FormField control={form.control} name="holidayRate" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Holiday Rate (AUD)</FormLabel>
                        <FormControl><Input {...field} type="number" step="0.01" /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <FormField control={form.control} name="holidayAllowance" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Holiday Allowance (days)</FormLabel>
                        <FormControl><Input {...field} type="number" disabled={payRateType !== "salary"} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />

                    <FormField control={form.control} name="sickAllowance" render={({ field }) => (
                      <FormItem>
                        <FormLabel>Sick Allowance (days)</FormLabel>
                        <FormControl><Input {...field} type="number" disabled={payRateType !== "salary"} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )} />
                  </div>
                </section>

                {/* ================= SYSTEM ACCESS ================= */}
                {!editingEmployee && (
                  <section className="space-y-4">
                    <h3 className="text-lg font-semibold border-b pb-2">System Access</h3>

                    <FormField
                      control={form.control}
                      name="createUserAccount"
                      render={({ field }) => (
                        <FormItem className="flex items-center justify-between border rounded-lg p-4">
                          <FormLabel className="mb-0">Create User Account</FormLabel>

                          <FormControl>
                            <button
                              type="button"
                              onClick={() => field.onChange(!field.value)}
                              className={`relative inline-flex h-6 w-11 items-center rounded-full transition
                  ${field.value ? "bg-blue-600" : "bg-gray-300"}`}
                            >
                              <span
                                className={`inline-block h-4 w-4 transform rounded-full bg-white transition
                    ${field.value ? "translate-x-6" : "translate-x-1"}`}
                              />
                            </button>
                          </FormControl>
                        </FormItem>
                      )}
                    />

                    {form.watch("createUserAccount") && (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <FormField control={form.control} name="email" render={({ field }) => (
                            <FormItem>
                              <FormLabel>Email *</FormLabel>
                              <FormControl><Input {...field} type="email" /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />

                          <FormField control={form.control} name="username" render={({ field }) => (
                            <FormItem>
                              <FormLabel>Username *</FormLabel>
                              <FormControl><Input {...field} /></FormControl>
                              <FormMessage />
                            </FormItem>
                          )} />
                        </div>

                        <FormField control={form.control} name="password" render={({ field }) => (
                          <FormItem>
                            <FormLabel>Password *</FormLabel>
                            <FormControl><Input {...field} type="password" /></FormControl>
                            <FormMessage />
                          </FormItem>
                        )} />
                      </>
                    )}
                  </section>
                )}

                {/* ================= ACTIONS ================= */}
                <div className="flex justify-end gap-3 pt-6 border-t">
                  <Button type="button" variant="outline" onClick={closeDialog}>Cancel</Button>
                  <Button type="submit" disabled={createEmployeeMutation.isPending || updateEmployeeMutation.isPending}>
                    {editingEmployee ? "Update Employee" : "Create Employee"}
                  </Button>
                </div>

              </form>

            </Form>
          </DialogContent>
        </Dialog>

        {/* Create User Form Dialog */}
         <Dialog open={isCreatingUser} onOpenChange={setIsCreatingUser}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>
                Create User
              </DialogTitle>
            </DialogHeader>
             <Form {...createUserForm}>
          <form onSubmit={createUserForm.handleSubmit(onCreateUserFormSubmit)} className="space-y-6"> 
                <div className="space-y-4 mt-4 mb-4">
                        <div className="grid grid-cols-2 gap-4">
                          <FormField
                            control={createUserForm.control}
                            name="email"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Email *</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="john.doe@example.com" type="email" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={createUserForm.control}
                            name="username"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Username *</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="johndoe"  autoComplete="username"/>
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                        <div className="grid grid-cols-1 gap-4">
                          <FormField
                            control={createUserForm.control}
                            name="password"
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Password *</FormLabel>
                                <FormControl>
                                  <Input {...field} placeholder="Enter password" type="password" />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </div>
                      </div>
                             <div className="flex justify-end space-x-3 pt-4 border-t">
                  <Button type="button" variant="outline" onClick={()=> setIsCreatingUser(false)}>
                    Cancel
                  </Button>
                  <Button type="submit">Create User</Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        {/* SETUP OR RESET PIN DIALOG */}
        <Dialog open={isResettingPin} onOpenChange={setIsResettingPin}>
          <DialogContent
            className="w-auto"
          >
            <DialogHeader>
              <DialogTitle>Add new 4-digit PIN</DialogTitle>
            </DialogHeader>

            <Form {...resetPinForm}>
              <form
                className="space-y-6"
                onSubmit={resetPinForm.handleSubmit(onResetPinFormSubmit)}
              >
                <div className="space-y-4 mt-4 mb-4">
                  <div className="flex">
                    <FormField
                      control={control}
                      name="pin"
                      render={() => (
                        <FormItem>
                          <FormLabel>New PIN *</FormLabel>
                          <FormControl>
                            <PinInput
                              control={control}
                              setValue={setValue}
                              trigger={trigger}
                              isSubmitted={isSubmitted}
                              name="pin"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="flex">
                    <FormField
                      control={control}
                      name="confirmPin"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Confirm PIN *</FormLabel>
                          <FormControl>
                            <PinInput
                              setValue={setValue}
                              control={control}
                              trigger={trigger}
                              isSubmitted={isSubmitted}
                              name={field.name}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>

                <div className="flex justify-end space-x-3 pt-4 border-t">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setIsResettingPin(false)}
                  >
                    Cancel
                  </Button>
                  <Button type="submit">Save</Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>

        <Dialog open={isViewingExceptions} onOpenChange={setIsViewingExceptions}>
          <DialogContent className="max-w-2xl max-h-[90vh] flex flex-col">
            <DialogHeader>
              <DialogTitle>Pay Rate Exceptions</DialogTitle>
              <DialogDescription>
                Manage custom pay rates for Employee 
              </DialogDescription>
            </DialogHeader>

            {/* Scrollable content area */}
            <div className="flex-1 overflow-y-auto px-1">
              <div className="space-y-4 py-4">
                {isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="text-sm text-muted-foreground">
                      Loading exceptions...
                    </div>
                  </div>
                ) : (
                  (() => {
                    const filteredExceptions = exceptions.filter(
                      (exp) => exp.employeeId === selectedEmployee
                    );

                    const itemsPerPage = 5;
                    const totalPages = Math.ceil(
                      filteredExceptions.length / itemsPerPage
                    );

                    // clamp / adjust current page
                    const currentPage =
                      totalPages === 0
                        ? 1
                        : Math.min(exceptionsPage, totalPages);

                    const startIndex = (currentPage - 1) * itemsPerPage;
                    const endIndex = startIndex + itemsPerPage;
                    const currentExceptions = filteredExceptions.slice(
                      startIndex,
                      endIndex
                    );

                    if (filteredExceptions.length === 0) {
                      return (
                        <div className="flex flex-col items-center justify-center py-12 text-center">
                          <p className="text-muted-foreground">
                            No exceptions found.
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Add a custom pay rate to get started.
                          </p>
                        </div>
                      );
                    }

                    return (
                      <>
                        {currentExceptions.sort((a, b) => a.priority - b.priority).map((exception) => {
                          const rateNumber = Number(exception.rate);
                          const createdAt = exception.createdAt
                            ? new Date(exception.createdAt).toLocaleString()
                            : "N/A";

                          const hasTimeRange =
                            exception.timeStart && exception.timeEnd;
                          const hasAgeRange =
                            exception.minAge || exception.maxAge;

                          return (
                            <div
                              key={exception.id}
                              className="p-4 border rounded-lg dark:border-slate-600 space-y-3 hover:border-slate-400 dark:hover:border-slate-500 transition-colors bg-white dark:bg-slate-800"
                            >
                              {/* Top row: description + rate */}
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex-1">
                                  <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                    {exception.description || "Custom pay rate"}
                                  </h4>
                                  
                                  {exception.code && (
                                    <p className="text-xs text-muted-foreground mt-0.5">
                                      Code:{" "}
                                      <span className="font-mono">
                                        {exception.code}
                                      </span>
                                    </p>
                                  )}
                                </div>

                                {/* Rate info */}
                                <div className="text-right">
                                  <div className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                                    {" "} $
                                    {isNaN(rateNumber)
                                      ? exception.rate
                                      : rateNumber.toFixed(2)} / hr
                                  </div>
                                  
                                </div>
                              </div>

                              {/* Meta info grid */}
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pt-2 border-t dark:border-slate-700">
                                <div>
                                  <span className="font-medium text-slate-700 dark:text-slate-300">
                                    Day of week:{" "}
                                  </span>
                                  <span className="text-muted-foreground">
                                    {exception.dayOfWeek ?? "-"}
                                  </span>
                                </div>

                                <div>
                                  <span className="font-medium text-slate-700 dark:text-slate-300">
                                    Time:{" "}
                                  </span>
                                  <span className="text-muted-foreground">
                                    {hasTimeRange
                                      ? `${exception.timeStart} - ${exception.timeEnd}`
                                      : "-"}
                                  </span>
                                </div>

                                <div>
                                  <span className="font-medium text-slate-700 dark:text-slate-300">
                                    Date range:{" "}
                                  </span>
                                  <span className="text-muted-foreground">
                                    {exception.startDate || exception.endDate ? (
                                      <>
                                        {exception.startDate
                                          ? moment(exception.startDate)
                                            .tz("Asia/Kolkata")
                                            .format("DD/MM/YYYY")
                                          : "—"}{" "}
                                        -{" "}
                                        {exception.endDate
                                          ? moment(exception.endDate)
                                            .tz("Asia/Kolkata")
                                            .format("DD/MM/YYYY")
                                          : "—"}
                                      </>
                                    ) : (
                                      "-"
                                    )}
                                  </span>
                                </div>

                                <div>
                                  <span className="font-medium text-slate-700 dark:text-slate-300">
                                    Priority:{" "}
                                  </span>
                                  <span className="text-muted-foreground">
                                    {exception.priority}
                                  </span>
                                </div>
                              </div>

                              {/* Footer line */}
                              <div className="flex items-center justify-between pt-2 border-t dark:border-slate-700">
                                <p className="text-[11px] text-muted-foreground">
                                  Created: {createdAt}
                                </p>
                                <div className="flex items-center gap-2">
                                  <button
                                    className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
                                    onClick={() => {
                                      handleEditClick(exception);
                                    }}
                                  >
                                    Edit
                                  </button>

                                </div>
                              </div>
                            </div>
                          );
                        })}

                        {/* Pagination */}
                        {totalPages > 1 && (
                          <div className="flex items-center justify-between pt-4 border-t dark:border-slate-700">
                            <div className="text-sm text-muted-foreground">
                              Showing {startIndex + 1}-
                              {Math.min(endIndex, filteredExceptions.length)} of{" "}
                              {filteredExceptions.length} exceptions
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                className="px-3 py-1 text-sm border rounded-md dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                onClick={() =>
                                  setExceptionsPage((p) => Math.max(1, p - 1))
                                }
                                disabled={currentPage === 1}
                              >
                                Previous
                              </button>
                              <div className="flex items-center gap-1">
                                {Array.from(
                                  { length: totalPages },
                                  (_, i) => i + 1
                                ).map((page) => (
                                  <button
                                    key={page}
                                    className={`px-3 py-1 text-sm rounded-md ${page === currentPage
                                      ? "bg-primary hover:bg-primary/90"
                                      : "border dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700"
                                      }`}
                                    onClick={() => setExceptionsPage(page)}
                                  >
                                    {page}
                                  </button>
                                ))}
                              </div>
                              <button
                                className="px-3 py-1 text-sm border rounded-md dark:border-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed"
                                onClick={() =>
                                  setExceptionsPage((p) =>
                                    Math.min(totalPages, p + 1)
                                  )
                                }
                                disabled={currentPage === totalPages}
                              >
                                Next
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    );
                  })()
                )}
              </div>
            </div>

            {/* Footer with actions */}
            <div className="flex justify-between items-center gap-2 pt-4 border-t dark:border-slate-700">
              <Button
                className="bg-primary hover:bg-primary/90"
                onClick={() => {
                  setEditingException(null);
                  setExceptionDialogOpen(true);
                }}
              >
                Add Exception
              </Button>
              <button
                className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-700 rounded-md hover:bg-slate-200 dark:hover:bg-slate-600"
                onClick={() => setIsViewingExceptions(false)}
              >
                Close
              </button>
            </div>
          </DialogContent>
        </Dialog>

        <ExceptionFormDialog
          open={exceptionDialogOpen}
          onOpenChange={(open) => {
            setExceptionDialogOpen(open);
            if (!open) {
              setEditingException(null);
            }
          }}
          mode={editingException ? "edit" : "create"}
          initialValues={
            editingException
              ? {
                employeeId: editingException.employeeId.toString() ?? "",
                description: editingException.description ?? "",
                code: editingException.code ?? "",
                rate: editingException.rate ?? "",
                rateType: editingException.rateType ?? "",
                startDate: editingException.startDate ? moment.utc(editingException.startDate).tz(timezone).format("YYYY-MM-DD") ?? "" : "",
                endDate: editingException.endDate ? moment.utc(editingException.endDate).tz(timezone).format("YYYY-MM-DD") ?? "" : "",
                dayOfWeek: editingException.dayOfWeek ?? "",
                timeStart: editingException.timeStart ?? "",
                timeEnd: editingException.timeEnd ?? "",
                splitShifts: editingException.splitShifts ?? false,
                priority: editingException.priority?.toString() ?? "",
                isActive: editingException.isActive ?? true,
              }
              : {
                employeeId: selectedEmployee ? selectedEmployee.toString() :'',
              }
          }
          employees={employees}
          isSubmitting={
            createExceptionMutation.isPending ||
            updateExceptionMutation.isPending
          }
          onSubmit={async (values, mode) => {
            if (mode === "create") {
              await createExceptionMutation.mutateAsync(values);
            } else {
              if (!editingException) return;
              await updateExceptionMutation.mutateAsync({
                ...values,
              });
            }
          }}
        />


      </div>
    </div>
  );
}



interface PinInputProps {
  control: any;
  name: string;
  length?: number;
  setValue: (name: string, value: string) => void;
  trigger: (name?: string) => Promise<boolean>;
  isSubmitted: any;
}

export function PinInput({
  control,
  name,
  length = 4,
  setValue,
  trigger,
  isSubmitted,
}: PinInputProps) {
  const [values, setValues] = useState(Array(length).fill(""));
  const [showPin, setShowPin] = useState(false); // toggle visibility
  const inputsRef = useRef<HTMLInputElement[]>([]);

  // Update RHF whenever values change
  useEffect(() => {
    const pinValue = values.join("");
    setValue(name, pinValue);
    if (isSubmitted) trigger(name);
  }, [values, name, setValue, trigger, isSubmitted]);

  const handleChange = (val: string, index: number) => {
    if (/^\d?$/.test(val)) {
      const newValues = [...values];
      newValues[index] = val;
      setValues(newValues);
      if (val && index < length - 1) {
        inputsRef.current[index + 1]?.focus();
      }
    }
  };

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    index: number
  ) => {
    if (e.key === "Backspace" && !values[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  return (
    <div className="flex gap-8 justify-center">
      {values.map((val, i) => (
        <Input
          key={i}
          name={`pin-${i}`}
          ref={(el) => (inputsRef.current[i] = el!)}
          value={val}
          onChange={(e) => handleChange(e.target.value, i)}
          onKeyDown={(e) => handleKeyDown(e, i)}
          maxLength={1}
          type={showPin ? "text" : "password"}
          placeholder={String(i + 1)}
          className="w-10 h-10 text-center text-lg font-medium"
        />
      ))}

      <button
        type="button"
        onClick={() => setShowPin((prev) => !prev)}
      >
        {showPin ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}


