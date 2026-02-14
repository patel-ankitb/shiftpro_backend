import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { ExternalLink, CheckCircle, AlertTriangle, Download, RefreshCw, User, Settings } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import clsx from 'clsx';

interface PayrollCalculation {
  employeeId: number;
  period: { start: Date; end: Date };
  regularHours: number;
  overtimeHours: number;
  penaltyHours: { saturday: number; sunday: number; publicHoliday: number };
  casualLoading: number;
  totalPay: number;
  breakdown: any[];
}

interface PayrollIntegrationManagerProps {
  workplaceId: number;
  payrollCalculations?: PayrollCalculation[];
}

export default function PayrollIntegrationManager({ workplaceId, payrollCalculations = [] }: PayrollIntegrationManagerProps) {
  const [testingConnection, setTestingConnection] = useState<{ [key: string]: boolean }>({});
  const [connectionStatus, setConnectionStatus] = useState<{ [key: string]: boolean | null }>({});
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Test connection mutation
  const testConnectionMutation = useMutation({
    mutationFn: async ({ integration }: { integration: 'xero' | 'myob' }) => {
      const response = await apiRequest('/api/integrations/test-connection', 'POST', { integration });
      return await response.json();
    },
    onSuccess: (data, variables) => {
      setConnectionStatus(prev => ({ ...prev, [variables.integration]: data.connected }));
      toast({
        title: data.connected ? 'Connection Successful' : 'Connection Failed',
        description: data.connected ? 
          `${variables.integration.toUpperCase()} integration is working correctly` : 
          `Unable to connect to ${variables.integration.toUpperCase()}. Please check your settings.`,
        variant: data.connected ? 'default' : 'destructive'
      });
    },
    onError: (error, variables) => {
      setConnectionStatus(prev => ({ ...prev, [variables.integration]: false }));
      toast({
        title: 'Connection Error',
        description: `Failed to test ${variables.integration.toUpperCase()} connection: ${error.message}`,
        variant: 'destructive'
      });
    },
    onSettled: (data, error, variables) => {
      setTestingConnection(prev => ({ ...prev, [variables.integration]: false }));
    }
  });

  // Export payroll mutation
  const exportPayrollMutation = useMutation({
    mutationFn: async ({ integration, format = 'csv' }: { integration: 'xero' | 'myob'; format?: string }) => {
      const response = await fetch('/api/integrations/export-payroll', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'user-id': '1'
        },
        body: JSON.stringify({ payrollCalculations, integration, format })
      });
      
      if (format === 'csv') {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${integration}-payroll-export.csv`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
        return { success: true };
      } else {
        return await response.json();
      }
    },
    onSuccess: (data, variables) => {
      toast({
        title: 'Export Successful',
        description: `Payroll data exported to ${variables.integration.toUpperCase()} successfully`,
      });
    },
    onError: (error, variables) => {
      toast({
        title: 'Export Failed',
        description: `Failed to export to ${variables.integration.toUpperCase()}: ${error.message}`,
        variant: 'destructive'
      });
    }
  });

  // Sync payroll mutation
  const syncPayrollMutation = useMutation({
    mutationFn: async ({ integration }: { integration: 'xero' | 'myob' }) => {
      const response = await apiRequest('/api/integrations/sync-payroll', 'POST', { integration, payrollCalculations });
      return await response.json();
    },
    onSuccess: (data, variables) => {
      toast({
        title: 'Sync Successful',
        description: `Payroll data synced to ${variables.integration.toUpperCase()} successfully`,
      });
    },
    onError: (error, variables) => {
      toast({
        title: 'Sync Failed',
        description: `Failed to sync to ${variables.integration.toUpperCase()}: ${error.message}`,
        variant: 'destructive'
      });
    }
  });

  // Get auth URL mutation
  const getAuthUrlMutation = useMutation({
    mutationFn: async ({ integration }: { integration: 'xero' | 'myob' }) => {
      const response = await apiRequest(`/api/integrations/${integration}/auth-url`, 'GET');
      return await response.json();
    },
    onSuccess: (data, variables) => {
      window.open(data.authUrl, '_blank');
      toast({
        title: 'Authentication Required',
        description: `Please complete the OAuth flow in the new window to connect ${variables.integration.toUpperCase()}`,
      });
    },
    onError: (error, variables) => {
      toast({
        title: 'Authentication Error',
        description: `Failed to get auth URL for ${variables.integration.toUpperCase()}: ${error.message}`,
        variant: 'destructive'
      });
    }
  });

  const handleTestConnection = async (integration: 'xero' | 'myob') => {
    setTestingConnection(prev => ({ ...prev, [integration]: true }));
    testConnectionMutation.mutate({ integration });
  };

  const handleExportPayroll = async (integration: 'xero' | 'myob', format: string = 'csv') => {
    if (payrollCalculations.length === 0) {
      toast({
        title: 'No Data',
        description: 'No payroll calculations available to export',
        variant: 'destructive'
      });
      return;
    }
    exportPayrollMutation.mutate({ integration, format });
  };

  const handleSyncPayroll = async (integration: 'xero' | 'myob') => {
    if (payrollCalculations.length === 0) {
      toast({
        title: 'No Data',
        description: 'No payroll calculations available to sync',
        variant: 'destructive'
      });
      return;
    }
    syncPayrollMutation.mutate({ integration });
  };

  const handleAuthenticate = async (integration: 'xero' | 'myob') => {
    getAuthUrlMutation.mutate({ integration });
  };

  const renderConnectionStatus = (integration: 'xero' | 'myob') => {
    const status = connectionStatus[integration];
    
    if (status === null) {
      return <Badge variant="outline">Not Tested</Badge>;
    }
    
    return (
      <Badge variant={status ? "default" : "destructive"}>
        {status ? (
          <>
            <CheckCircle className="w-3 h-3 mr-1" />
            Connected
          </>
        ) : (
          <>
            <AlertTriangle className="w-3 h-3 mr-1" />
            Not Connected
          </>
        )}
      </Badge>
    );
  };

  const renderIntegrationCard = (
    integration: 'xero' | 'myob',
    title: string,
    description: string
  ) => {
    const isComingSoon = true; // toggle later

    return (
      <Card key={integration} className="relative overflow-hidden">
        {/* Main content */}
        <div
          className={clsx(
            "transition-all",
            isComingSoon && "blur-sm pointer-events-none select-none"
          )}
        >
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  {title}
                  <ExternalLink className="w-4 h-4" />
                </CardTitle>
                <CardDescription>{description}</CardDescription>
              </div>
              {renderConnectionStatus(integration)}
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleTestConnection(integration)}
                disabled
              >
                Test Connection
              </Button>

              <Button
                size="sm"
                variant="outline"
                disabled
              >
                <Settings className="w-4 h-4 mr-2" />
                Authenticate
              </Button>
            </div>

            <Separator />

            <div className="space-y-2">
              <h4 className="text-sm font-medium">Payroll Operations</h4>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" disabled>
                  <Download className="w-4 h-4 mr-2" />
                  Export CSV
                </Button>

                <Button size="sm" disabled>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Sync Data
                </Button>
              </div>
            </div>
          </CardContent>
        </div>

        {/* Coming Soon Overlay */}
        {isComingSoon && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm">
            <div className="text-center space-y-2">
              <span className="inline-block rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 px-3 py-1 text-xs font-semibold">
                Coming Soon
              </span>
              <p className="text-sm text-muted-foreground">
                {title} integration will be available shortly
              </p>
            </div>
          </div>
        )}
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Payroll Integrations</h2>
          <p className="text-muted-foreground">
            Connect and sync payroll data with external accounting systems
          </p>
        </div>
      </div>

      {payrollCalculations.length === 0 && (
        <Alert>
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            No payroll calculations available. Process a payroll period to enable export and sync operations.
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {renderIntegrationCard('xero', 'Xero', 'Sync payroll data with Xero accounting software')}
        {renderIntegrationCard('myob', 'MYOB', 'Sync payroll data with MYOB AccountRight')}
      </div>

      {payrollCalculations.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Bulk Operations</CardTitle>
            <CardDescription>
              Perform operations across all enabled integrations
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() => {
                  // Export to all enabled integrations
                  ['xero', 'myob'].forEach(integration => {
                    handleExportPayroll(integration as 'xero' | 'myob', 'csv');
                  });
                }}
                disabled={exportPayrollMutation.isPending}
              >
                <Download className="w-4 h-4 mr-2" />
                Export All
              </Button>
              
              <Button
                onClick={() => {
                  // Sync to all enabled integrations
                  ['xero', 'myob'].forEach(integration => {
                    handleSyncPayroll(integration as 'xero' | 'myob');
                  });
                }}
                disabled={syncPayrollMutation.isPending}
              >
                <Sync className="w-4 h-4 mr-2" />
                Sync All
              </Button>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
