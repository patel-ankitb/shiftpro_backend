import { useState, useEffect, useMemo } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FileText } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MobileNav } from '@/components/layout/mobile-nav';
import { useAuth } from '@/hooks/use-auth';
import { useToast } from '@/hooks/use-toast';
import PayrollIntegrationManager from '@/components/payroll/PayrollIntegrationManager';
import { PayrollExportPanel } from '@/components/payroll/PayrollExportPanel';
import { NewPeriodModal } from '@/components/payroll/NewPeriodModal';
import { PayrollOverview } from '@/components/payroll/PayrollOverview';
import { PayrollHistory } from '@/components/payroll/PayrollHistory';
import moment from 'moment-timezone';

interface PayrollPeriod {
  id: number;
  workplaceId: number;
  startDate: Date;
  endDate: Date;
  payDate: Date;
  status: 'draft' | 'calculated' | 'processed' | 'exported';
  totalEmployees: number;
  totalRegularHours: number;
  totalOvertimeHours: number;
  totalGrossPay: number;
  exportedAt?: Date;
  createdAt: Date;
}

export default function PayrollPage() {

  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [selectedPeriodId, setSelectedPeriodId] = useState<number | null>(null);
  const [activeTab, setActiveTab] = useState('current');
  const [exportingPeriod, setExportingPeriod] = useState<PayrollPeriod | null>(null);

  const timeZone = user?.workPlaceTz || "Australia/Melbourne";

  const { data: payrollPeriods = [] } = useQuery({  
    queryKey: ['/api/payroll/periods'],
    queryFn: async () => {
      const response = await fetch('/api/payroll/periods', {
        headers: { 'user-id': user?.id?.toString() || '1' }
      });
      return response.json();
    },
    enabled: !!user
  });
 

  const updatedPayrollPeriods = useMemo(
    () => 
      payrollPeriods?.map((p: any) => {
        const totalHours = [
          p.totalRegularHours,
          p.totalOvertimeHours,
          p.totalHolidayHours,
          p.totalExceptionHours,
        ].reduce((sum, h) => sum + (h || 0), 0);

        return {
          ...p,
          period: `${moment.tz(p.startDate, timeZone).format("MMM DD")} - ${moment
            .tz(p.endDate, timeZone)
            .format("MMM DD, YYYY")}`,
          totalHours,
        };
      }),
    [payrollPeriods, timeZone]
  );
 
  const handleViewPeriod = (period: PayrollPeriod) => {
    setSelectedPeriodId(period.id);
    setActiveTab('current');
  };  

  const handleExportPeriod = (period: PayrollPeriod) => {
    setExportingPeriod(period);
  };

  const handleDelete = (periodId: number) => {
    deletePayrollPeriodMutation.mutate(periodId);
  };
  
  // select the latest period by default
  useEffect(() => {
    if (!payrollPeriods?.length) return;

    // Only select if none selected? Or always auto-select latest?
    if (!selectedPeriodId) {
      setSelectedPeriodId(
        payrollPeriods
          .reduce((latest, curr) =>
            moment(curr.createdAt).isAfter(latest.createdAt) ? curr : latest
          ).id
      );
    }
  }, [payrollPeriods])

  const currentPeriod = useMemo(
    () => payrollPeriods.find(p => p.id === selectedPeriodId) || null,
    [payrollPeriods, selectedPeriodId]
  );

  const { data: payrollRecords = [] } = useQuery({
    queryKey: ['/api/payroll/records', selectedPeriodId],
    queryFn: async () => {
      const res = await fetch(`/api/payroll/records/${selectedPeriodId}`, {
        headers: { 'user-id': user?.id?.toString() || '1' }
      });
      return res.json();
    },
    enabled: !!user && !!selectedPeriodId
  });

  const payrollPeriodMap = useMemo(
    () => new Map(payrollPeriods.map(p => [p.id, p])),
    [payrollPeriods]
  );

  const updatedPayrollRecords = useMemo(
    () =>
      Array.isArray(payrollRecords)
        ? payrollRecords.map((record: any) => ({
          ...record,
          employee: `${record.employee?.firstName ?? "-"} ${record.employee?.lastName ?? "-"}`,
          employeeData: record.employee || null,
          period: payrollPeriodMap.get(record.periodId) || null
        }))
        : [],
    [payrollRecords, payrollPeriodMap]
  );  

  // Add calculate payroll mutation
  const calculatePayrollMutation = useMutation({
    mutationFn: async (periodId: number) => {
      const response = await fetch(`/api/payroll/calculate/${periodId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'user-id': user?.id?.toString() || '1'
        }
      });
      if (!response.ok) {
        throw new Error('Failed to calculate payroll');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Payroll has been calculated successfully',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/payroll/periods'] });
      queryClient.invalidateQueries({ queryKey: ['/api/payroll/records'] });
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to calculate payroll',
        variant: 'destructive',
      });
    }
  });

  // Add delete payroll period mutation
  const deletePayrollPeriodMutation = useMutation({
    mutationFn: async (periodId: number) => {
      const response = await fetch(`/api/payroll/periods/${periodId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          'user-id': user?.id?.toString() || '1'
        }
      });
      if (!response.ok) {
        throw new Error('Failed to delete payroll period');
      }
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: 'Success',
        description: 'Payroll period has been deleted successfully',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/payroll/periods'] });
      // If the deleted period was selected, clear the selection
      if (selectedPeriodId && payrollPeriods.find(p => p.id === selectedPeriodId)) {
        setSelectedPeriodId(null);
      }
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete payroll period',
        variant: 'destructive',
      });
    }
  });

  return (
    <div className="flex h-screen bg-background">
      <div className="flex-1 flex flex-col overflow-hidden">
         <header className="bg-card shadow-sm border-b border-border px-6 pt-4 pb-2">
           <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold">Payroll Management</h1>
                <p className="text-sm text-muted-foreground">
                  Manage payroll calculations, export data, and sync with accounting systems
                </p>
              </div>
              <div className="flex gap-2">
                
                <NewPeriodModal
                  onPeriodCreated={(periodId) => {
                    // Auto-select the newly created period
                    calculatePayrollMutation.mutate(periodId)
                    setSelectedPeriodId(periodId);
                  }}
                >
                  <Button>
                    <FileText className="h-4 w-4 mr-2" />
                    New Period
                  </Button>
                </NewPeriodModal>
              </div>
            </div>
       </header>
        <main className="flex-1 overflow-y-auto">
          <div className=" p-4">
   
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="current">Period Overview</TabsTrigger>
                <TabsTrigger value="history">History</TabsTrigger>
                <TabsTrigger value="integrations">Integrations</TabsTrigger>
              </TabsList>

              <TabsContent value="current" className="space-y-6">
                <PayrollOverview
                  currentPeriod={currentPeriod}
                  payrollPeriods={payrollPeriods}
                  selectedPeriodId={selectedPeriodId}
                  setSelectedPeriodId={setSelectedPeriodId}
                  timeZone={timeZone}
                  payrollRecords={updatedPayrollRecords}
                  onCalculate={(id) => calculatePayrollMutation.mutate(id)}
                  isCalculating={calculatePayrollMutation.isPending}
                />
              </TabsContent>

              <TabsContent value="history" className="space-y-6">
                <PayrollHistory
                  payrollPeriods={updatedPayrollPeriods}
                  timeZone={timeZone}
                  onView={handleViewPeriod}
                  onDelete={handleDelete}
                  onExport={handleExportPeriod}
                />
              </TabsContent>

              <TabsContent value="integrations" className="space-y-6">
                <PayrollIntegrationManager
                  workplaceId={user?.workplaceId || 1}
                  payrollCalculations={[]}
                />
              </TabsContent>
            </Tabs>
          </div>
        </main>
      </div>
      <MobileNav />
      
      {/* Export Period Modal */}
      <Dialog open={!!exportingPeriod} onOpenChange={() => setExportingPeriod(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              Export Payroll Data
            </DialogTitle>
            <DialogDescription>
              {exportingPeriod && (
                <>
                  Export data for period:{" "}
                  {moment
                    .tz(exportingPeriod.startDate, timeZone)
                    .format("MMM DD")}{" "}
                  -{" "}
                  {moment
                    .tz(exportingPeriod.endDate, timeZone)
                    .format("MMM DD, YYYY")}
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            {exportingPeriod && (
              <PayrollExportPanel 
                periodId={exportingPeriod.id}
                period={exportingPeriod}
                payrollRecords={payrollRecords}
                onExportComplete={() => setExportingPeriod(null)}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

