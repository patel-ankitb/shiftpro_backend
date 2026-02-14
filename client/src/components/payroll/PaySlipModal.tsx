import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Download, FileText, Eye, Printer } from 'lucide-react';
import { format } from 'date-fns';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '../ui/dropdown-menu';
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import moment from 'moment-timezone';
import { log } from 'console';

interface PaySlipModalProps {
  record: any;
  period: any;
  onClose?: () => void;
  children?: React.ReactNode;
  timeZone?: string;
  taxEnabled?: boolean;
}

export function PaySlipModal({ record, period, onClose, children, timeZone, taxEnabled = true }: PaySlipModalProps) {
console.log('Rendering PaySlipModal with record:', record);
  const [isOpen, setIsOpen] = useState(false);

  const formatTZ = (
    date: string | Date,
    formatStr = "MMM DD, YYYY"
  ) =>
    moment
      .tz(date, timeZone || moment.tz.guess())
      .format(formatStr);

  const getRates = () => {
    const emp = record.employeeData;
    console.log('Calculating rates for employee:', emp);
    if (!emp) return { hourlyRate: 0, overtimeRate: 0, holidayRate: 0 };

    // Calculate hourly rate based on pay rate type (mirrors payroll-service.ts getBaseRate)
    let hourlyRate = 0;
    const payRateType = (emp.payrateType || "hourly").toLowerCase();

    switch (payRateType) {
      case "daily": {
        // Convert daily rate to hourly equivalent
        const dayRate = parseFloat(emp.dailyRate) || 0;
        const weeklyHours = parseFloat(emp.weeklyHours) || 40;
        const standardWorkdaysPerWeek = 7;
        const hoursPerDay = standardWorkdaysPerWeek > 0 ? weeklyHours / standardWorkdaysPerWeek : 0;
        hourlyRate = hoursPerDay > 0 ? dayRate / hoursPerDay : 0;
        break;
      }
      case "salary": {
        console.log('Annual salary:');
        // Convert annual salary to hourly rate
        const annualSalary = parseFloat(emp.salaryRate) || 0;
        console.log('Annual Salary:', annualSalary);
        const weeklyHours = parseFloat(emp.weeklyHours) || 40;
        hourlyRate = weeklyHours > 0 ? annualSalary / 52 / weeklyHours : 0;
        break;
      }
      case "hourly":
      default:
        hourlyRate = parseFloat(emp.hourlyRate) || 0;
    }

    const overtimeRate = parseFloat(emp.overtimeRate) || 0;
    const holidayRate = parseFloat(emp.holidayRate) || 0;

    return { hourlyRate, overtimeRate, holidayRate };
  };

  const { hourlyRate=0, overtimeRate=0, holidayRate=0 } = getRates();
console.log('Calculated rates:', { hourlyRate, overtimeRate, holidayRate });
  const downloadExcel = () => {
    const data = [
      ["PAY SLIP"],
      [],
      ["Employee Name", `${record.employeeData?.firstName} ${record.employeeData?.lastName}`],
      ["Employee ID", record.employeeId],
      ["Pay Period", `${formatTZ(period.startDate)} - ${formatTZ(period.endDate)}`],
      ["Pay Date", formatTZ(period.payDate)],
      [],
      ["Pay Details"],
      ["Type", "Hours", "Rate", "Amount"],
      ["Regular", record.regularHours || 0, hourlyRate, (record.regularHours || 0) * hourlyRate],
      ["Overtime", record.overtimeHours || 0, overtimeRate, (record.overtimeHours || 0) * overtimeRate],
      ["Holiday", record.holidayHours || 0, holidayRate, (record.holidayHours || 0) * holidayRate]
    ];

    record.exceptions?.forEach((ex: any) => {
      data.push([
        ex.isDeleted ? `${ex.exceptionDescription} (Deleted)` : ex.exceptionDescription,
        ex.hours || 0,
        ex.rate || 0,
        ex.amount || 0,
      ]);
    });

    data.push([]);
    data.push(["Gross Pay", "", "", record.grossPay || 0]);
    if (taxEnabled) {
      data.push(["Tax Deductions", "", "", -(record.taxDeductions || 0)]);
    }
    data.push(["Net Pay", "", "", record.netPay || 0]);

    const ws = XLSX.utils.aoa_to_sheet(data);

    ws["!cols"] = [
      { wch: 25 },
      { wch: 12 },
      { wch: 12 },
      { wch: 15 },
    ];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Pay Slip");

    XLSX.writeFile(
      wb,
      `payslip_${record.employeeData?.firstName}_${record.employeeData?.lastName}.xlsx`
    );
  };


  const downloadCSV = () => {
    const rows = [
      ["Employee Name", `${record.employeeData?.firstName} ${record.employeeData?.lastName}`],
      ["Employee ID", record.employeeId],
      ["Pay Period", `${format(new Date(period.startDate), "MMM dd, yyyy")} - ${format(new Date(period.endDate), "MMM dd, yyyy")}`],
      [],
      ["Type", "Hours", "Rate", "Amount"],
      ["Regular", record.regularHours || 0, hourlyRate, (record.regularHours || 0) * hourlyRate],
      ["Overtime", record.overtimeHours || 0, overtimeRate, (record.overtimeHours || 0) * overtimeRate],
      ["Holiday", record.holidayHours || 0, holidayRate, (record.holidayHours || 0) * holidayRate],
    ];

    record.exceptions?.forEach((ex: any) => {
      rows.push([
        ex.isDeleted ? `${ex.exceptionDescription} (Deleted)` : ex.exceptionDescription,
        ex.hours || 0,
        ex.rate || 0,
        ex.amount || 0,
      ]);
    });

    rows.push([]);
    rows.push(["Gross Pay", record.grossPay || 0]);
    if (taxEnabled) {
      rows.push(["Tax Deductions", record.taxDeductions || 0]);
    }
    rows.push(["Net Pay", record.netPay || 0]);

    const csv = rows.map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });

    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `payslip_${record.employee?.firstName}.csv`;
    link.click();
  };
  const downloadPDF = () => {
    const doc = new jsPDF("p", "mm", "a4");

    /* ===== Header ===== */
    doc.setFontSize(18);
    doc.text("Pay Slip", 105, 15, { align: "center" });

    doc.setFontSize(11);
    doc.setTextColor(100);

    doc.text(
      `Pay Period: ${formatTZ(period.startDate)} - ${formatTZ(period.endDate)}`,
      105,
      23,
      { align: "center" }
    );


    /* ===== Employee Info ===== */
    autoTable(doc, {
      startY: 30,
      theme: "grid",
      styles: { fontSize: 10 },
      head: [["Employee Information", ""]],
      body: [
        ["Employee Name", `${record.employeeData?.firstName} ${record.employeeData?.lastName}`],
        ["Employee ID", record.employeeId],
        ["Pay Date", formatTZ(period.payDate)],
      ],
      headStyles: {
        fillColor: [240, 240, 240],
        fontStyle: "bold",
      },
      columnStyles: {
        0: { fontStyle: "bold", cellWidth: 50 },
      },
    });

    /* ===== Pay Details ===== */
    const payRows = [
      [
        `Regular Hours (${record.regularHours || 0} hrs @ $${hourlyRate.toFixed(2)}/hr)`,
        `$${((record.regularHours || 0) * hourlyRate).toFixed(2)}`
      ],
      [
        `Overtime Hours (${record.overtimeHours || 0} hrs @ $${overtimeRate.toFixed(2)}/hr)`,
        `$${((record.overtimeHours || 0) * overtimeRate).toFixed(2)}`
      ],
      [
        `Holiday Hours (${record.holidayHours || 0} hrs @ $${holidayRate.toFixed(2)}/hr)`,
        `$${((record.holidayHours || 0) * holidayRate).toFixed(2)}`
      ],
    ];

    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 8,
      head: [["Pay Details", "Amount"]],
      body: payRows,
      styles: { fontSize: 10 },
      columnStyles: {
        1: { halign: "right" },
      },
      headStyles: {
        fillColor: [240, 240, 240],
        fontStyle: "bold",
      },
    });

    /* ===== Exceptions ===== */
    if (record.exceptions?.length) {
      autoTable(doc, {
        startY: (doc as any).lastAutoTable.finalY + 6,
        head: [["Exceptions", "Hours", "Rate", "Amount"]],
        body: record.exceptions.map((ex: any) => [
          ex.isDeleted ? `${ex.exceptionDescription} (Deleted)` : ex.exceptionDescription,
          `${ex.hours || 0} hrs`,
          `$${ex.rate || 0}`,
          `$${(ex.amount || 0).toFixed(2)}`
        ]),
        styles: { fontSize: 10 },
        columnStyles: {
          3: { halign: "right" },
        },
        headStyles: {
          fillColor: [240, 240, 240],
          fontStyle: "bold",
        },
      });
    }

    /* ===== Summary ===== */
    const summaryBody = [
      ["Gross Pay", `$${(record.grossPay || 0).toFixed(2)}`],
    ];
    if (taxEnabled) {
      summaryBody.push(["Tax Deductions", `-$${(record.taxDeductions || 0).toFixed(2)}`]);
    }
    summaryBody.push(["Net Pay", `$${(record.netPay || 0).toFixed(2)}`]);

    autoTable(doc, {
      startY: (doc as any).lastAutoTable.finalY + 8,
      theme: "plain",
      body: summaryBody,
      styles: { fontSize: 11 },
      columnStyles: {
        0: { fontStyle: "bold" },
        1: { halign: "right", fontStyle: "bold" },
      },
    });

    doc.save(
      `payslip_${record.employeeData?.firstName}_${record.employeeData?.lastName}.pdf`
    );
  };



  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button size="sm" variant="outline">
            <FileText className="h-4 w-4 mr-2" />
            Pay Slip
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Pay Slip - {record.employeeData?.firstName} {record.employeeData?.lastName}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* Employee Information */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Employee Information</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-muted-foreground">Employee Name</p>
                  <p className="font-medium">{record.employeeData?.firstName} {record.employeeData?.lastName}</p>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground">Pay Period</p>
                  <p className="font-medium">
                    {formatTZ(period.startDate)} - {formatTZ(period.endDate)}
                  </p>

                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Pay Date</p>
                  <p className="font-medium">
                    {formatTZ(period.payDate)}
                  </p>

                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pay Details */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Pay Details</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span>Regular Hours ({record.regularHours || 0} hrs @ ${hourlyRate.toFixed(2)}/hr)</span>
                  <span className="font-medium">${((record.regularHours || 0) * hourlyRate).toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Overtime Hours ({record.overtimeHours || 0} hrs @ ${overtimeRate.toFixed(2)}/hr)</span>
                  <span className="font-medium">${((record.overtimeHours || 0) * overtimeRate).toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span>Holiday Hours ({record.holidayHours || 0} hrs @ ${holidayRate.toFixed(2)}/hr)</span>
                  <span className="font-medium">${((record.holidayHours || 0) * holidayRate).toFixed(2)}</span>
                </div>

                {record.exceptions?.length > 0 && (
                  <>
                    <Separator />

                    <div className="space-y-2">
                      <p className="font-medium text-sm">Exceptions</p>

                      {record.exceptions.map((ex: any) => (
                        <div
                          key={ex.id}
                          className="flex justify-between items-start text-sm"
                        >
                          <div>
                            <p className="font-medium">
                              {ex.exceptionDescription || "Exception"}
                              {ex.isDeleted && (
                                <Badge variant="destructive" className="ml-2 text-xs">
                                  Deleted
                                </Badge>
                              )}
                            </p>
                            <p className="text-muted-foreground text-xs">
                              {ex.hours} hrs @ ${Number(ex.rate).toFixed(2)}/hr
                            </p>
                          </div>

                          <span className="font-medium">
                            ${Number(ex.amount).toFixed(2)}
                          </span>
                        </div>
                      ))}

                      <Separator />

                      <div className="flex justify-between items-center font-medium">
                        <span>Total Exception Pay</span>
                        <span>
                          $
                          {record.exceptions
                            .reduce((sum: number, ex: any) => sum + Number(ex.amount), 0)
                            .toFixed(2)}
                        </span>
                      </div>
                    </div>
                  </>
                )}


                <Separator />
                <div className="flex justify-between items-center font-semibold">
                  <span>Gross Pay</span>
                  <span>${record.grossPay?.toFixed(2) || '0.00'}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Deductions */}
          {taxEnabled && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Deductions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span>Income Tax</span>
                    <span className="font-medium">-${record.taxDeductions?.toFixed(2) || '0.00'}</span>
                  </div>
                  <Separator />
                  <div className="flex justify-between items-center font-semibold">
                    <span>Total Deductions</span>
                    <span>-${record.taxDeductions?.toFixed(2) || '0.00'}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Net Pay */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Net Pay</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex justify-between items-center text-xl font-bold">
                <span>Total Net Pay</span>
                <span className="text-green-600">${record.netPay?.toFixed(2) || '0.00'}</span>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <div className="flex justify-end gap-2 mt-6">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline">
                  <Download className="h-4 w-4 mr-2" />
                  Download
                </Button>
              </DropdownMenuTrigger>

              <DropdownMenuContent align="start">
                <DropdownMenuItem onClick={downloadPDF}>
                  PDF
                </DropdownMenuItem>

                {/* <DropdownMenuItem onClick={downloadCSV}>
                  CSV
                </DropdownMenuItem> */}

                <DropdownMenuItem onClick={downloadExcel}>
                  Excel (.xlsx)
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            <Button variant="outline" onClick={() => window.print()}>
              <Printer className="h-4 w-4 mr-2" />
              Print
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
