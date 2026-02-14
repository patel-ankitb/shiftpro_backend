import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Download, FileText, DollarSign, Settings, CheckCircle, Calendar } from 'lucide-react';
import { format } from 'date-fns';
import { useMutation } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';

interface PayrollExportPanelProps {
  periodId: number;
  period: any;
  payrollRecords: any[];
  onExportComplete?: () => void;
}

export function PayrollExportPanel({ periodId, period, payrollRecords, onExportComplete }: PayrollExportPanelProps) {
  const [selectedFormat, setSelectedFormat] = useState<string>('csv');
  const [selectedType, setSelectedType] = useState<string>('summary');
  const { toast } = useToast();

  const exportFormats = [
    { value: 'csv', label: 'CSV (Comma Separated)', description: 'Standard spreadsheet format' },
    { value: 'excel', label: 'Excel (XLSX)', description: 'Microsoft Excel format' },
    { value: 'pdf', label: 'PDF Report', description: 'Professional report format' },
    { value: 'xero', label: 'Xero Import', description: 'Xero accounting software format' },
    { value: 'myob', label: 'MYOB Import', description: 'MYOB accounting software format' },
    { value: 'aba', label: 'ABA Bank File', description: 'Direct bank transfer format' },
    { value: 'stp', label: 'STP Report', description: 'Single Touch Payroll format' }
  ];

  const exportTypes = [
    { value: 'summary', label: 'Payroll Summary', description: 'High-level payroll totals' },
    { value: 'detailed', label: 'Detailed Records', description: 'Individual employee records' },
    { value: 'payslips', label: 'Pay Slips', description: 'Individual employee pay slips' },
    { value: 'tax', label: 'Tax Report', description: 'Tax deduction summaries' },
    { value: 'super', label: 'Superannuation', description: 'Superannuation contributions' }
  ];

  const exportMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/payroll/export/${periodId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'user-id': localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')!).id : '1'
        },
        body: JSON.stringify({
          format: selectedFormat,
          type: selectedType
        })
      });
      if (!response.ok) throw new Error('Export failed');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Export Successful',
        description: `Payroll ${selectedType} exported in ${selectedFormat.toUpperCase()} format.`,
      });
      if (onExportComplete) onExportComplete();
    },
    onError: (error: any) => {
      toast({
        title: 'Export Failed',
        description: error.message || 'Failed to export payroll data',
        variant: 'destructive',
      });
    }
  });

  const handleDirectDownload = (formatType: string, type: string) => {
    let csvContent = '';
    const filename = `payroll_${type}_${format(new Date(period.startDate), 'yyyy-MM-dd')}.csv`;

    switch (type) {
      case 'summary':
        csvContent = generateSummaryCSV();
        break;
      case 'detailed':
        csvContent = generateDetailedCSV();
        break;
      case 'tax':
        csvContent = generateTaxCSV();
        break;
      default:
        csvContent = generateSummaryCSV();
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const generateSummaryCSV = () => {
    const headers = ['Employee ID', 'Employee Name', 'Regular Hours', 'Overtime Hours', 'Gross Pay', 'Tax Deductions', 'Net Pay'];
    const rows = payrollRecords.map(record => [
      record.employeeId,
      `${record.employee?.firstName || ''} ${record.employee?.lastName || ''}`,
      record.regularHours || 0,
      record.overtimeHours || 0,
      record.grossPay || 0,
      record.taxDeductions || 0,
      record.netPay || 0
    ]);
    return [headers, ...rows].map(row => row.join(',')).join('\n');
  };

  const generateDetailedCSV = () => {
    const headers = [
      'Employee ID', 'Employee Name', 'Pay Period Start', 'Pay Period End', 'Pay Date',
      'Regular Hours', 'Overtime Hours', 'Sick Hours', 'Holiday Hours',
      'Gross Pay', 'Tax Deductions', 'Net Pay', 'Status'
    ];
    const rows = payrollRecords.map(record => [
      record.employeeId,
      `${record.employee?.firstName || ''} ${record.employee?.lastName || ''}`,
      format(new Date(period.startDate), 'yyyy-MM-dd'),
      format(new Date(period.endDate), 'yyyy-MM-dd'),
      format(new Date(period.payDate), 'yyyy-MM-dd'),
      record.regularHours || 0,
      record.overtimeHours || 0,
      record.sickHours || 0,
      record.holidayHours || 0,
      record.grossPay || 0,
      record.taxDeductions || 0,
      record.netPay || 0,
      record.status || 'calculated'
    ]);
    return [headers, ...rows].map(row => row.join(',')).join('\n');
  };

  const generateTaxCSV = () => {
    const headers = ['Employee ID', 'Employee Name', 'Gross Pay', 'Tax Deductions', 'Tax Rate %', 'Medicare Levy', 'Total Tax'];
    const rows = payrollRecords.map(record => {
      const taxRate = record.grossPay > 0 ? ((record.taxDeductions || 0) / record.grossPay * 100).toFixed(2) : '0.00';
      const medicareLevy = record.grossPay > 0 ? (record.grossPay * 0.02).toFixed(2) : '0.00';
      const totalTax = ((record.taxDeductions || 0) + parseFloat(medicareLevy)).toFixed(2);
      
      return [
        record.employeeId,
        `${record.employee?.firstName || ''} ${record.employee?.lastName || ''}`,
        record.grossPay || 0,
        record.taxDeductions || 0,
        taxRate,
        medicareLevy,
        totalTax
      ];
    });
    return [headers, ...rows].map(row => row.join(',')).join('\n');
  };

  const selectedFormatInfo = exportFormats.find(f => f.value === selectedFormat);
  const selectedTypeInfo = exportTypes.find(t => t.value === selectedType);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Download className="h-5 w-5" />
          Export Payroll Data
        </CardTitle>
        <CardDescription>
          Export payroll data in various formats for accounting systems and compliance
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Export Configuration */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Export Format</label>
              <Select value={selectedFormat} onValueChange={setSelectedFormat}>
                <SelectTrigger>
                  <SelectValue placeholder="Select format" />
                </SelectTrigger>
                <SelectContent>
                  {exportFormats.map((format) => (
                    <SelectItem key={format.value} value={format.value}>
                      <div className="flex flex-col">
                        <span>{format.label}</span>
                        <span className="text-xs text-muted-foreground">{format.description}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-medium">Export Type</label>
              <Select value={selectedType} onValueChange={setSelectedType}>
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  {exportTypes.map((type) => (
                    <SelectItem key={type.value} value={type.value}>
                      <div className="flex flex-col">
                        <span>{type.label}</span>
                        <span className="text-xs text-muted-foreground">{type.description}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Export Summary */}
          <div className="p-4 bg-muted rounded-lg">
            <h4 className="font-semibold mb-2">Export Summary</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Format:</span>
                <Badge variant="outline">{selectedFormatInfo?.label}</Badge>
              </div>
              <div className="flex justify-between">
                <span>Type:</span>
                <Badge variant="outline">{selectedTypeInfo?.label}</Badge>
              </div>
              <div className="flex justify-between">
                <span>Records:</span>
                <Badge variant="outline">{payrollRecords.length} employees</Badge>
              </div>
              <div className="flex justify-between">
                <span>Period:</span>
                <Badge variant="outline">
                  {format(new Date(period.startDate), 'MMM dd')} - {format(new Date(period.endDate), 'MMM dd, yyyy')}
                </Badge>
              </div>
            </div>
          </div>

          {/* Quick Export Options */}
          <div className="space-y-3">
            <h4 className="font-semibold">Quick Export Options</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <Button
                variant="outline"
                onClick={() => handleDirectDownload('csv', 'summary')}
                className="justify-start"
              >
                <FileText className="h-4 w-4 mr-2" />
                CSV Summary
              </Button>
              <Button
                variant="outline"
                onClick={() => handleDirectDownload('csv', 'detailed')}
                className="justify-start"
              >
                <FileText className="h-4 w-4 mr-2" />
                CSV Detailed
              </Button>
              <Button
                variant="outline"
                onClick={() => handleDirectDownload('csv', 'tax')}
                className="justify-start"
              >
                <DollarSign className="h-4 w-4 mr-2" />
                Tax Report
              </Button>
              <Button
                variant="outline"
                onClick={() => handleDirectDownload('csv', 'super')}
                className="justify-start"
              >
                <Settings className="h-4 w-4 mr-2" />
                Superannuation
              </Button>
            </div>
          </div>

          {/* Advanced Export */}
          <div className="space-y-3">
            <h4 className="font-semibold">Advanced Export</h4>
            <div className="flex gap-2">
              <Button
                onClick={() => exportMutation.mutate()}
                disabled={exportMutation.isPending}
                className="flex-1"
              >
                <Download className="h-4 w-4 mr-2" />
                {exportMutation.isPending ? 'Exporting...' : 'Export'}
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  // Mark period as exported
                  const updatePeriod = async () => {
                    await fetch(`/api/payroll/export/${periodId}`, {
                      method: 'POST',
                      headers: {
                        'Content-Type': 'application/json',
                        'user-id': localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')!).id : '1'
                      }
                    });
                  };
                  updatePeriod();
                  toast({
                    title: 'Payroll Exported',
                    description: 'Payroll period marked as exported.',
                  });
                }}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Mark as Exported
              </Button>
            </div>
          </div>

          {/* Export Status */}
          {period.status === 'exported' && (
            <Alert>
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                This payroll period has been exported on {period.exportedAt ? format(new Date(period.exportedAt), 'MMM dd, yyyy') : 'unknown date'}.
              </AlertDescription>
            </Alert>
          )}
        </div>
      </CardContent>
    </Card>
  );
}