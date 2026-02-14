import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calculator } from 'lucide-react';
import { DataTable } from '@/components/ui/data-table';
import moment from 'moment-timezone';
import { useQuery } from '@tanstack/react-query';

interface PayrollOverviewProps {
  currentPeriod: any;
  payrollPeriods: any[];
  selectedPeriodId: number | null;
  setSelectedPeriodId: (id: number) => void;
  timeZone: string;
  payrollRecords: any[];
  onCalculate: (periodId: number) => void;
  isCalculating: boolean;
}

export function PayrollOverview({
  currentPeriod,
  payrollPeriods,
  selectedPeriodId,
  setSelectedPeriodId,
  timeZone,
  payrollRecords,
  onCalculate,
  isCalculating,
}: PayrollOverviewProps) {

  const { data: settings = [] } = useQuery<any[]>({
    queryKey: ["/api/settings"],
  });

  const taxSetting = settings.find(
    (s) => s.category === "payroll" && s.settingKey === "custom_tax_settings"
  );

  // Default to true if setting is missing (backward compatibility), or use the value
  // Ideally, if it's missing, maybe we should default to true or false?
  // Based on user request "if it is off dont apply", implies default ON or explicitly checked.
  // Let's assume default is false if not present, to be safe?
  // No, user said "i have provided custom_tax_settings".
  // Let's stick to: if value is strictly false, then disabled.
  const isTaxEnabled = taxSetting ? taxSetting.settingValue === true : true;

  const PayrollColumns = [
    { key: 'employee', header: 'Employee name' },
    { key: 'regularHours', header: 'Regular hr' },
    { key: 'overtimeHours', header: 'OT hr' },
    { key: 'holidayHours', header: 'Holiday hr' },
    { key: 'exceptionHours', header: 'Exception hr' },
    { key: 'grossPay', header: 'Gross Pay' },
    ...(isTaxEnabled ? [{ key: 'taxDeductions', header: 'Tax Deductions' }] : []),
    { key: 'netPay', header: 'Net Pay' },
    { key: "payrollSlipAction", header: "Actions" }
  ];

  // Calculate totals that are not stored in payrollPeriods table
  const totalTax = payrollRecords.reduce((sum, r) => sum + (r.taxDeductions || 0), 0);
  const totalNet = payrollRecords.reduce((sum, r) => sum + (r.netPay || 0), 0);

  // Total hours from currentPeriod (backend values)
  const totalHours = (currentPeriod?.totalRegularHours || 0) +
    (currentPeriod?.totalOvertimeHours || 0) +
    (currentPeriod?.totalHolidayHours || 0) +
    (currentPeriod?.totalExceptionHours || 0);

  // Show loading state if no data
  if (!currentPeriod && payrollPeriods.length === 0) {
    return (
      <div className="space-y-6">
        <Alert className="border-dashed">
          <AlertDescription className="flex flex-col sm:flex-row sm:items-center sm:justify-center gap-3">
            <span>
              No payroll periods found. Create a new payroll period to get started.
            </span>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // If we have periods but no current selection (shouldn't happen with auto-select logic but safe to handle)
  if (!currentPeriod) {
    return <div className="p-4 text-center text-muted-foreground">Select a period to view details</div>;
  }

  return (
    <div className="space-y-6">
      {/* Payroll Calculations */}
      <Card>
        <CardHeader className="space-y-3">
          {/* Title + Selector Row */}
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            {/* Title + Description */}
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2">
                <Calculator className="h-5 w-5" />
                Payroll Calculations
              </CardTitle>

              <CardDescription>
                Payroll summary for the period{" "}
                {moment.tz(currentPeriod.startDate, timeZone).format("MMM DD")} –{" "}
                {moment.tz(currentPeriod.endDate, timeZone).format("MMM DD, YYYY")}
              </CardDescription>
            </div>

            {/* Period Selector */}
            <div className="flex flex-wrap items-center gap-3">
              <Select
                value={selectedPeriodId?.toString() || ""}
                onValueChange={(value) => setSelectedPeriodId(parseInt(value))}
              >
                <SelectTrigger className="w-full sm:w-[300px]">
                  <SelectValue placeholder="Select a payroll period" />
                </SelectTrigger>

                <SelectContent>
                  {payrollPeriods
                    .sort(
                      (a, b) =>
                        new Date(b.startDate).getTime() -
                        new Date(a.startDate).getTime()
                    )
                    .map((period) => (
                      <SelectItem key={period.id} value={period.id.toString()}>
                        <div className="flex items-center justify-between w-full">
                          <span>
                            {moment
                              .tz(period.startDate, timeZone)
                              .format("MMM DD")}{" "}
                            –{" "}
                            {moment
                              .tz(period.endDate, timeZone)
                              .format("MMM DD, YYYY")}
                          </span>

                          <span
                            className={`ml-4 text-sm font-medium ${period.status === "calculated"
                              ? "text-green-600"
                              : period.status === "pending"
                                ? "text-yellow-600"
                                : "text-gray-500"
                              }`}
                          >
                            {period.status}
                          </span>
                        </div>
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {currentPeriod.status === "calculated" ||
            currentPeriod.status === "processed" ||
            currentPeriod.status === "exported" ? (
            <div className="space-y-8">
              {/* ===== Payroll Statement ===== */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* LEFT BOX — HOURS */}
                <div className="border rounded-2xl bg-background p-6">
                  <h3 className="text-sm font-semibold text-muted-foreground mb-4">
                    Hours Summary
                  </h3>

                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span>Regular</span>
                      <span className="font-medium">
                        {currentPeriod.totalRegularHours?.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex justify-between">
                      <span>Overtime</span>
                      <span className="font-medium">
                        {currentPeriod.totalOvertimeHours?.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex justify-between">
                      <span>Holiday</span>
                      <span className="font-medium">
                        {currentPeriod.totalHolidayHours?.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex justify-between">
                      <span>Exception</span>
                      <span className="font-medium">
                        {currentPeriod.totalExceptionHours?.toFixed(2)}
                      </span>
                    </div>

                    <div className="flex justify-between pt-3 border-t font-semibold">
                      <span>Total Hours</span>
                      <span>{totalHours?.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                {/* RIGHT BOX — PAYROLL */}
                <div className="border rounded-2xl bg-background p-6">
                  <h3 className="text-sm font-semibold text-muted-foreground mb-4">
                    Payroll Amounts
                  </h3>

                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between">
                      <span>Gross Payroll</span>
                      <span className="font-medium">
                        ${currentPeriod.totalGrossPay?.toFixed(2)}
                      </span>
                    </div>

                    {isTaxEnabled && (
                      <div className="flex justify-between text-red-600">
                        <span>Tax Deductions</span>
                        <span>- ${totalTax.toFixed(2)}</span>
                      </div>
                    )}

                    <div className="flex justify-between pt-3 border-t text-base font-semibold">
                      <span>Net Pay</span>
                      <span className="text-green-600">
                        ${totalNet.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* ===== Employee Payroll Records ===== */}
              <div className="space-y-3">
                <DataTable
                  searchable={true}
                  columns={PayrollColumns}
                  data={Array.isArray(payrollRecords) ? payrollRecords : []}
                  pageSize={5}
                  searchPlaceholder="Search employees..."
                  isLoading={false}
                  timeZone={timeZone}
                  showPayrollSlip={true}
                  taxEnabled={isTaxEnabled}
                />
              </div>
            </div>
          ) : (
            <Alert className="border-dashed">
              <Calculator className="h-4 w-4" />
              <AlertDescription className="flex items-center justify-between gap-2">
                <span>Payroll not calculated yet.</span>
                <Button
                  size="sm"
                  onClick={() =>
                    currentPeriod?.id && onCalculate(currentPeriod.id)
                  }
                  disabled={isCalculating}
                >
                  {isCalculating ? "Calculating..." : "Calculate Payroll"}
                </Button>
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
