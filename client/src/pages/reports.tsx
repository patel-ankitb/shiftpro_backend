import React, { useState } from "react";
import { Link, useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DatePicker } from '@/components/ui/date-picker';
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  TrendingUp,
  DollarSign,
  Clock,
  Users,
  Calendar,
  FileSpreadsheet,
  Shield,
  BarChart,
  Download,
  Filter,
  RefreshCw,
  X,
  User,
  Search
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/data-table";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import Sidebar from "@/components/layout/sidebar";
import MobileNav from "@/components/layout/mobile-nav";
import { convertDatesWithTimeZone } from "@/utils";
import { useAuth } from "@/hooks/use-auth";
import moment from "moment-timezone";


export function ReportsPage() {
  const { user } = useAuth()
  console.log(user, "user")
  const [, setLocation] = useLocation();
  const [activeTab, setActiveTab] = useState("payroll");
  const [dateRange, setDateRange] = useState({
    startDate: null,
    endDate: null,
  });
  console.log(dateRange, "dateRange")
  const [filters, setFilters] = useState({
    employeeId: "all",
    locationId: "all",
    leaveType: "all",
    status: "all"
  });

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  console.log(isDialogOpen, "isDialogOpen")
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [employeeDetailedData, setEmployeeDetailedData] = useState<any>(null);
  const [employeeDetailLoading, setEmployeeDetailLoading] = useState(false);
  console.log(employeeDetailedData, "employeeDetailedData")
  const { toast } = useToast();
  const timeZone = user?.workPlaceTz || "Australia/Melbourne";
  // Fetch employees for filter dropdown
  const { data: employees } = useQuery({
    queryKey: ['/api/employees'],
  });

  // Fetch locations for filter dropdown
  const { data: locations } = useQuery({
    queryKey: ['/api/locations'],
  });

  const hasActiveFilters = dateRange.endDate || dateRange.startDate || filters.employeeId !== "all" || filters.locationId !== "all"


  const {
    data: payrollSummary,
    isLoading: payrollLoading,
    refetch: refetchPayroll,
  } = useQuery({
    queryKey: ["/api/reports/payroll/summary", dateRange, filters, user?.workplaceId],
    queryFn: async () => {
      const res = await fetch("/api/reports/payroll/summary", {
        method: "POST", // or GET depending on your API
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dateRange: {
            startDate: moment
              .tz(
                moment(dateRange.startDate).format("YYYY-MM-DDTHH:mm:ss"),
                timeZone
              )
              .utc()
              .toDate(),
            endDate: moment
              .tz(
                moment(dateRange.endDate).endOf("day").format("YYYY-MM-DDTHH:mm:ss"),
                timeZone
              )
              .utc()
              .toDate(),
          },
          filters,
          workplaceId: user?.workplaceId,
        }),
      });
      if (!res.ok) throw new Error("Failed to fetch payroll summary");
      return res.json();
    },
    enabled: activeTab === "payroll" && !!(user?.workplaceId),
  });


  const {
    data: attendanceSummary,
    isLoading: attendanceLoading,
    refetch: refetchAttendance,
  } = useQuery({
    queryKey: [
      "/api/reports/attendance/summary",
      dateRange,
      filters,
      user?.workplaceId,
    ],
    queryFn: async () => {
      const res = await fetch("/api/reports/attendance/summary", {
        method: "POST", // or GET depending on your API
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dateRange: {
            startDate: moment
              .tz(
                moment(dateRange.startDate).format("YYYY-MM-DDTHH:mm:ss"),
                timeZone
              )
              .utc()
              .toDate(),
            endDate: moment
              .tz(
                moment(dateRange.endDate).endOf("day").format("YYYY-MM-DDTHH:mm:ss"),
                timeZone
              )
              .utc()
              .toDate(),
          },
          filters,
          workplaceId: user?.workplaceId,
        }),
      });
      if (!res.ok) throw new Error("Failed to fetch attendance summary");
      return res.json();
    },
    enabled: activeTab === "attendance" && !!user?.workplaceId,
  });


  const {
    data: leaveSummary,
    isLoading: leaveLoading,
    refetch: refetchLeave,
  } = useQuery({
    queryKey: [
      "/api/reports/leave/summary",
      dateRange,
      filters,
      user?.workplaceId,
    ],
    queryFn: async () => {
      const res = await fetch("/api/reports/leave/summary", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dateRange: {
            startDate: dateRange?.startDate
              ? moment
                .tz(
                  moment(dateRange.startDate).format("YYYY-MM-DDTHH:mm:ss"),
                  timeZone
                )
                .utc()
                .toDate()
              : null,
            endDate: dateRange?.endDate
              ? moment
                .tz(
                  moment(dateRange.endDate).endOf("day").format("YYYY-MM-DDTHH:mm:ss"),
                  timeZone
                )
                .utc()
                .toDate()
              : null,
          },
          filters,
          workplaceId: user?.workplaceId,
        }),
      });
      if (!res.ok) throw new Error("Failed to fetch leave summary");
      return res.json();
    },
    enabled: activeTab === "leave" && !!user?.workplaceId,
  });


  const { data: complianceAudit, isLoading: complianceLoading, refetch: refetchCompliance } = useQuery({
    queryKey: ['/api/reports/compliance/audit', dateRange],
    enabled: activeTab === 'compliance',
  });

  // Export mutation
  const exportMutation = useMutation({
    mutationFn: async (data: { reportType: string; format: string; filters: any, workplaceId }) => {
      const response = await fetch('/api/reports/export', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-ID': localStorage.getItem('userId') || '',
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error('Export failed');
      }

      return await response.text();
    },
    onSuccess: (csvData, variables) => {
      // Create and trigger download
      const blob = new Blob([csvData], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${variables.reportType}-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast({
        title: "Export Successful",
        description: "Your report has been downloaded.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Export Failed",
        description: error.message || "Failed to export report",
        variant: "destructive",
      });
    },
  });

  const handleExport = (reportType: string) => {
    exportMutation.mutate({
      reportType,
      format: 'csv',
      filters: {
        startDate: dateRange.startDate ? dateRange.startDate.toISOString() : null,
        endDate: dateRange.endDate ? dateRange.endDate.toISOString() : null,
        employeeId: filters.employeeId === "all" ? undefined : filters.employeeId,
        locationId: filters.locationId === "all" ? undefined : filters.locationId,
        leaveType: filters.leaveType === "all" ? undefined : filters.leaveType,
        status: filters.status === "all" ? undefined : filters.status,
        workplaceId: user?.workplaceId
      }
    });
  };

  const clearFilter = () => {
    setDateRange({
      startDate: null,
      endDate: null,
    })

    setFilters({
      employeeId: "all",
      locationId: "all",
      leaveType: "all",
      status: "all"
    })
  }

  const handleRefresh = () => {
    switch (activeTab) {
      case 'payroll':
        refetchPayroll();
        break;
      case 'attendance':
        refetchAttendance();
        break;
      case 'leave':
        refetchLeave();
        break;
      case 'compliance':
        refetchCompliance();
        break;
    }
  };

  const handleRowClick = async (employee: any) => {
    setSelectedEmployee(employee);
    setIsDialogOpen(true);

    // Fetch employee detailed data
    setEmployeeDetailLoading(true);
    try {
      const res = await fetch("/api/reports/employee-detailed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dateRange: {
            startDate: employee.payPeriodStart
              ? moment.utc(employee.payPeriodStart).toDate()
              : null,
            endDate: employee.payPeriodEnd
              ? moment.utc(employee.payPeriodEnd).toDate()
              : null,
          },
          filters: {
            employeeId: employee.employeeId,
            locationId: undefined,
            facility: undefined,
            dataType: "timeEntries",
            periodId: employee.periodId, // Pass periodId to backend
          },
          workplaceId: user?.workplaceId,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        console.log(data, "data");
        // Always set the data - the dialog will handle the display logic
        setEmployeeDetailedData(data);
        // Always set loading to false on success
        setEmployeeDetailLoading(false);
      } else {
        throw new Error("Failed to fetch employee detailed data");
      }
    } catch (error) {
      // Only show error if dialog is still open
      if (isDialogOpen) {
        toast({
          title: "Error",
          description: "Failed to load employee detailed data",
          variant: "destructive"
        });
      }
    } finally {
      // Only update loading state if dialog is still open
      if (isDialogOpen) {
        setEmployeeDetailLoading(false);
      }
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-AU', {
      style: 'currency',
      currency: 'AUD'
    }).format(amount || 0);
  };

  const PayrollDetailDialog = () => {
    if (!selectedEmployee) return null;

    const handleClose = () => {
      setIsDialogOpen(false);
      // Reset data after a short delay to prevent flicker
      setTimeout(() => {
        setEmployeeDetailedData(null);
        setEmployeeDetailLoading(false);
      }, 100);
    };

    return (
      <Dialog open={isDialogOpen} onOpenChange={(open) => !open && handleClose()}>
        <DialogContent className="max-w-4xl max-h-[85vh] overflow-hidden flex flex-col">
          <DialogHeader className="flex-shrink-0 pb-4 border-b pr-8">
            <DialogTitle className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center flex-shrink-0">
                  <User className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                </div>
                <div className="min-w-0">
                  <h3 className="text-lg font-semibold truncate">{selectedEmployee.employeeName}</h3>
                  <p className="text-xs text-muted-foreground">
                    {selectedEmployee.payPeriodStart ?
                      moment(selectedEmployee.payPeriodStart).format('MMM D') :
                      'N/A'
                    } - {selectedEmployee.payPeriodEnd ?
                      moment(selectedEmployee.payPeriodEnd).format('MMM D, YYYY') :
                      'N/A'
                    }
                  </p>
                </div>
              </div>
              <div className="text-right flex-shrink-0">
                <div className="text-xs text-muted-foreground">Gross Pay</div>
                <div className="text-lg font-bold text-green-600 dark:text-green-400">
                  {employeeDetailedData?.employees?.[0]?.officialGrossPay && employeeDetailedData.employees[0].officialGrossPay > 0
                    ? formatCurrency(employeeDetailedData.employees[0].officialGrossPay)
                    : formatCurrency(selectedEmployee.grossPay)}
                </div>
              </div>
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto min-h-0">
            {employeeDetailLoading ? (
              <div className="flex items-center justify-center h-[400px]">
                <div className="flex items-center space-x-2">
                  <RefreshCw className="h-5 w-5 animate-spin" />
                  <span className="text-sm text-muted-foreground">Loading details...</span>
                </div>
              </div>
            ) : employeeDetailedData && employeeDetailedData.employees && employeeDetailedData.employees.length > 0 ? (
              <div className="space-y-3 p-1">
                {employeeDetailedData.employees[0]?.shifts?.map((shift: any, index: number) => (
                  <div
                    key={shift.id}
                    className="border rounded-lg p-4 hover:shadow-md transition-shadow bg-card"
                  >
                    {/* Shift Header */}
                    <div className="flex items-center justify-between mb-3 pb-3 border-b">
                      <div className="flex items-center gap-3">
                        <div className="text-center min-w-[60px]">
                          <div className="text-xs font-medium text-muted-foreground">{shift.day}</div>
                          <div className="text-sm font-semibold">
                            {moment(shift.date).format("MMM D")}
                          </div>
                        </div>
                        <div className="h-10 w-px bg-border"></div>
                        <div>
                          <div className="text-xs text-muted-foreground mb-1">Shift Time</div>
                          <div className="text-sm font-medium">
                            {moment.utc(shift.startTime).tz(timeZone).format("h:mm A")} - {moment.utc(shift.finishTime).tz(timeZone).format("h:mm A")}
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold text-green-600 dark:text-green-400">
                          {formatCurrency(shift.cost)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {shift.hours ? shift.hours.toFixed(2) : '0.00'} hours
                        </div>
                      </div>
                    </div>

                    {/* Shift Details Grid */}
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Department</div>
                        <div className="font-medium truncate" title={shift.facility}>
                          {shift.facility}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Break</div>
                        <div className="font-medium">{shift.breakDuration} min</div>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Rate Type</div>
                        <Badge variant="outline" className="text-xs">
                          {shift.rateType}
                        </Badge>
                      </div>
                      <div>
                        <div className="text-xs text-muted-foreground mb-1">Rate</div>
                        <div className="font-medium">
                          {(() => {
                            if (shift.breakdown && shift.breakdown.length > 0) {
                              const regularItem = shift.breakdown.find((b: any) => b.type === 'regular');
                              if (regularItem) {
                                return formatCurrency(regularItem.rate);
                              } else {
                                const firstNonZeroRate = shift.breakdown.find((b: any) => b.rate > 0);
                                return firstNonZeroRate ? formatCurrency(firstNonZeroRate.rate) : formatCurrency(0);
                              }
                            }
                            return shift.rateType === 'Daily' ? formatCurrency(shift.dayRate) :
                              shift.rateType === 'Salary' ? formatCurrency(shift.salary) :
                                formatCurrency(shift.originalHourlyRate);
                          })()}
                        </div>
                      </div>
                    </div>

                    {/* Breakdown Section */}
                    {shift.breakdown && shift.breakdown.length > 0 && shift.breakdown.some((item: any) => item.type !== 'regular') && (
                      <div className="mt-3 pt-3 border-t bg-blue-50/50 dark:bg-blue-900/10 -mx-4 -mb-4 px-4 py-3 rounded-b-lg">
                        <div className="text-xs font-semibold text-blue-700 dark:text-blue-300 mb-2">
                          Rate Breakdown
                        </div>
                        <div className="space-y-1.5">
                          {shift.breakdown.map((item: any, idx: number) => (
                            item.type !== 'regular' && (
                              <div key={idx} className="flex justify-between items-center text-xs">
                                <span className="text-muted-foreground">
                                  {item.description} ({item.hours ? item.hours.toFixed(2) : '0.00'}h @ {formatCurrency(item.rate)}/h)
                                </span>
                                <span className="font-semibold">
                                  {formatCurrency(item.amount)}
                                </span>
                              </div>
                            )
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-[400px]">
                <div className="text-center">
                  <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                    <Search className="h-5 w-5 text-muted-foreground" />
                  </div>
                  <p className="text-sm text-muted-foreground">No detailed data available</p>
                </div>
              </div>
            )}
          </div>

          {/* Summary Footer */}
          {employeeDetailedData && employeeDetailedData.employees?.length > 0 && (
            <div className="flex-shrink-0 border-t pt-4 mt-4">
              {employeeDetailedData.employees[0].officialGrossPay && employeeDetailedData.employees[0].officialGrossPay > 0 ? (
                <div className="grid grid-cols-4 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                      {employeeDetailedData.employees[0].officialRegularHours ? employeeDetailedData.employees[0].officialRegularHours.toFixed(2) : '0.00'}
                    </div>
                    <div className="text-xs text-muted-foreground">Regular Hours</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                      {employeeDetailedData.employees[0].officialOvertimeHours ? employeeDetailedData.employees[0].officialOvertimeHours.toFixed(2) : '0.00'}
                    </div>
                    <div className="text-xs text-muted-foreground">Overtime Hours</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                      {formatCurrency(employeeDetailedData.employees[0].officialGrossPay || 0)}
                    </div>
                    <div className="text-xs text-muted-foreground">Gross Pay</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                      {formatCurrency(employeeDetailedData.employees[0].officialNetPay || 0)}
                    </div>
                    <div className="text-xs text-muted-foreground">Net Pay</div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                      {employeeDetailedData.employees[0].totalShifts || 0}
                    </div>
                    <div className="text-xs text-muted-foreground">Shifts</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                      {employeeDetailedData.employees[0].totalHours ? employeeDetailedData.employees[0].totalHours.toFixed(2) : '0.00'}
                    </div>
                    <div className="text-xs text-muted-foreground">Hours</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                      {formatCurrency(employeeDetailedData.employees[0].totalCost || 0)}
                    </div>
                    <div className="text-xs text-muted-foreground">Total</div>
                  </div>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    );
  };

  const reportTabs = [
    {
      id: 'payroll',
      label: 'Payroll',
      icon: DollarSign,
      description: 'Payroll summaries, detailed breakdowns, and cost analysis'
    },
    {
      id: 'attendance',
      label: 'Time & Attendance',
      icon: Clock,
      description: 'Attendance summaries, timesheets, and overtime analysis'
    },
    {
      id: 'leave',
      label: 'Leave Management',
      icon: Calendar,
      description: 'Leave requests, balances, and usage reports'
    },
    // {
    //   id: 'compliance',
    //   label: 'Compliance & Audit',
    //   icon: Shield,
    //   description: 'Fair Work compliance and audit trail reports'
    // }
  ];

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);

    // Reset filters
    setFilters({
      employeeId: "all",
      locationId: "all",
      leaveType: "all",
      status: "all"
    });

    // Reset date range
    setDateRange({
      startDate: null,
      endDate: null
    });
  };

  // Column definitions for each report type
  const payrollColumns = [
    { key: 'employeeName', header: 'Employee' },
    { key: 'grossPay', header: 'Gross Pay', format: 'currency' as const },
    { key: 'netPay', header: 'Net Pay', format: 'currency' as const },
    { key: 'regularHours', header: 'Regular Hours', format: 'number' as const },
    { key: 'payPeriodStart', header: 'Period Start', format: 'date' as const },
    { key: 'payPeriodEnd', header: 'Period End', format: 'date' as const },
    { key: 'createdAt', header: 'created At', format: 'date' as const }
  ];

  const attendanceColumns = [
    { key: 'employeeName', header: 'Employee' },
    { key: 'date', header: 'Date', format: 'date' as const },
    { key: 'clockIn', header: 'Clock In', format: 'time' as const },
    { key: 'clockOut', header: 'Clock Out', format: 'time' as const },
    { key: 'totalHours', header: 'Total Hours', format: 'number' as const },
    // { key: 'overtimeHours', header: 'Overtime', format: 'number' as const },
    { key: 'status', header: 'Status' },
    { key: 'createdAt', header: 'Created At', format: 'date' as const },
  ];

  const leaveColumns = [
    { key: 'employeeName', header: 'Employee' },
    { key: 'leaveType', header: 'Type' },
    { key: 'startDate', header: 'Start Date', format: 'date' as const },
    { key: 'endDate', header: 'End Date', format: 'date' as const },
    { key: 'totalDays', header: 'Days', format: 'number' as const },
    { key: 'status', header: 'Status' },
    { key: 'createdAt', header: 'Applied On', format: 'date' as const }
  ];

  const complianceColumns = [
    { key: 'employeeName', header: 'Employee' },
    { key: 'department', header: 'Department' },
    { key: 'breakCompliance', header: 'Break Compliance %', format: 'percentage' as const },
    { key: 'overtimeCompliance', header: 'Overtime Compliance %', format: 'percentage' as const },
    { key: 'overallCompliance', header: 'Overall Score %', format: 'percentage' as const }
  ];

  return (
    <div className="flex h-screen">
      {/* <Sidebar /> */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <MobileNav />

        <header className="bg-card shadow-sm border-b border-border px-6 pt-4 pb-2">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Reports</h1>
              <p className="text-sm text-muted-foreground">
                Comprehensive reporting and analytics for your workforce data
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" onClick={handleRefresh}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
              <Button
                variant="outline"
                type="button"
                onClick={() => setLocation("/reports/employee-detailed")}
              >
                <User className="h-4 w-4 mr-2" />
                Employee Detailed Report
              </Button>
            </div>
          </div>
        </header>
        <main className="flex-1 overflow-y-auto p-6">
          <div className="space-y-6">


            {/* Filters Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Filter className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                  Filters & Search
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label>Start Date</Label>
                    <DatePicker
                      date={dateRange.startDate}
                      onDateChange={(date) => date && setDateRange(prev => ({ ...prev, startDate: date }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>End Date</Label>
                    <DatePicker
                      date={dateRange.endDate}
                      onDateChange={(date) => date && setDateRange(prev => ({ ...prev, endDate: date }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Employee</Label>
                    <Select value={filters.employeeId} onValueChange={(value) => setFilters(prev => ({ ...prev, employeeId: value }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="All employees" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All employees</SelectItem>
                        {employees && Array.isArray(employees) ? employees.map((emp: any) => (
                          <SelectItem key={emp.id} value={emp.id.toString()}>
                            {emp.firstName} {emp.lastName}
                          </SelectItem>
                        )) : null}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Location</Label>
                    <Select value={filters.locationId} onValueChange={(value) => setFilters(prev => ({ ...prev, locationId: value }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="All locations" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All locations</SelectItem>
                        {locations && Array.isArray(locations) ? locations.map((loc: any) => (
                          <SelectItem key={loc.id} value={loc.id.toString()}>
                            {loc.name}
                          </SelectItem>
                        )) : null}
                      </SelectContent>
                    </Select>
                  </div>


                </div>
                {hasActiveFilters && (
                  <div className="mt-4 flex items-center justify-between p-3 bg-blue-50 border border-blue-200 rounded-lg dark:bg-blue-900/30 dark:border-blue-800">
                    <span className="text-sm text-blue-700 font-medium dark:text-blue-300">
                      {/* {filteredEmployees.length} employee{filteredEmployees.length !== 1 ? 's' : ''} found */}
                    </span>
                    <Button
                      variant="outline"
                      onClick={() => clearFilter()}
                      className="flex items-center gap-2 border-blue-300 text-blue-700 hover:bg-blue-100 dark:border-blue-600 dark:text-blue-300 dark:hover:bg-blue-800"
                    >
                      <X className="h-4 w-4" />
                      Clear Filters
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Reports Tabs */}
            <Tabs value={activeTab} onValueChange={handleTabChange} className="space-y-6">
              <TabsList className="grid w-full grid-cols-3">
                {reportTabs.map((tab) => (
                  <TabsTrigger key={tab.id} value={tab.id} className="flex items-center gap-2">
                    <tab.icon className="h-4 w-4" />
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>

              {/* Payroll Reports */}
              <TabsContent value="payroll" className="space-y-4">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle>Payroll Summary Report</CardTitle>
                        <CardDescription>
                          Overview of payroll data including gross pay,
                          deductions, and hours
                        </CardDescription>
                      </div>
                      <Button
                        onClick={() => handleExport("payroll-summary")}
                        disabled={exportMutation.isPending}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Export CSV
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>

                    <DataTable
                      columns={payrollColumns}
                      data={
                        Array.isArray(payrollSummary)
                          ? convertDatesWithTimeZone(payrollSummary, timeZone)
                          : []
                      }
                      searchable={true}
                      searchPlaceholder="Search employees..."
                      timeZone={timeZone}
                      isLoading={payrollLoading}
                      onRowClick={handleRowClick}
                      rowClassName="cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800"
                    />

                  </CardContent>
                </Card>
              </TabsContent>

              {/* Time & Attendance Reports */}
              <TabsContent value="attendance" className="space-y-4">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle>Attendance Summary Report</CardTitle>
                        <CardDescription>
                          Daily attendance records, hours worked, and overtime
                          analysis
                        </CardDescription>
                      </div>
                      <Button
                        onClick={() => handleExport("attendance-summary")}
                        disabled={exportMutation.isPending}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Export CSV
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>

                    <DataTable
                      columns={attendanceColumns}
                      data={
                        Array.isArray(attendanceSummary)
                          ? convertDatesWithTimeZone(
                            attendanceSummary,
                            timeZone
                          )
                          : []
                      }
                      searchable={true}
                      searchPlaceholder="Search attendance records..."
                      timeZone={timeZone}
                      isLoading={attendanceLoading}
                    />

                  </CardContent>
                </Card>
              </TabsContent>

              {/* Leave Management Reports */}
              <TabsContent value="leave" className="space-y-4">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle>Leave Summary Report</CardTitle>
                        <CardDescription>
                          Leave requests, approvals, and usage patterns
                        </CardDescription>
                      </div>
                      <Button
                        onClick={() => handleExport("leave-summary")}
                        disabled={exportMutation.isPending}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Export CSV
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>

                    <DataTable
                      columns={leaveColumns}
                      data={Array.isArray(leaveSummary) ? leaveSummary : []}
                      searchable={true}
                      searchPlaceholder="Search leave records..."
                      timeZone={timeZone}
                      isLoading={leaveLoading}
                    />

                  </CardContent>
                </Card>
              </TabsContent>

              {/* Compliance & Audit Reports */}
              <TabsContent value="compliance" className="space-y-4">
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle>Compliance Audit Report</CardTitle>
                        <CardDescription>
                          Fair Work compliance metrics and audit trail
                        </CardDescription>
                      </div>
                      <Button
                        onClick={() => handleExport("compliance-audit")}
                        disabled={exportMutation.isPending}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Export CSV
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {complianceLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <RefreshCw className="h-6 w-6 animate-spin" />
                      </div>
                    ) : (
                      <DataTable
                        columns={complianceColumns}
                        data={
                          Array.isArray(complianceAudit) ? complianceAudit : []
                        }
                        searchable={true}
                        searchPlaceholder="Search compliance records..."
                        timeZone={timeZone}
                      />
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </main>
      </div>

      {/* Payroll Detail Dialog */}
      <PayrollDetailDialog />
    </div>
  );
}
