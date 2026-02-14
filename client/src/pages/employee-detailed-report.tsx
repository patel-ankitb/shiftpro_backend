import React, { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DatePicker } from '@/components/ui/date-picker';
import { DateRangePicker } from '@/components/ui/date-range-picker';
import { UserAvatar } from '@/components/ui/user-avatar';
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import {
  Download,
  Filter,
  RefreshCw,
  X,
  User,
  Calendar,
  Clock,
  DollarSign,
  Building,
  FileText,
  ChevronDown
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import Sidebar from "@/components/layout/sidebar";
import MobileNav from "@/components/layout/mobile-nav";
import { useAuth } from "@/hooks/use-auth";
import moment from "moment-timezone";

interface EmployeeShift {
  id: string;
  employeeId: number;
  employeeName: string;
  date: string;
  day: string;
  startTime: string;
  finishTime: string;
  breakDuration: number;
  facility: string;
  hourlyRate: number;
  originalHourlyRate: number;
  dayRate: number;
  salary: number;
  overtimeRate: number;
  holidayRate: number;
  rateType: string;
  rateMultiplier: number;
  hours: number;
  cost: number;
  breakdown?: {
    type: string;
    hours: number;
    rate: number;
    amount: number;
    description: string;
  }[];
}

interface EmployeeSummary {
  employeeId: number;
  employeeName: string;
  totalShifts: number;
  totalHours: number;
  totalCost: number;
  shifts: EmployeeShift[];
  // Official payroll record data
  officialGrossPay?: number;
  officialNetPay?: number;
  officialRegularHours?: number;
  officialOvertimeHours?: number;
  officialTaxDeductions?: number;
}

interface ReportData {
  employees: EmployeeSummary[];
  grandTotal: {
    totalShifts: number;
    totalHours: number;
    totalCost: number;
  };
}

export function EmployeeDetailedReportPage() {
  const { user } = useAuth();
  const timezone = (user as any)?.workPlaceTz || "Australia/Melbourne";

  const [dateRange, setDateRange] = useState({
    startDate: moment().tz(timezone).startOf('week').toDate(),
    endDate: moment().tz(timezone).endOf('week').toDate(),
  });
  const [filters, setFilters] = useState({
    employeeId: "all",
    locationId: "all",
    facility: "all",
    dataType: "shifts"
  });
  const [showProfilePhoto, setShowProfilePhoto] = useState(true);

  const { toast } = useToast();

  // Fetch employees for filter dropdown and profile photos
  const { data: employees } = useQuery({
    queryKey: ['/api/employees'],
  });

  // Create a mapping of employee ID to profile photo
  const employeeProfileMap = React.useMemo(() => {
    if (!employees || !Array.isArray(employees)) return {};
    return (employees as any[]).reduce((acc, emp) => {
      acc[emp.id] = emp.profilePhoto || "";
      return acc;
    }, {} as Record<number, string>);
  }, [employees]);

  // Fetch locations for filter dropdown
  const { data: locations } = useQuery({
    queryKey: ['/api/locations'],
  });

  const hasActiveFilters = dateRange.endDate || dateRange.startDate ||
    filters.employeeId !== "all" || filters.locationId !== "all" ||
    filters.facility !== "all" || filters.dataType !== "shifts";

  // Fetch employee detailed report data
  const {
    data: reportData,
    isLoading: reportLoading,
    refetch: refetchReport,
  } = useQuery({
    queryKey: ["/api/reports/employee-detailed", dateRange, filters, user?.workplaceId],
    queryFn: async () => {
      const res = await fetch("/api/reports/employee-detailed", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dateRange: {
            startDate: dateRange.startDate
              ? moment
                .tz(
                  moment(dateRange.startDate).format("YYYY-MM-DDTHH:mm:ss"),
                  timezone
                )
                .utc()
                .toDate()
              : null,
            endDate: dateRange.endDate
              ? moment
                .tz(
                  moment(dateRange.endDate).endOf("day").format("YYYY-MM-DDTHH:mm:ss"),
                  timezone
                )
                .utc()
                .toDate()
              : null,
          },
          filters: {
            employeeId: filters.employeeId !== "all" ? filters.employeeId : undefined,
            locationId: filters.locationId !== "all" ? filters.locationId : undefined,
            facility: filters.facility !== "all" ? filters.facility : undefined,
            dataType: filters.dataType,
          },
          workplaceId: user?.workplaceId,
        }),
      });
      if (!res.ok) throw new Error("Failed to fetch employee detailed report");
      return res.json() as Promise<ReportData>;
    },
    enabled: !!user?.workplaceId,
  });

  // Export mutation
  const exportMutation = useMutation({
    mutationFn: async (data: { reportType: string; format: string; filters: any; workplaceId: any }) => {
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
      a.download = `employee-detailed-report-${new Date().toISOString().split('T')[0]}.csv`;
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

  const handleExport = () => {
    exportMutation.mutate({
      reportType: 'employee-detailed',
      format: 'csv',
      filters: {
        startDate: dateRange.startDate ? dateRange.startDate.toISOString() : undefined,
        endDate: dateRange.endDate ? dateRange.endDate.toISOString() : undefined,
        employeeId: filters.employeeId === "all" ? undefined : filters.employeeId,
        locationId: filters.locationId === "all" ? undefined : filters.locationId,
        facility: filters.facility === "all" ? undefined : filters.facility,
        dataType: filters.dataType === "shifts" ? undefined : filters.dataType,
        workplaceId: user?.workplaceId
      },
      workplaceId: user?.workplaceId
    });
  };

  const clearFilters = () => {
    setDateRange({
      startDate: moment().tz(timezone).startOf('week').toDate(),
      endDate: moment().tz(timezone).endOf('week').toDate(),
    });
    setFilters({
      employeeId: "all",
      locationId: "all",
      facility: "all",
      dataType: "shifts"
    });
  };

  const handleRefresh = () => {
    refetchReport();
  };

  const formatCurrency = (amount: number) => {
    if (amount === undefined || amount === null || isNaN(amount)) {
      return '$0.00';
    }
    return new Intl.NumberFormat('en-AU', {
      style: 'currency',
      currency: 'AUD'
    }).format(amount);
  };

  const formatHours = (hours: number | undefined | null) => {
    if (hours === undefined || hours === null || isNaN(hours)) {
      return '0.00';
    }
    return hours.toFixed(2);
  };

  const getDayName = (date: Date) => {
    return moment(date).format('dddd');
  };

  return (
    <div className="flex h-screen  overflow-hidden">
      <div className="flex-1 flex flex-col overflow-hidden">
        <MobileNav />

        <header className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 sticky top-0 z-30">
          <div className="px-6 py-3">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Employee Detailed Report</h1>
                <p className="text-sm text-muted-foreground dark:text-gray-400">Comprehensive breakdown of employee shifts and hours</p>
              </div>

            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 overflow-hidden">
          <div className="h-full w-full space-y-6">
            {/* Report Content */}
            <div className="flex flex-col lg:flex-row gap-4 lg:gap-6 items-start h-full w-full min-w-0">
              {/* Left Side - Controls + Grand Total Summary */}
              <div className="w-full lg:w-80 flex flex-col gap-4 flex-shrink-0 overflow-y-auto max-h-full">
                {/* Filters Card */}
                <Card className="border border-gray-200 dark:border-gray-700">
                  <CardHeader className="bg-gray-50 dark:bg-gray-700 pb-3">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-base text-gray-900 dark:text-white">Filters</CardTitle>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={handleRefresh}
                        className="h-8 w-8 p-0 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
                        disabled={reportLoading}
                      >
                        <RefreshCw className={`h-4 w-4 ${reportLoading ? 'animate-spin' : ''}`} />
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3 p-4">
                    {/* Date Range Filter */}
                    <div className="flex items-center space-x-2 bg-white dark:bg-gray-800 px-3 py-2 rounded-md border border-gray-300 dark:border-gray-600 h-10">
                      <button
                        type="button"
                        onClick={() => setDateRange(prev => ({
                          ...prev,
                          startDate: moment(prev.startDate).subtract(7, 'days').toDate(),
                          endDate: moment(prev.endDate).subtract(7, 'days').toDate()
                        }))}
                        className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                      >
                        <svg className="w-4 h-4 text-gray-600 dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                        </svg>
                      </button>

                      <DateRangePicker
                        value={dateRange}
                        onChange={(range) => {
                          if (range.startDate || range.endDate) {
                            setDateRange({
                              startDate: range.startDate || moment().tz(timezone).startOf('week').toDate(),
                              endDate: range.endDate || moment().tz(timezone).endOf('week').toDate()
                            });
                          }
                        }}
                        placeholder="Select date range"
                        className="min-w-48 border-0 bg-transparent p-0 shadow-none text-sm font-medium hover:text-current hover:bg-transparent h-full"
                      />

                      <button
                        type="button"
                        onClick={() => setDateRange(prev => ({
                          ...prev,
                          startDate: moment(prev.startDate).add(7, 'days').toDate(),
                          endDate: moment(prev.endDate).add(7, 'days').toDate()
                        }))}
                        className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded transition-colors"
                      >
                        <svg className="w-4 h-4 text-gray-600 dark:text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </button>
                    </div>

                    {/* Data Type Dropdown */}
                    <Select value={filters.dataType} onValueChange={(value) => setFilters(prev => ({ ...prev, dataType: value }))}>
                      <SelectTrigger className="w-full h-10 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md px-4 text-sm">
                        <SelectValue placeholder="Data Type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="shifts">Shifts</SelectItem>
                        <SelectItem value="timeEntries">Time Entries</SelectItem>
                      </SelectContent>
                    </Select>

                    {/* Employee Dropdown */}
                    <Select value={filters.employeeId} onValueChange={(value) => setFilters(prev => ({ ...prev, employeeId: value }))}>
                      <SelectTrigger className="w-full h-10 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md px-4 text-sm">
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

                    {/* Location Dropdown */}
                    <Select value={filters.locationId} onValueChange={(value) => setFilters(prev => ({ ...prev, locationId: value }))}>
                      <SelectTrigger className="w-full h-10 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-md px-4 text-sm">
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

                    {/* Action Buttons */}
                    <div className="flex gap-2 pt-2">
                      {/* Clear Button */}
                      {hasActiveFilters && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={clearFilters}
                          className="h-10 px-4 text-sm whitespace-nowrap border-gray-300 dark:border-gray-600 rounded-md hover:bg-blue-500 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white transition-colors"
                        >
                          <X className="h-4 w-4 mr-2" />
                          Reset
                        </Button>
                      )}

                      {/* Download Dropdown */}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-10 px-4 text-sm whitespace-nowrap border-gray-300 dark:border-gray-600 rounded-md hover:bg-blue-500 hover:text-white dark:hover:bg-blue-600 dark:hover:text-white transition-colors"
                            disabled={reportLoading || !reportData?.employees?.length}
                          >
                            <Download className="h-4 w-4 mr-2" />
                            Download
                            <ChevronDown className="h-4 w-4 ml-2" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={handleExport}>
                            <Download className="h-4 w-4 mr-2" />
                            Export as CSV
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => {
                            // Create a new window with only the table content for printing
                            const printWindow = window.open('', '_blank');
                            if (printWindow) {
                              // Helper to format currency without symbol
                              const formatCurrencyNoSymbol = (amount: number) => {
                                if (amount === undefined || amount === null || isNaN(amount)) {
                                  return '0.00';
                                }
                                return amount.toFixed(2);
                              };

                              let content = `
                                <html>
                                  <head>
                                    <title>Employee Detailed Report</title>
                                    <style>
                                      body { font-family: Arial, sans-serif; margin: 20px; font-size: 12px; }
                                      h1 { text-align: center; margin-bottom: 20px; }
                                      .employee-section { margin-bottom: 30px; page-break-inside: avoid; }
                                      .employee-header { background-color: #f0f0f0; padding: 10px; font-weight: bold; border: 1px solid #ddd; border-bottom: none; }
                                      table { width: 100%; border-collapse: collapse; margin-bottom: 10px; }
                                      th, td { border: 1px solid #ddd; padding: 6px; text-align: left; }
                                      th { background-color: #f9f9f9; font-weight: bold; }
                                      .text-right { text-align: right; }
                                      .total-row { background-color: #f5f5f5; font-weight: bold; }
                                      @media print { 
                                        body { margin: 0; }
                                        .no-print { display: none; }
                                      }
                                    </style>
                                  </head>
                                  <body>
                                    <h1>Employee Detailed Report</h1>
                              `;

                              // Iterate through employees and build tables
                              if (reportData && reportData.employees) {
                                reportData.employees.forEach(employee => {
                                  content += `
                                    <div class="employee-section">
                                      <div class="employee-header">
                                        ${employee.employeeName}
                                      </div>
                                      <table>
                                        <thead>
                                          <tr>
                                            <th>Day</th>
                                            <th>Date</th>
                                            <th>Start Time</th>
                                            <th>End Time</th>
                                            <th>Facility</th>
                                            <th>Rate</th>
                                            <th>Rate Type</th>
                                            <th class="text-right">Hours</th>
                                            <th class="text-right">Cost</th>
                                          </tr>
                                        </thead>
                                        <tbody>
                                  `;

                                  employee.shifts.forEach(shift => {
                                    const rate = shift.breakdown && shift.breakdown.length > 0 && shift.breakdown[0].rate 
                                      ? shift.breakdown[0].rate 
                                      : (shift.rateType === 'Daily' ? shift.dayRate : shift.rateType === 'Salary' ? shift.salary : shift.originalHourlyRate);
                                    
                                    content += `
                                          <tr>
                                            <td>${shift.day}</td>
                                            <td>${moment(shift.date).format("MMM D, YYYY")}</td>
                                            <td>${moment.utc(shift.startTime).tz(timezone).format("h:mm A")}</td>
                                            <td>${moment.utc(shift.finishTime).tz(timezone).format("h:mm A")}</td>
                                            <td>${shift.facility}</td>
                                            <td>${formatCurrencyNoSymbol(Number(rate))}</td>
                                            <td>${shift.rateType}</td>
                                            <td class="text-right">${formatHours(shift.hours)}</td>
                                            <td class="text-right">${formatCurrencyNoSymbol(shift.cost)}</td>
                                          </tr>
                                    `;
                                    
                                    // Add breakdown rows if needed, keeping simple
                                    if (shift.breakdown && shift.breakdown.length > 0) {
                                       shift.breakdown.forEach(item => {
                                         if (item.type !== 'regular') {
                                           content += `
                                             <tr style="background-color: #f9f9f9; font-style: italic; font-size: 0.9em;">
                                               <td colspan="5" style="text-align: right;">${item.description}:</td>
                                               <td>${formatCurrencyNoSymbol(item.rate)}</td>
                                               <td>-</td>
                                               <td class="text-right">${formatHours(item.hours)}</td>
                                               <td class="text-right">${formatCurrencyNoSymbol(item.amount)}</td>
                                             </tr>
                                           `;
                                         }
                                       });
                                    }
                                  });

                                  content += `
                                          <tr class="total-row">
                                            <td colspan="7" class="text-right">Total:</td>
                                            <td class="text-right">${formatHours(employee.totalHours)}</td>
                                            <td class="text-right">${formatCurrencyNoSymbol(employee.totalCost)}</td>
                                          </tr>
                                        </tbody>
                                      </table>
                                    </div>
                                  `;
                                });
                              }

                              content += `
                                  </body>
                                </html>
                              `;

                              printWindow.document.write(content);
                              printWindow.document.close();
                              // Wait a bit for styles to load then print
                              setTimeout(() => {
                                printWindow.print();
                                // Optional: printWindow.close(); // Users often prefer to keep it open to check before closing
                              }, 500);
                            }
                          }}>
                            <FileText className="h-4 w-4 mr-2" />
                            Export as PDF
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </CardContent>
                </Card>

                {/* Grand Total Summary Card */}
                <Card className="sticky top-6 border border-gray-200 dark:border-gray-700">
                  <CardHeader className="bg-primary/5 dark:bg-primary/10">
                    <CardTitle className="text-lg text-gray-900 dark:text-white">Grand Total Summary</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {reportLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <div className="flex items-center space-x-2">
                          <RefreshCw className="h-5 w-5 animate-spin" />
                          <span className="text-sm text-gray-600 dark:text-gray-400">Loading...</span>
                        </div>
                      </div>
                    ) : reportData ? (
                      <>
                        <div className="text-center p-4 bg-muted dark:bg-gray-700 rounded-lg">
                          <div className="text-2xl font-bold text-primary">{reportData.grandTotal.totalShifts}</div>
                          <div className="text-sm text-muted-foreground dark:text-gray-400">Total Shifts</div>
                        </div>
                        <div className="text-center p-4 bg-muted dark:bg-gray-700 rounded-lg">
                          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{formatHours(reportData.grandTotal.totalHours)}</div>
                          <div className="text-sm text-muted-foreground dark:text-gray-400">Total Hours</div>
                        </div>
                        <div className="text-center p-4 bg-muted dark:bg-gray-700 rounded-lg">
                          <div className="text-2xl font-bold text-green-600 dark:text-green-400">{formatCurrency(reportData.grandTotal.totalCost)}</div>
                          <div className="text-sm text-muted-foreground dark:text-gray-400">Total Cost</div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="text-center p-4 bg-muted dark:bg-gray-700 rounded-lg">
                          <div className="text-2xl font-bold text-primary">0</div>
                          <div className="text-sm text-muted-foreground dark:text-gray-400">Total Shifts</div>
                        </div>
                        <div className="text-center p-4 bg-muted dark:bg-gray-700 rounded-lg">
                          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">0.00</div>
                          <div className="text-sm text-muted-foreground dark:text-gray-400">Total Hours</div>
                        </div>
                        <div className="text-center p-4 bg-muted dark:bg-gray-700 rounded-lg">
                          <div className="text-2xl font-bold text-green-600 dark:text-green-400">$0.00</div>
                          <div className="text-sm text-muted-foreground dark:text-gray-400">Total Cost</div>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Report Tables - Right Side (Page-like Background) */}
              <div className="flex-1 min-w-0 lg:min-h-0 h-full">
                <div className="bg-white dark:bg-gray-800 shadow-lg rounded-lg border border-gray-200 dark:border-gray-700 p-4 sm:p-6 h-full flex flex-col">
                  {/* Employee Details - Scrollable Container */}
                  <div className="flex-1 overflow-x-auto overflow-y-auto max-h-full">
                    {reportLoading ? (
                      <div className="flex items-center justify-center h-full min-w-[600px]">
                        <div className="flex items-center space-x-2">
                          <RefreshCw className="h-6 w-6 animate-spin" />
                          <span className="text-gray-600 dark:text-gray-400">Loading report data...</span>
                        </div>
                      </div>
                    ) : reportData && reportData.employees?.length > 0 ? (
                      <div className="space-y-6 min-w-[600px]">
                        {reportData.employees.map((employee) => (
                          <div key={employee.employeeId} className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
                            <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 p-4 border-b border-gray-200 dark:border-gray-700">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                  <UserAvatar
                                    user={{
                                      firstName: employee.employeeName?.split(' ')[0] || "",
                                      lastName: employee.employeeName?.split(' ').slice(1).join(' ') || "",
                                      profilePicture: showProfilePhoto ? (employeeProfileMap[employee.employeeId] || "") : ""
                                    }}
                                    size="md"
                                  />
                                  <div>
                                    <h3 className="text-lg font-semibold text-gray-800 dark:text-white">{employee.employeeName}</h3>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                      {(employee as any).officialGrossPay && (employee as any).officialGrossPay > 0
                                        ? `${(employee as any).officialRegularHours?.toFixed(2) || '0.00'} hrs • ${formatCurrency((employee as any).officialGrossPay)}`
                                        : `${employee.totalShifts} shifts • ${formatHours(employee.totalHours)} hours • ${formatCurrency(employee.totalCost)}`
                                      }
                                    </p>
                                  </div>
                                </div>
                                <Badge variant="secondary" className="text-sm">
                                  {(employee as any).officialGrossPay && (employee as any).officialGrossPay > 0
                                    ? formatCurrency((employee as any).officialGrossPay)
                                    : formatCurrency(employee.totalCost)
                                  }
                                </Badge>
                              </div>
                              {/* Payroll Calculation Details */}
                              {employee.shifts?.[0] && (
                                <div className="mt-3 flex flex-wrap gap-3 text-xs">
                                  <div className="flex items-center gap-1 bg-white/70 dark:bg-gray-700/50 px-2.5 py-1.5 rounded-md border border-gray-200 dark:border-gray-600">
                                    <DollarSign className="h-3 w-3 text-blue-500" />
                                    <span className="text-gray-500 dark:text-gray-400">Pay Type:</span>
                                    <span className="font-semibold text-gray-800 dark:text-gray-200 capitalize">
                                      {(employee as any).payRateType || employee.shifts[0].rateType?.split(' + ')[0] || 'Hourly'}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1 bg-white/70 dark:bg-gray-700/50 px-2.5 py-1.5 rounded-md border border-gray-200 dark:border-gray-600">
                                    <DollarSign className="h-3 w-3 text-green-500" />
                                    <span className="text-gray-500 dark:text-gray-400">Base Rate:</span>
                                    <span className="font-semibold text-gray-800 dark:text-gray-200">
                                      {(() => {
                                        const shift = employee.shifts[0];
                                        const prt = (employee as any).payRateType || '';
                                        if (prt === 'daily') return `${formatCurrency(shift.dayRate || 0)}/day`;
                                        if (prt === 'salary') {
                                          const salary = shift.salary || 0;
                                          const weeklyHrs = 40;
                                          const hourly = weeklyHrs > 0 ? salary / 52 / weeklyHrs : 0;
                                          return `${formatCurrency(hourly)}/hr (${formatCurrency(salary)}/yr)`;
                                        }
                                        return `${formatCurrency(shift.originalHourlyRate || shift.hourlyRate || 0)}/hr`;
                                      })()}
                                    </span>
                                  </div>
                                  {(employee.shifts[0].overtimeRate > 0) && (
                                    <div className="flex items-center gap-1 bg-white/70 dark:bg-gray-700/50 px-2.5 py-1.5 rounded-md border border-gray-200 dark:border-gray-600">
                                      <Clock className="h-3 w-3 text-orange-500" />
                                      <span className="text-gray-500 dark:text-gray-400">OT Rate:</span>
                                      <span className="font-semibold text-gray-800 dark:text-gray-200">
                                        {formatCurrency(employee.shifts[0].overtimeRate)}/hr
                                      </span>
                                    </div>
                                  )}
                                  {(employee.shifts[0].holidayRate > 0) && (
                                    <div className="flex items-center gap-1 bg-white/70 dark:bg-gray-700/50 px-2.5 py-1.5 rounded-md border border-gray-200 dark:border-gray-600">
                                      <Calendar className="h-3 w-3 text-red-500" />
                                      <span className="text-gray-500 dark:text-gray-400">Holiday Rate:</span>
                                      <span className="font-semibold text-gray-800 dark:text-gray-200">
                                        {formatCurrency(employee.shifts[0].holidayRate)}/hr
                                      </span>
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                            <div className="overflow-x-auto overflow-y-hidden">
                              <table className="w-full min-w-[800px]">
                                <thead className="bg-gray-50 dark:bg-gray-700 border-b border-gray-200 dark:border-gray-600">
                                  <tr>
                                    <th className="text-left p-3 font-medium text-sm text-gray-700 dark:text-gray-300 min-w-[80px]">Day</th>
                                    <th className="text-left p-3 font-medium text-sm text-gray-700 dark:text-gray-300 min-w-[100px]">Date</th>
                                    <th className="text-left p-3 font-medium text-sm min-w-[80px]">Start Time</th>
                                    <th className="text-left p-3 font-medium text-sm min-w-[80px]">End Time</th>
                                    {filters.dataType === "timeEntries" && (
                                      <th className="text-left p-3 font-medium text-sm min-w-[80px]">Break</th>
                                    )}
                                    <th className="text-left p-3 font-medium text-sm min-w-[150px]">Facility Department</th>
                                    <th className="text-left p-3 font-medium text-sm min-w-[100px]">Rate</th>
                                    <th className="text-left p-3 font-medium text-sm min-w-[120px]">Rate Type</th>
                                    <th className="text-right p-3 font-medium text-sm min-w-[80px]">Hours</th>
                                    <th className="text-right p-3 font-medium text-sm min-w-[100px]">Cost</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {employee.shifts.map((shift, index) => {
                                    return (
                                      <React.Fragment key={shift.id}>
                                        <tr className={index % 2 === 0 ? "bg-background dark:bg-gray-800" : "bg-muted/25 dark:bg-gray-700/25"}>
                                          <td className="p-3 text-sm min-w-[80px] text-gray-700 dark:text-gray-300">{shift.day}</td>
                                          <td className="p-3 text-sm min-w-[100px] text-gray-700 dark:text-gray-300">{moment(shift.date).format("MMM D, YYYY")}</td>
                                          <td className="p-3 text-sm min-w-[80px] text-gray-700 dark:text-gray-300">
                                            {moment.utc(shift.startTime).tz(timezone).format("h:mm A")}
                                          </td>
                                          <td className="p-3 text-sm min-w-[80px] text-gray-700 dark:text-gray-300">
                                            {moment.utc(shift.finishTime).tz(timezone).format("h:mm A")}
                                          </td>
                                          {filters.dataType === "timeEntries" && (
                                            <td className="p-3 text-sm min-w-[80px] text-gray-700 dark:text-gray-300">{shift.breakDuration} min</td>
                                          )}
                                          <td className="p-3 text-sm min-w-[150px] text-gray-700 dark:text-gray-300">{shift.facility}</td>
                                          <td className="p-3 text-sm min-w-[100px] text-gray-700 dark:text-gray-300">
                                            {(() => {
                                              // Use the actual rate from breakdown or fall back to original rates
                                              if (shift.breakdown && shift.breakdown.length > 0) {
                                                const regularItem = shift.breakdown.find(b => b.type === 'regular');
                                                if (regularItem) {
                                                  return formatCurrency(regularItem.rate);
                                                } else {
                                                  // For special days, show the first non-zero rate
                                                  const firstNonZeroRate = shift.breakdown.find(b => b.rate > 0);
                                                  return firstNonZeroRate ? formatCurrency(firstNonZeroRate.rate) : formatCurrency(0);
                                                }
                                              }
                                              // Fallback to original rates if no breakdown
                                              return shift.rateType === 'Daily' ? formatCurrency(shift.dayRate) :
                                                shift.rateType === 'Salary' ? formatCurrency(shift.salary) :
                                                  formatCurrency(shift.originalHourlyRate);
                                            })()}
                                          </td>
                                          <td className="p-3 text-sm min-w-[120px]">
                                            <Badge variant="outline" className="text-xs whitespace-nowrap">
                                              {shift.rateType}
                                            </Badge>
                                          </td>
                                          <td className="p-3 text-sm text-right min-w-[80px] text-gray-700 dark:text-gray-300">{formatHours(shift.hours)}</td>
                                          <td className="p-3 text-sm text-right font-medium min-w-[100px] text-gray-700 dark:text-gray-300">{formatCurrency(shift.cost)}</td>
                                        </tr>
                                        {/* Breakdown row for special rates */}
                                        {shift.breakdown && shift.breakdown.length > 0 && shift.breakdown.some(item => item.type !== 'regular') && (
                                          <tr className="bg-blue-50 dark:bg-blue-900/20 border-l-4 border-blue-400">
                                            <td colSpan={filters.dataType === "timeEntries" ? 10 : 9} className="p-2">
                                              <div className="text-xs space-y-1">
                                                <div className="font-semibold text-blue-700 dark:text-blue-300 mb-1">Rate Breakdown:</div>
                                                {shift.breakdown.map((item, idx) => (
                                                  item.type !== 'regular' && (
                                                    <div key={idx} className="flex justify-between items-center text-gray-600 dark:text-gray-400">
                                                      <span className="capitalize">
                                                        {item.description} ({formatHours(item.hours)}h @ {formatCurrency(item.rate)}/h):
                                                      </span>
                                                      <span className="font-medium text-gray-800 dark:text-gray-200">
                                                        {formatCurrency(item.amount)}
                                                      </span>
                                                    </div>
                                                  )
                                                ))}
                                              </div>
                                            </td>
                                          </tr>
                                        )}
                                      </React.Fragment>
                                    );
                                  })}
                                  <tr className="bg-gray-100 dark:bg-gray-600 font-semibold border-t-2 border-gray-300 dark:border-gray-500">
                                    <td colSpan={filters.dataType === "timeEntries" ? 8 : 7} className="p-3 text-sm text-right text-gray-900 dark:text-white">Total:</td>
                                    <td className="p-3 text-sm text-right text-gray-900 dark:text-white">{formatHours(employee.totalHours)}</td>
                                    <td className="p-3 text-sm text-right font-bold text-gray-900 dark:text-white">{formatCurrency(employee.totalCost)}</td>
                                  </tr>
                                </tbody>
                              </table>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="flex items-center justify-center h-full min-w-[600px]">
                        <Card className="border border-gray-200 dark:border-gray-700">
                          <CardContent className="flex items-center justify-center py-12">
                            <div className="text-center">
                              <div className="text-6xl text-muted-foreground dark:text-gray-400 mb-4">📊</div>
                              <h3 className="text-lg font-medium mb-2 text-gray-900 dark:text-white">No data available</h3>
                              <p className="text-muted-foreground dark:text-gray-400">
                                Try adjusting your filters or date range to see results.
                              </p>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
