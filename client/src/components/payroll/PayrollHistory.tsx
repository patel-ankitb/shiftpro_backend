import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock } from 'lucide-react';
import { DataTable } from '@/components/ui/data-table';

interface PayrollHistoryProps {
  payrollPeriods: any[]; // using updatedPayrollPeriods with formatted data
  timeZone: string;
  onView: (period: any) => void;
  onDelete: (id: number) => void;
  onExport: (period: any) => void;
}

export function PayrollHistory({
  payrollPeriods,
  timeZone,
  onView,
  onDelete,
  onExport,
}: PayrollHistoryProps) {

  const payrollHistoryColumns = [
    { key: 'period', header: 'Period' },
    { key: 'payDate', header: 'Pay Date', format: 'date' as const },
    { key: 'status', header: 'Status' },
    { key: 'totalEmployees', header: 'Employees' },
    { key: 'totalHours', header: 'Total Hours' },
    { key: 'totalGrossPay', header: 'Gross Pay' },
    { key: 'action', header: 'Actions', utils: ['view', 'delete'] },
  ];

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" />
            Payroll History
          </CardTitle>
          <CardDescription>
            Previous payroll periods and their status
          </CardDescription>
        </CardHeader>
        <CardContent>
          <DataTable
            columns={payrollHistoryColumns}
            data={Array.isArray(payrollPeriods) ? payrollPeriods : []}
            pageSize={15}
            searchPlaceholder="Search history..."
            handleDelete={onDelete}
            handleView={onView}
            handleExport={onExport}
            isLoading={false}
            timeZone={timeZone}
            showPayrollSlip={true} // Reusing this prop name for now, though it implies 'Actions' column visibility mostly
          />
        </CardContent>
      </Card>
    </div>
  );
}
