import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { CheckCircle, XCircle, AlertTriangle, RefreshCw, Shield, Users } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';

interface PayrollValidationPanelProps {
  periodId: number;
  onValidationComplete?: (isValid: boolean) => void;
}

interface ValidationResult {
  id: string;
  type: 'error' | 'warning' | 'success';
  title: string;
  description: string;
  count?: number;
  affectedEmployees?: string[];
}

export function PayrollValidationPanel({ periodId, onValidationComplete }: PayrollValidationPanelProps) {
  const [validationResults, setValidationResults] = useState<ValidationResult[]>([]);
  const [isValidating, setIsValidating] = useState(false);
  const [validationProgress, setValidationProgress] = useState(0);

  const { data: payrollRecords = [] } = useQuery({
    queryKey: ['/api/payroll/records', periodId],
    queryFn: async () => {
      const response = await fetch(`/api/payroll/records/${periodId}`, {
        headers: { 'user-id': localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')!).id : '1' }
      });
      return response.json();
    },
    enabled: !!periodId
  });

  const { data: employees = [] } = useQuery({
    queryKey: ['/api/employees'],
    queryFn: async () => {
      const response = await fetch('/api/employees', {
        headers: { 'user-id': localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')!).id : '1' }
      });
      return response.json();
    }
  });

  const runValidation = async () => {
    setIsValidating(true);
    setValidationProgress(0);
    setValidationResults([]);

    const results: ValidationResult[] = [];
    const steps = 6;
    let currentStep = 0;

    // Step 1: Check for missing payroll records
    currentStep++;
    setValidationProgress((currentStep / steps) * 100);
    
    const employeeIds = employees.map(emp => emp.id);
    const recordEmployeeIds = payrollRecords.map(record => record.employeeId);
    const missingEmployees = employeeIds.filter(id => !recordEmployeeIds.includes(id));
    
    if (missingEmployees.length > 0) {
      const affectedNames = employees
        .filter(emp => missingEmployees.includes(emp.id))
        .map(emp => `${emp.firstName} ${emp.lastName}`);
      
      results.push({
        id: 'missing-records',
        type: 'error',
        title: 'Missing Payroll Records',
        description: `${missingEmployees.length} employees are missing payroll records for this period.`,
        count: missingEmployees.length,
        affectedEmployees: affectedNames
      });
    } else {
      results.push({
        id: 'complete-records',
        type: 'success',
        title: 'Complete Payroll Records',
        description: 'All employees have payroll records for this period.',
        count: payrollRecords.length
      });
    }

    // Step 2: Check for zero hours
    currentStep++;
    setValidationProgress((currentStep / steps) * 100);
    
    const zeroHoursRecords = payrollRecords.filter(record => 
      (record.regularHours || 0) === 0 && 
      (record.overtimeHours || 0) === 0 &&
      (record.sickHours || 0) === 0 &&
      (record.holidayHours || 0) === 0
    );
    
    if (zeroHoursRecords.length > 0) {
      results.push({
        id: 'zero-hours',
        type: 'warning',
        title: 'Zero Hours Detected',
        description: `${zeroHoursRecords.length} employees have zero hours recorded.`,
        count: zeroHoursRecords.length
      });
    }

    // Step 3: Check for negative pay amounts
    currentStep++;
    setValidationProgress((currentStep / steps) * 100);
    
    const negativePayRecords = payrollRecords.filter(record => 
      (record.grossPay || 0) < 0 || (record.netPay || 0) < 0
    );
    
    if (negativePayRecords.length > 0) {
      results.push({
        id: 'negative-pay',
        type: 'error',
        title: 'Negative Pay Amounts',
        description: `${negativePayRecords.length} employees have negative pay amounts.`,
        count: negativePayRecords.length
      });
    }

    // Step 4: Check for excessive overtime
    currentStep++;
    setValidationProgress((currentStep / steps) * 100);
    
    const excessiveOvertimeRecords = payrollRecords.filter(record => 
      (record.overtimeHours || 0) > 20 // More than 20 hours of overtime
    );
    
    if (excessiveOvertimeRecords.length > 0) {
      results.push({
        id: 'excessive-overtime',
        type: 'warning',
        title: 'Excessive Overtime',
        description: `${excessiveOvertimeRecords.length} employees have more than 20 hours of overtime.`,
        count: excessiveOvertimeRecords.length
      });
    }

    // Step 5: Check for minimum wage compliance
    currentStep++;
    setValidationProgress((currentStep / steps) * 100);
    
    const minimumWage = 23.23; // Australian minimum wage
    const belowMinimumWageRecords = payrollRecords.filter(record => {
      const totalHours = (record.regularHours || 0) + (record.overtimeHours || 0) + (record.sickHours || 0) + (record.holidayHours || 0);
      const effectiveRate = totalHours > 0 ? (record.grossPay || 0) / totalHours : 0;
      return effectiveRate < minimumWage && totalHours > 0;
    });
    
    if (belowMinimumWageRecords.length > 0) {
      results.push({
        id: 'minimum-wage',
        type: 'error',
        title: 'Minimum Wage Violation',
        description: `${belowMinimumWageRecords.length} employees may be paid below minimum wage.`,
        count: belowMinimumWageRecords.length
      });
    }

    // Step 6: Check for tax calculation accuracy
    currentStep++;
    setValidationProgress((currentStep / steps) * 100);
    
    const taxIssuesRecords = payrollRecords.filter(record => 
      (record.grossPay || 0) > 0 && (record.taxDeductions || 0) === 0
    );
    
    if (taxIssuesRecords.length > 0) {
      results.push({
        id: 'tax-issues',
        type: 'warning',
        title: 'Tax Calculation Issues',
        description: `${taxIssuesRecords.length} employees have no tax deductions despite having gross pay.`,
        count: taxIssuesRecords.length
      });
    }

    // Final validation summary
    const errorCount = results.filter(r => r.type === 'error').length;
    const warningCount = results.filter(r => r.type === 'warning').length;
    
    if (errorCount === 0 && warningCount === 0) {
      results.push({
        id: 'validation-complete',
        type: 'success',
        title: 'Validation Complete',
        description: 'All payroll validations passed successfully. Ready for processing.',
        count: payrollRecords.length
      });
    }

    setValidationResults(results);
    setIsValidating(false);
    setValidationProgress(100);
    
    if (onValidationComplete) {
      onValidationComplete(errorCount === 0);
    }
  };

  useEffect(() => {
    if (periodId && payrollRecords.length > 0) {
      runValidation();
    }
  }, [periodId, payrollRecords.length]);

  const getValidationIcon = (type: string) => {
    switch (type) {
      case 'error': return <XCircle className="h-4 w-4 text-red-500" />;
      case 'warning': return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'success': return <CheckCircle className="h-4 w-4 text-green-500" />;
      default: return null;
    }
  };

  const getValidationBadge = (type: string) => {
    switch (type) {
      case 'error': return <Badge variant="destructive">Error</Badge>;
      case 'warning': return <Badge variant="secondary">Warning</Badge>;
      case 'success': return <Badge variant="default">Success</Badge>;
      default: return null;
    }
  };

  const hasErrors = validationResults.some(r => r.type === 'error');
  const hasWarnings = validationResults.some(r => r.type === 'warning');

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="h-5 w-5" />
          Payroll Validation
        </CardTitle>
        <CardDescription>
          Automated validation checks to ensure payroll accuracy and compliance
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Validation Progress */}
          {isValidating && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <RefreshCw className="h-4 w-4 animate-spin" />
                <span className="text-sm">Running validation checks...</span>
              </div>
              <Progress value={validationProgress} className="w-full" />
            </div>
          )}

          {/* Validation Summary */}
          {!isValidating && validationResults.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
                <div className="flex items-center gap-2">
                  <XCircle className="h-5 w-5 text-red-500" />
                  <span className="font-semibold text-red-900 dark:text-red-100">
                    {validationResults.filter(r => r.type === 'error').length} Errors
                  </span>
                </div>
              </div>
              <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-yellow-500" />
                  <span className="font-semibold text-yellow-900 dark:text-yellow-100">
                    {validationResults.filter(r => r.type === 'warning').length} Warnings
                  </span>
                </div>
              </div>
              <div className="p-4 bg-green-50 dark:bg-green-900/20 rounded-lg">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <span className="font-semibold text-green-900 dark:text-green-100">
                    {validationResults.filter(r => r.type === 'success').length} Passed
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Validation Results */}
          {validationResults.length > 0 && (
            <div className="space-y-3">
              {validationResults.map((result) => (
                <Alert key={result.id} className={
                  result.type === 'error' ? 'border-red-200 bg-red-50 dark:bg-red-900/20' :
                  result.type === 'warning' ? 'border-yellow-200 bg-yellow-50 dark:bg-yellow-900/20' :
                  'border-green-200 bg-green-50 dark:bg-green-900/20'
                }>
                  <div className="flex items-center gap-2">
                    {getValidationIcon(result.type)}
                    <AlertDescription className="flex-1">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="font-semibold">{result.title}</span>
                          <p className="text-sm text-muted-foreground mt-1">
                            {result.description}
                          </p>
                          {result.affectedEmployees && result.affectedEmployees.length > 0 && (
                            <p className="text-sm text-muted-foreground mt-1">
                              Affected: {result.affectedEmployees.join(', ')}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {result.count && (
                            <Badge variant="outline">{result.count}</Badge>
                          )}
                          {getValidationBadge(result.type)}
                        </div>
                      </div>
                    </AlertDescription>
                  </div>
                </Alert>
              ))}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2">
            <Button 
              onClick={runValidation} 
              disabled={isValidating}
              variant="outline"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              {isValidating ? 'Validating...' : 'Re-run Validation'}
            </Button>
            
            {!hasErrors && (
              <Button className="bg-green-600 hover:bg-green-700">
                <CheckCircle className="h-4 w-4 mr-2" />
                Approve Payroll
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}