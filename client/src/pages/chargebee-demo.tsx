import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { CheckCircle, XCircle, Settings, Zap, AlertCircle } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

interface ChargebeeStatus {
  isFullyConfigured: boolean;
  missingComponents: string[];
  existingProductFamilies?: any[];
  existingPlans?: any[];
  missingPlans?: string[];
}

interface ChargebeeStatusResponse {
  success: boolean;
  status: ChargebeeStatus;
  credentials: boolean;
}

export default function ChargebeeDemo() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: statusData, isLoading: statusLoading } = useQuery<ChargebeeStatusResponse>({
    queryKey: ['/api/billing/chargebee-status'],
    refetchInterval: 5000, // Refresh every 5 seconds
  });

  const initializeMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/billing/initialize-chargebee', { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!response.ok) throw new Error('Failed to initialize');
      return response.json();
    },
    onSuccess: (data: any) => {
      toast({
        title: "Chargebee Initialization Completed",
        description: `Mode: ${data.result?.mode || 'completed'}`,
      });
      queryClient.invalidateQueries({ queryKey: ['/api/billing/chargebee-status'] });
    },
    onError: (error: any) => {
      toast({
        title: "Initialization Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const configureMutation = useMutation({
    mutationFn: async () => {
      const response = await fetch('/api/billing/configure-chargebee', { 
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      if (!response.ok) throw new Error('Failed to configure');
      return response.json();
    },
    onSuccess: (data: any) => {
      toast({
        title: "Configuration Generated",
        description: data.message || 'Configuration completed',
      });
    },
    onError: (error: any) => {
      toast({
        title: "Configuration Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const status = statusData?.status;
  const hasCredentials = statusData?.credentials || false;

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold">Chargebee Auto-Configuration Demo</h1>
        <p className="text-muted-foreground">
          Monitor and test the automatic Chargebee configuration system
        </p>
      </div>

      {/* Credentials Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Chargebee Credentials
          </CardTitle>
          <CardDescription>
            API credentials required for automatic configuration
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2">
            {hasCredentials ? (
              <>
                <CheckCircle className="h-5 w-5 text-green-500" />
                <span className="text-green-700 dark:text-green-400">Credentials Configured</span>
                <Badge variant="secondary">CHARGEBEE_SITE & CHARGEBEE_API_KEY found</Badge>
              </>
            ) : (
              <>
                <XCircle className="h-5 w-5 text-orange-500" />
                <span className="text-orange-700 dark:text-orange-400">Mock Mode</span>
                <Badge variant="outline">Credentials not provided</Badge>
              </>
            )}
          </div>
          {!hasCredentials && (
            <div className="mt-4 p-4 bg-orange-50 dark:bg-orange-950/20 rounded-lg">
              <div className="flex items-start gap-2">
                <AlertCircle className="h-5 w-5 text-orange-500 mt-0.5" />
                <div>
                  <p className="text-sm text-orange-800 dark:text-orange-200">
                    To enable real Chargebee integration, add these environment variables:
                  </p>
                  <div className="mt-2 font-mono text-xs bg-orange-100 dark:bg-orange-900/30 p-2 rounded">
                    CHARGEBEE_SITE=your-site-name<br />
                    CHARGEBEE_API_KEY=your-api-key
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Configuration Status */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Configuration Status
            {statusLoading && <div className="h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent" />}
          </CardTitle>
          <CardDescription>
            Real-time status of Chargebee product families and plans
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {status && (
            <>
              <div className="flex items-center gap-2">
                {status.isFullyConfigured ? (
                  <>
                    <CheckCircle className="h-5 w-5 text-green-500" />
                    <span className="text-green-700 dark:text-green-400 font-medium">Fully Configured</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-red-500" />
                    <span className="text-red-700 dark:text-red-400 font-medium">Configuration Incomplete</span>
                  </>
                )}
              </div>

              {status.missingComponents.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Missing Components:</p>
                  <div className="flex flex-wrap gap-2">
                    {status.missingComponents.map((component) => (
                      <Badge key={component} variant="destructive">
                        {component}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}

              {status.missingPlans && status.missingPlans.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Missing Plans:</p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    {status.missingPlans.map((planId) => (
                      <Badge key={planId} variant="outline" className="justify-start">
                        {planId}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Plan Structure */}
      <Card>
        <CardHeader>
          <CardTitle>Plan Structure</CardTitle>
          <CardDescription>
            Complete pricing structure with AUD currency and 20% annual discounts
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            {/* Free Plan */}
            <div className="p-4 border rounded-lg">
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium">Free Plan</h4>
                <Badge>$0 AUD/month</Badge>
              </div>
              <p className="text-sm text-muted-foreground">5 employees, 1 location</p>
            </div>

            {/* Paid Plans */}
            {[
              { name: 'Starter', monthly: 25, annual: 20, employees: 20, locations: 1 },
              { name: 'Business', monthly: 60, annual: 48, employees: 100, locations: 5 },
              { name: 'Enterprise', monthly: 80, annual: 64, employees: 300, locations: '∞' },
            ].map((plan) => (
              <div key={plan.name} className="p-4 border rounded-lg">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-medium">{plan.name} Plans</h4>
                  <div className="flex gap-2">
                    <Badge variant="outline">${plan.monthly} AUD/month</Badge>
                    <Badge variant="secondary">${plan.annual} AUD/month (Annual)</Badge>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground">
                  {plan.employees} employees, {plan.locations} location{plan.locations !== 1 ? 's' : ''}
                  {plan.annual < plan.monthly && (
                    <span className="ml-2 text-green-600 dark:text-green-400">
                      Save 20% annually
                    </span>
                  )}
                </p>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Actions</CardTitle>
          <CardDescription>
            Test the automatic configuration system
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4">
            <Button
              onClick={() => initializeMutation.mutate()}
              disabled={initializeMutation.isPending}
              className="flex items-center gap-2"
            >
              <Zap className="h-4 w-4" />
              {initializeMutation.isPending ? 'Initializing...' : 'Run Auto-Configuration'}
            </Button>

            <Button
              variant="outline"
              onClick={() => configureMutation.mutate()}
              disabled={configureMutation.isPending}
              className="flex items-center gap-2"
            >
              <Settings className="h-4 w-4" />
              {configureMutation.isPending ? 'Generating...' : 'Generate Configuration'}
            </Button>

            <Button
              variant="ghost"
              onClick={() => queryClient.invalidateQueries({ queryKey: ['/api/billing/chargebee-status'] })}
              disabled={statusLoading}
            >
              Refresh Status
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Startup Logs Info */}
      <Card>
        <CardHeader>
          <CardTitle>Startup Auto-Configuration</CardTitle>
          <CardDescription>
            The system automatically configures Chargebee on application startup
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="text-sm">Checks for missing product families and plans</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="text-sm">Creates ShiftPro Workforce Management product family</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="text-sm">Creates all 7 pricing plans with AUD currency</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-4 w-4 text-green-500" />
              <span className="text-sm">Handles errors gracefully with mock mode fallback</span>
            </div>
          </div>
          
          <Separator className="my-4" />
          
          <div className="text-sm text-muted-foreground">
            Check the server logs to see the auto-configuration in action:
            <div className="mt-2 font-mono text-xs bg-muted p-2 rounded">
              🚀 Starting Chargebee initialization...<br />
              📦 Creating product family...<br />
              📋 Creating missing plans...<br />
              ✅ Created plan: Starter Monthly<br />
              ✅ Chargebee initialization completed: auto-configured
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}