import { useState, useCallback } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Sidebar from "@/components/layout/sidebar";
import MobileNav from "@/components/layout/mobile-nav";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import {
  Settings,
  Building,
  Calendar,
  Bell,
  Shield,
  Palette,
  FileText,
  Save,
  RotateCcw,
  Info,
  DollarSign,
  AlertCircle,
} from "lucide-react";

interface Setting {
  id: number;
  category: string;
  settingKey: string;
  settingValue: any;
  description?: string;
}

interface SettingFormData {
  [key: string]: any;
}

interface SettingFieldProps {
  category: string;
  settingKey: string;
  label: string;
  description?: string;
  type?: "text" | "switch" | "select" | "textarea" | "number" | "email";
  defaultValue?: any;
  options?: { value: string; label: string }[];
  rows?: number;
  min?: number;
  max?: number;
  value: any;
  hasChanges: boolean;
  onSettingChange: (category: string, key: string, value: any) => void;
  onSaveSetting: (category: string, key: string, value: any) => void;
  isSaving: boolean;
  infoNote?: string;
}

const SettingField = ({
  category,
  settingKey,
  label,
  description,
  type = "text",
  defaultValue = "",
  options = [],
  rows = 3,
  min,
  max,
  value,
  hasChanges,
  onSettingChange,
  onSaveSetting,
  isSaving,
  infoNote,
}: SettingFieldProps) => {
  return (
    <div className="space-y-3 p-4 rounded-lg border border-border/50 bg-card/30 dark:bg-gray-800/60 dark:border-gray-700 hover:bg-card/50 transition-colors">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 space-y-1">
          <div className="flex items-center gap-2">
            <Label
              htmlFor={`${category}-${settingKey}`}
              className="text-sm font-semibold"
            >
              {label}
            </Label>
            {hasChanges && (
              <Badge
                variant="secondary"
                className="text-xs px-2 py-0 h-5 bg-yellow-100 dark:bg-yellow-900/40 dark:text-yellow-300"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-yellow-500 mr-1.5"></span>
                Unsaved
              </Badge>
            )}
          </div>
          {description && (
            <p className="text-xs text-muted-foreground leading-relaxed flex items-start gap-1.5">
              <Info className="h-3 w-3 mt-0.5 flex-shrink-0 text-muted-foreground/60" />
              <span>{description}</span>
            </p>
          )}
        </div>
        {hasChanges && (
          <Button
            size="sm"
            onClick={() => onSaveSetting(category, settingKey, value)}
            disabled={isSaving}
            className="h-8 px-3 bg-emerald-600 hover:bg-emerald-700 text-white"
          >
            <Save className="h-3.5 w-3.5 mr-1.5" />
            Save
          </Button>
        )}
      </div>

      <div className="pt-1">
        {type === "switch" && (
          <div className="flex items-center gap-3">
            <Switch
              id={`${category}-${settingKey}`}
              checked={value}
              onCheckedChange={(checked) =>
                onSettingChange(category, settingKey, checked)
              }
            />
            <span className="text-sm text-muted-foreground">
              {value ? "Enabled" : "Disabled"}
            </span>
          </div>
        )}

        {type === "select" && (
          <Select
            value={value}
            onValueChange={(newValue) =>
              onSettingChange(category, settingKey, newValue)
            }
          >
            <SelectTrigger className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {type === "textarea" && (
          <Textarea
            id={`${category}-${settingKey}`}
            value={value}
            onChange={(e) =>
              onSettingChange(category, settingKey, e.target.value)
            }
            rows={rows}
            className="resize-none"
          />
        )}

        {(type === "text" || type === "email" || type === "number") && (
          <Input
            id={`${category}-${settingKey}`}
            type={type}
            value={value}
            min={type === "number" ? min : undefined}
            max={type === "number" ? max : undefined}
            onChange={(e) =>
              onSettingChange(
                category,
                settingKey,
                type === "number"
                  ? e.target.value === ""
                    ? ""
                    : Number(e.target.value)
                  : e.target.value
              )
            }
          />
        )}
      </div>

      {infoNote && (
        <div className="mt-3 flex items-start gap-2 p-2.5 rounded-md bg-blue-50/50 dark:bg-blue-900/10 border border-blue-100/50 dark:border-blue-900/20">
          <AlertCircle className="h-3.5 w-3.5 mt-0.5 text-blue-600 dark:text-blue-400 flex-shrink-0" />
          <p className="text-[11px] font-medium leading-relaxed text-blue-700/80 dark:text-blue-300/80">
            {infoNote}
          </p>
        </div>
      )}
    </div>
  );
};

export default function SettingsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState("general");
  const [unsavedChanges, setUnsavedChanges] = useState<SettingFormData>({});

  const { data: settings = [], isLoading } = useQuery<Setting[]>({
    queryKey: ["/api/settings"],
  });

  const settingsByCategory = settings.reduce((acc, setting) => {
    if (!acc[setting.category]) {
      acc[setting.category] = {};
    }
    acc[setting.category][setting.settingKey] = setting.settingValue;
    return acc;
  }, {} as Record<string, Record<string, any>>);
  console.log("🚀 ~ SettingsPage ~ settingsByCategory:", settingsByCategory)

  const saveSettingMutation = useMutation({
    mutationFn: async ({
      category,
      key,
      value,
    }: {
      category: string;
      key: string;
      value: any;
    }) => {
      return await apiRequest("/api/settings", "POST", {
        category,
        settingKey: key,
        settingValue: value,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/settings"] });
      toast({
        title: "Settings Updated",
        description: "Your settings have been saved successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSettingChange = useCallback(
    (category: string, key: string, value: any) => {
      let nextValue = value;

      if (category === "payroll" && key === "daily_max_hours") {
        if (value === "") {
          nextValue = "";
        } else {
        const numericValue = Number(value);
        if (Number.isFinite(numericValue)) {
          nextValue = Math.max(0, Math.min(24, numericValue));
        }
        }
      }

      setUnsavedChanges((prev) => ({
        ...prev,
        [`${category}.${key}`]: nextValue,
      }));
    },
    []
  );

  const saveSetting = useCallback(
    async (category: string, key: string, value: any) => {
      await saveSettingMutation.mutateAsync({ category, key, value });
      setUnsavedChanges((prev) => {
        const newChanges = { ...prev };
        delete newChanges[`${category}.${key}`];
        return newChanges;
      });
    },
    [saveSettingMutation]
  );

  const saveAllChanges = async () => {
    const promises = Object.entries(unsavedChanges).map(([key, value]) => {
      const [category, settingKey] = key.split(".");
      return saveSetting(category, settingKey, value);
    });

    await Promise.all(promises);
    setUnsavedChanges({});
  };

  const discardChanges = () => setUnsavedChanges({});

  const getCurrentValue = (
    category: string,
    key: string,
    defaultValue: any = ""
  ) => {
    const changeKey = `${category}.${key}`;
    if (changeKey in unsavedChanges) return unsavedChanges[changeKey];
    const value = settingsByCategory[category]?.[key];
    return value !== undefined ? value : defaultValue;
  };

  const renderSettingField = (
    category: string,
    settingKey: string,
    label: string,
    props: any = {}
  ) => (
    <SettingField
      category={category}
      settingKey={settingKey}
      label={label}
      {...props}
      value={getCurrentValue(category, settingKey, props.defaultValue || "")}
      hasChanges={`${category}.${settingKey}` in unsavedChanges}
      onSettingChange={handleSettingChange}
      onSaveSetting={saveSetting}
      isSaving={saveSettingMutation.isPending}
    />
  );



  const hasUnsavedChanges = Object.keys(unsavedChanges).length > 0;
  const selectedOvertimeMode = String(
    getCurrentValue("payroll", "overtime_mode", "weekly")
  );

  const tabsConfig = [
    { value: "general", label: "General", icon: Building },
    { value: "scheduling", label: "Scheduling", icon: Calendar },
    { value: "notifications", label: "Notifications", icon: Bell },
    { value: "appearance", label: "Appearance", icon: Palette },
  ];

  if (isLoading) {
    return (
      <div className="flex h-screen bg-background dark:bg-gray-900 text-gray-900 dark:text-gray-100">
        {/* <Sidebar /> */}
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <Settings className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
            <p>Loading settings...</p>
          </div>
        </div>
        <MobileNav />
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-background">
      {/* <Sidebar /> */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="bg-card shadow-sm border-b border-border px-6 pt-4 pb-2  ">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              
              <div>
                <h1 className="text-2xl font-bold">Settings</h1>
                <p className="text-sm text-muted-foreground">
               
                  Manage your workplace configuration
                </p>
              </div>
            </div>

            {hasUnsavedChanges && (
              <div className="flex items-center gap-3 bg-yellow-50 dark:bg-yellow-900/40 px-4 py-2 rounded-lg border border-yellow-200 dark:border-yellow-800">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-yellow-500 animate-pulse"></div>
                  <span className="text-sm font-medium text-yellow-900 dark:text-yellow-100">
                    {Object.keys(unsavedChanges).length} unsaved change
                    {Object.keys(unsavedChanges).length !== 1 ? "s" : ""}
                  </span>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={discardChanges}
                    disabled={saveSettingMutation.isPending}
                    className="h-8 dark:border-gray-700 dark:text-gray-200"
                  >
                    <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                    Discard
                  </Button>
                  <Button
                    size="sm"
                    onClick={saveAllChanges}
                    disabled={saveSettingMutation.isPending}
                    className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    <Save className="h-3.5 w-3.5 mr-1.5" />
                    Save All
                  </Button>
                </div>
              </div>
            )}
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-auto ">
          <div className="p-6 space-y-6">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
              <TabsList className="inline-flex h-11 p-1 bg-gray-100 dark:bg-gray-800 rounded-lg">
                {tabsConfig.map(({ value, label, icon: Icon }) => (
                  <TabsTrigger
                    key={value}
                    value={value} 
                    className="flex items-center gap-2 px-4 py-2 rounded-md data-[state=active]:bg-white dark:data-[state=active]:bg-gray-700 data-[state=active]:text-gray-900 dark:data-[state=active]:text-white data-[state=active]:shadow-sm text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white transition-all font-medium"
                  >
                    <Icon className="h-4 w-4" />
                    <span>{label}</span>
                  </TabsTrigger>
                ))}
              </TabsList>

                 <TabsContent value="general" className="space-y-6 mt-6">
          <Card className="border-border/50 shadow-lg">
          <CardHeader className="flex flex-col space-y-1.5 p-6 border-b border-slate-100   dark:border-slate-700">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
          <CardTitle className="flex items-center gap-2 text-xl dark:text-white">
          <Building className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          Company Information & Timezone
          </CardTitle>
           
          <CardDescription className="mt-1 dark:text-slate-400">Basic information about your workplace</CardDescription>
          </div>
              </div>
            </CardHeader>
              <CardContent className="space-y-4 pt-6">
                {renderSettingField("general", "company_name", "Company Name", {
                  description: "The legal name of your business"
                })}
                {renderSettingField("general", "company_address", "Business Address", {
                  type: "textarea",
                  description: "Primary business address",
                  rows: 2
                })}
                {renderSettingField("general", "company_phone", "Phone Number", {
                  description: "Main business phone number"
                })}
                {renderSettingField("general", "company_email", "Email Address", {
                  type: "email",
                  description: "Primary business email"
                })}
                {renderSettingField("general", "abn", "ABN (Australian Business Number)", {
                  description: "Your 11-digit ABN"
                })}
                {renderSettingField("general", "timezone", "Timezone", {
                  type: "select",
                  options: [
                    { value: "Australia/Perth", label: "Perth (AWST)" },
                    { value: "Australia/Adelaide", label: "Adelaide (ACST)" },
                    { value: "Australia/Darwin", label: "Darwin (ACST)" },
                    { value: "Australia/Brisbane", label: "Brisbane (AEST)" },
                    { value: "Australia/Sydney", label: "Sydney (AEST)" },
                    { value: "Australia/Melbourne", label: "Melbourne (AEST)" },
                    { value: "Australia/Hobart", label: "Hobart (AEST)" },
                    { value: "Asia/Kolkata", label: "Kolkata (IST)" },
                  ],
                  description: "Set your local timezone.",
                  infoNote: "Significant changes (such as timezone updates) require you to log out and log back in for all system times to update correctly."
                })}
                {renderSettingField("general", "week_start", "Week Starts On", {
                type: "select",
                options: [
                  { value: "sunday", label: "Sunday" },
                  { value: "monday", label: "Monday" },
                ],
                   description:" Choose the first day of the week"
              })}
              </CardContent>
            </Card>
                <Card className="border-border/50 shadow-lg">
                  <CardHeader className="flex flex-col space-y-1.5 p-6 border-b border-slate-100   dark:border-slate-700">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                      <div>
                        <CardTitle className="flex items-center gap-2 text-xl dark:text-white">
                          <DollarSign className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                          Payroll and Tax Settings
                        </CardTitle>

                        <CardDescription className="mt-1 dark:text-slate-400">
                          Configure payroll and tax-related settings
                        </CardDescription>
                       
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-6">
                    {renderSettingField("payroll", "custom_tax_settings", "Custom tax configuration", {
                      type: "switch",
                      description: "Enable custom tax rates for employees"
                    })}
                    {renderSettingField("payroll", "overtime_mode", "Overtime calculation mode", {
                      type: "select",
                      defaultValue: "weekly",
                      options: [
                        { value: "weekly", label: "Weekly" },
                        { value: "daily", label: "Daily" },
                      ],
                      description: "Choose whether overtime is calculated by week or by day."
                    })}
                    {selectedOvertimeMode === "daily" && renderSettingField("payroll", "daily_max_hours", "Max regular hours per day", {
                      type: "number",
                      defaultValue: 8,
                      min: 0,
                      max: 24,
                      description: "Hours above this daily limit are treated as overtime."
                    })}
                    {renderSettingField("payroll", "maximum_break", "Maximum break (minutes)", {
                      type: "number",
                      defaultValue: 60,
                      min: 0,
                      description: "Define the maximum break duration allowed for employees."
                    })}
              </CardContent>
            </Card>
          </TabsContent>

        <TabsContent value="scheduling" className="space-y-6 mt-6">
          <Card className="border-border/50 shadow-lg">
            <CardHeader className="flex flex-col space-y-1.5 p-6 border-b border-slate-100   dark:border-slate-700">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
              <CardTitle className="flex items-center gap-2 text-xl dark:text-white">
              <Calendar className="w-5 h-5 text-blue-600 dark:text-blue-400"  />
                Availability & Time Off
                </CardTitle>
                <CardDescription className="mt-1 dark:text-slate-400">Configure availability and leave request settings</CardDescription>
              </div>
            </div>
            </CardHeader>
              <CardContent className="space-y-4 pt-6">
                {/* {renderSettingField("scheduling", "allow_availability_updates", "Allow Employee Availability Updates", {
                  type: "switch",
                  description: "Let employees update their own availability"
                })} */}
                {renderSettingField("scheduling", "require_leave_approval", "Require Manager Approval for Leave", {
                  type: "switch",
                  description: "All leave requests must be approved by managers"
                })} 
                {renderSettingField("scheduling", "min_leave_notice_days", "Minimum Leave Notice (days)", {
                  type: "number",
                  description: "How far in advance leave must be requested"
                })}
              </CardContent>
            </Card>

          <Card className="border-border/50 shadow-lg">
            <CardHeader className="flex flex-col space-y-1.5 p-6 border-b border-slate-100   dark:border-slate-700">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
              <CardTitle className="flex items-center gap-2 text-xl dark:text-white">
              <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Employee Schedule Privacy
              </CardTitle>
              <CardDescription className="mt-1 dark:text-slate-400">Control what schedule information employees can access</CardDescription>
              </div>
            </div>
        
            </CardHeader>
              <CardContent className="space-y-4 pt-6">
                {renderSettingField("scheduling", "allowEmployeeViewOtherShifts", "Allow Employees to View Other Employee Shifts", {
                  type: "switch",
                  defaultValue: true,
                  description: "When enabled, employees can see all scheduled shifts in calendar view. When disabled, employees only see their own shifts."
                })}
                {renderSettingField("scheduling","allow_web_clock_in_out","Allow Web Clock-In / Clock-Out",
               {
                 type: "switch",
                 defaultValue: true,
                 description: "Allow or restrict employee web clock-in and clock-out"
                }   
              )}
              </CardContent>
            </Card>
          </TabsContent>

        <TabsContent value="notifications" className="space-y-6 mt-6">
          <Card className="border-border/50 shadow-lg">
            <CardHeader className="flex flex-col space-y-1.5 p-6 border-b border-slate-100   dark:border-slate-700">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
              <CardTitle className="flex items-center gap-2 text-xl dark:text-white">
              <Bell className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Email Notifications
              </CardTitle>
              <CardDescription className="mt-1 dark:text-slate-400">Configure automated email notifications</CardDescription>
              </div>
            </div>
            
            </CardHeader>
              <CardContent className="space-y-4 pt-6">
                {renderSettingField("notifications", "schedule_published", "Schedule Published Notifications", {
                  type: "switch",
                  description: "Notify when new schedules are published"
                })}
                {renderSettingField("notifications", "leave_request_alerts", "Leave Request Alerts", {
                  type: "switch",
                  description: "Notify managers of new leave requests"
                })}
                {renderSettingField("notifications", "shift_reminder_alerts", "Shift Reminder Alerts", {
                  type: "switch",
                  description: "Notify employees of upcoming shifts"
                })}
                {/* {renderSettingField("notifications", "payroll_alerts", "Payroll Processing Alerts", {
                  type: "switch",
                  description: "Notifications for payroll processing events"
                })} */}
              </CardContent>
            </Card>
          </TabsContent>

        <TabsContent value="appearance" className="space-y-6 mt-6">
          <Card className="border-border/50 shadow-lg">
            <CardHeader className="flex flex-col space-y-1.5 p-6 border-b border-slate-100   dark:border-slate-700">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
              <CardTitle className="flex items-center gap-2 text-xl dark:text-white">
              <Palette className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Theme & Display
              </CardTitle>
              <CardDescription className="mt-1 dark:text-slate-400">Customize the appearance of your workplace system</CardDescription>
              </div>
            </div>     
             
            </CardHeader>
              <CardContent className="space-y-4 pt-6">
                {renderSettingField("appearance", "theme", "Default Theme", {
                  type: "select",
                  defaultValue: "system",
                  options: [
                    { value: "light", label: "Light" },
                    { value: "dark", label: "Dark" },
                    { value: "system", label: "System" },
                  ],
                  description: "Default theme for new users"
                })}
                {/* {renderSettingField("appearance", "compact_view", "Compact View", {
                  type: "switch",
                  description: "Use compact layout to fit more information"
                })} */}
                {renderSettingField("appearance", "show_employee_photos", "Show Employee Photos", {
                  type: "switch",
                  description: "Display profile photos in schedules and employee lists"
                })}
              </CardContent>
            </Card>

          <Card className="border-border/50 shadow-lg">
            <CardHeader className="flex flex-col space-y-1.5 p-6 border-b border-slate-100   dark:border-slate-700">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
              <CardTitle className="flex items-center gap-2 text-xl dark:text-white">
              <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              Dashboard Configuration
              </CardTitle>
              <CardDescription className="mt-1 dark:text-slate-400">Customize the dashboard layout and widgets</CardDescription>
              </div>
            </div>
               
            </CardHeader>
              <CardContent className="space-y-4 pt-6">
                {renderSettingField("appearance", "dashboard_widget_stats", "Statistics Cards", {
                  type: "switch",
                  defaultValue: true,
                  description: "Show key metrics cards (staff, hours, costs)"
                })}
                {renderSettingField("appearance", "dashboard_widget_schedule", "Schedule Overview", {
                  type: "switch",
                  defaultValue: true,
                  description: "Show upcoming shifts and schedule timeline"
                })}
                {renderSettingField("appearance", "dashboard_widget_employeStatus", "Employee Status", {
                  type: "switch",
                  defaultValue: true,
                  description: "Show Employee's Attendance status"
                })}
                {/* {renderSettingField("scheduling","allow_web_clock_in_out","Allow Web Clock-In / Clock-Out",
               {
                 type: "switch",
                 defaultValue: true,
                 description: "Allow or restrict employee web clock-in and clock-out"
                }   
              )} */}

                {/* {renderSettingField("appearance", "", "System Notifications", {
                  type: "switch",
                  defaultValue: true,
                  description: "Show alerts and important notifications"
                })} */}
                {/* {renderSettingField("appearance", "dashboard_widget_quick_actions", "Quick Actions", {
                  type: "switch",
                  defaultValue: true,
                  description: "Show quick action buttons for common tasks"
                })} */}
                {renderSettingField("appearance", "dashboard_widget_recent_activity", "Recent Activity", {
                  type: "switch",
                  defaultValue: true,
                  description: "Show recent time entries and activities"
                })}
                {renderSettingField("appearance", "dashboard_widget_locationstatus", "Location Status", {
                  type: "switch",
                  defaultValue: true,
                  description: "Show latest location`s and shift and staff Information"
                })}
                {/* {renderSettingField("appearance", "dashb0oard_widget_compliance", "Compliance Status", {
                  type: "switch",
                  defaultValue: true,
                  description: "Show compliance alerts and status indicators"
                })}  */}
               {/* {renderSettingField("appearance", "show_weekend_in_schedule", "Show Weekends in Schedule", {
                  type: "switch",
                  description: "Include Saturday and Sunday in schedule views"
                })} */}
              </CardContent>
            </Card>
          </TabsContent>
            </Tabs>
          </div>
        </main>
      </div>
      <MobileNav />
    </div>
  );
}
