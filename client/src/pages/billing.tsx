import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import {
  CreditCard,
  Calendar,
  Download,
  ExternalLink,
  AlertCircle,
  CheckCircle,
  Mail,
  Phone,
  Settings,
  Info,
  Clock,
  DollarSign,
  FileText,
  ArrowRight,
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
// Lightweight date formatter
const formatDate = (dateString: string) => {
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};
import Sidebar from "@/components/layout/sidebar";
import MobileNav from "@/components/layout/mobile-nav";
import { useEffect } from "react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Billing() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const {
    data: billing,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["/api/billing/subscription"],
    retry: false,
  });

  const { data: portalConfig, isError: portalConfigError } = useQuery({
    queryKey: ["/api/billing/portal-config"],
    retry: false,
    enabled: !!billing,
  });


  const cancelMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("/api/billing/cancel", "POST");
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Subscription Cancelled",
        description:
          "Your subscription will remain active until the end of your billing period.",
      });
      queryClient.invalidateQueries({
        queryKey: ["/api/billing/subscription"],
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to cancel subscription",
        variant: "destructive",
      });
    },
  });

  const portalMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("/api/billing/portal-session", "POST");
      return response.json();
    },
    onSuccess: (data) => {
      window.open(data.access_url, "_blank");
    },
    onError: (error: any) => {
      let errorMessage = "Failed to open billing portal";
      let errorTitle = "Portal Error";

      if (error?.userMessage) {
        errorMessage = error.userMessage;
      } else if (error?.message) {
        errorMessage = error.message;
      }

      if (error?.errorType === "configuration") {
        errorTitle = "Portal Configuration Required";
      }

      toast({
        title: errorTitle,
        description: errorMessage,
        variant: "destructive",
      });
    },
  });

  const getPortalStatus = () => {
    if (portalConfigError) {
      return {
        available: false,
        checking: false,
        reason: "check_failed",
        message:
          "Unable to verify portal configuration. Please contact support.",
      };
    }
    if (!portalConfig) return { available: false, checking: true };
    return { ...portalConfig, checking: false };
  };

  const portalStatus = getPortalStatus();

  function formatSubscriptionStatus(status: string): string {
    const map: Record<string, string> = {
      future: "Upcoming",
      in_trial: "Trial",
      active: "Active",
      non_renewing: "Non-Renewing",
      paused: "Paused",
      cancelled: "Cancelled",
      transferred: "Transferred",
    };

    return map[status] || "Unknown";
  }

  if ((error || !billing ) && !isLoading) {
    return (
      <div className="h-screen flex bg-background">
        {/* <Sidebar /> */}
        <div className="flex-1 overflow-auto p-6">
          <div className="max-w-4xl mx-auto">
            <Card className="border-2 border-dashed">
              <CardHeader className="text-center pb-4">
                <div className="mx-auto w-12 h-12 rounded-full bg-orange-100 dark:bg-orange-900/20 flex items-center justify-center mb-4">
                  <AlertCircle className="h-6 w-6 text-orange-600 dark:text-orange-400" />
                </div>
                <CardTitle className="text-2xl">
                  No Active Subscription
                </CardTitle>
                <CardDescription className="text-base">
                  Get started with ShiftPro to unlock all features and
                  streamline your workforce management.
                </CardDescription>
              </CardHeader>
              <CardContent className="text-center">
                <Link href="/pricing">
                  <Button size="lg" className="gap-2">
                    View Pricing Plans
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </div>
        </div>
        <MobileNav />
      </div>
    );
  }

 

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'trial': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'cancelled': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'past_due': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "active":
        return <CheckCircle className="h-4 w-4" />;
      case "trial":
        return <Clock className="h-4 w-4" />;
      case "cancelled":
        return <AlertCircle className="h-4 w-4" />;
      case "past_due":
        return <AlertCircle className="h-4 w-4" />;
      default:
        return <Info className="h-4 w-4" />;
    }
  };

  const openPortal = async () => {
    try {
      const cb = (window as any).Chargebee.init({ site: "shiftpro" });

      // Set portal session FIRST
      cb.setPortalSession(async () => {
        const res = await apiRequest("/api/billing/portal-session", "POST");
        const data = await res.json();
        return data;
      });

      // Then create portal
      const portal = cb.createChargebeePortal();

      // Open it
      await portal.open({
        close: () => {
          console.log("Portal closed");
        },
      });
    } catch (err: any) {
      console.error("Failed to open billing portal:", err);
    }
  };

  return (
    <div className="h-screen flex bg-background">
      {/* <Sidebar /> */}
     <div className="flex-1 flex flex-col overflow-hidden">

       <header className="bg-card shadow-sm border-b border-border px-6 pt-4 pb-2">
        
            <h1 className="text-2xl font-bold">
              Billing & Subscription
            </h1>
            <p className="text-sm text-muted-foreground">
              Manage your subscription, billing history, and payment methods
            </p>
         
                  </header>
     <main className="flex-1 flex flex-col overflow-y-auto m-4 gap-4">
       
          {/* Status Alerts */}
          {billing?.subscription.status === "trial_warning" && (
            <Alert className="border-orange-200 bg-orange-50 dark:bg-orange-950/30 dark:border-orange-900">
              <AlertCircle className="h-5 w-5 text-orange-600" />
              <AlertDescription className="text-orange-800 dark:text-orange-200">
                <span className="font-semibold">Trial ending soon.</span> Please
                configure a payment method to avoid service interruption.
              </AlertDescription>
            </Alert>
          )}

          {billing?.subscription.status === "nomethod_warning" && (
            <Alert className="border-red-200 bg-red-50 dark:bg-red-950/30 dark:border-red-900">
              <AlertCircle className="h-5 w-5 text-red-600" />
              <AlertDescription className="text-red-800 dark:text-red-200">
                <span className="font-semibold">Action required.</span> Please
                add a payment method to continue using the service.
              </AlertDescription>
            </Alert>
          )}

          {/* Main Subscription Card */}
          {isLoading ? <BillingSkeleton /> : <> <Card>
            <div className="bg-gradient-to-br from-primary/5 via-primary/3 to-transparent p-5 border-b">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg">
                      <CreditCard className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <h2 className="text-xl font-semibold">
                        Current Subscription
                      </h2>
                      <p className="text-sm text-muted-foreground">
                        Active plan and billing details
                      </p>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  {portalStatus.available ? (
                    <Button
                      size="lg"
                      onClick={openPortal}
                      disabled={portalMutation.isPending}
                      data-testid="button-manage-billing"
                      className="gap-2"
                    >
                      <Settings className="h-4 w-4" />
                      {portalMutation.isPending
                        ? "Opening..."
                        : "Manage Billing"}
                    </Button>
                  ) : portalStatus.checking ? (
                    <Button size="lg" disabled className="gap-2">
                      <Settings className="h-4 w-4 animate-spin" />
                      Checking Status...
                    </Button>
                  ) : (
                    <Button
                      size="lg"
                      variant="outline"
                      asChild
                      data-testid="button-contact-billing"
                      className="gap-2"
                    >
                      <a href="mailto:billing@shiftpro.com.au">
                        <Mail className="h-4 w-4" />
                        Contact Support
                      </a>
                    </Button>
                  )}
                </div>
              </div>
            </div>

            <CardContent className="p-6">
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                {/* Plan Details */}
                <div className="space-y-1">
                  <div className="text-sm text-muted-foreground flex items-center gap-1.5">
                    <FileText className="h-3.5 w-3.5" />
                    Plan
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-semibold">
                      {billing?.subscription.planName}
                    </span>
                    <Badge
                      variant="outline"
                      className={`${getStatusColor(
                        billing?.subscription.subscriptionStatus
                      )} border-0 gap-1`}
                    >
                      {getStatusIcon(billing?.subscription.subscriptionStatus)}
                      <span>
                        {formatSubscriptionStatus(
                          billing?.subscription.subscriptionStatus
                        )}
                      </span>
                    </Badge>
                  </div>
                </div>

                {/* Billing Cycle */}
                <div className="space-y-1">
                  <div className="text-sm text-muted-foreground flex items-center gap-1.5">
                    <Calendar className="h-3.5 w-3.5" />
                    Billing Cycle
                  </div>
                  <div className="text-lg font-semibold capitalize">
                    {billing?.subscription.billingCycle}
                  </div>
                </div>

                {/* Next Billing */}
                <div className="space-y-1">
                  <div className="text-sm text-muted-foreground flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" />
                    {billing?.subscription.subscriptionStatus === "in_trial"
                      ? "Trial Ends"
                      : "Next Billing"}
                  </div>
                  <div className="text-lg font-semibold">
                    {formatDate(
                      billing?.subscription.subscriptionStatus === "in_trial" &&
                        billing?.subscription.trialEnd
                        ? billing?.subscription.trialEnd
                        : billing?.subscription.currentTermEnd
                    )}
                  </div>
                </div>

                {/* Payment Status */}
                <div className="space-y-1">
                  <div className="text-sm text-muted-foreground flex items-center gap-1.5">
                    <DollarSign className="h-3.5 w-3.5" />
                    Payment Status
                  </div>
                  <div className="flex items-center gap-2">
                    {billing?.subscription?.invoiceStatus === "paid" ? (
                      <>
                        <CheckCircle className="h-4 w-4 text-green-600" />
                        <span className="text-lg font-semibold text-green-600">
                          Paid
                        </span>
                      </>
                    ) : billing?.subscription?.invoiceStatus === "payment_due" ? (
                      <>
                        <AlertCircle className="h-4 w-4 text-orange-600" />
                        <span className="text-lg font-semibold text-orange-600">
                          Due
                        </span>
                      </>
                    ) : (
                      <>
                        <AlertCircle className="h-4 w-4 text-red-600" />
                        <span className="text-lg font-semibold text-red-600">
                          Unpaid
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Additional Status Messages */}
              {(billing?.subscription.invoiceStatus === "payment_due" ||
                billing?.subscription.invoiceStatus === "not_paid") && (
                <div className="mt-6 p-4 rounded-lg bg-orange-50 dark:bg-orange-950/30 border border-orange-200 dark:border-orange-900">
                  <div className="flex gap-3">
                    <AlertCircle className="h-5 w-5 text-orange-600 flex-shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-medium text-orange-900 dark:text-orange-100">
                        Payment Action Required
                      </p>
                      <p className="text-sm text-orange-800 dark:text-orange-200">
                        {billing?.subscription.invoiceStatus === "payment_due"
                          ? "Your last invoice payment is due. Please update your payment method to avoid service interruption."
                          : "Your last invoice is unpaid. Access may be restricted until payment is received."}
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Portal Configuration Alert */}
          {!portalStatus.available && !portalStatus.checking && (
            <Alert>
              <Info className="h-4 w-4" />
              <AlertDescription>
                {(portalStatus as any).message}
              </AlertDescription>
            </Alert>
          )}

          {/* Help & Support Card */}
          <Card>
            <CardHeader>
              <CardTitle>Need Help?</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                Have questions about your billing or subscription? We're here to
                help.
              </p>
              <div className="flex space-x-4">
                <Button variant="outline" asChild>
                  <a href="mailto:billing@shiftpro.com.au">
                    Contact Billing Support
                  </a>
                </Button>
                {/* <Link href="/support">
                  <Button variant="outline">Visit Help Center</Button>
                </Link> */}
              </div>
            </CardContent>
          </Card>
         </>
         }
   
     </main>
      
      </div>
      <MobileNav />
    </div>
  );
}

export function BillingSkeleton() {
  return (
    <div className="space-y-6">
      {/* --- Current Subscription Card --- */}
      <div className="border rounded-xl p-6 space-y-6">
        {/* Title */}
        <div className="flex justify-between">
          {/* Manage Billing Button */}
          <Skeleton className="h-6 w-48 " />
          <div className="flex justify-end">
            <Skeleton className="h-10 w-40 rounded-lg" />
          </div>
        </div>
      

        {/* 4 Columns */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {/* Plan */}
          <div className="space-y-2">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-5 w-24" />
          </div>

          {/* Billing Cycle */}
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-5 w-28" />
          </div>

          {/* Trial Ends */}
          <div className="space-y-2">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-5 w-32" />
          </div>

          {/* Payment Status */}
          <div className="space-y-2">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-5 w-20" />
          </div>
        </div>

      
      </div>

      {/* --- Need Help Card --- */}
      <div className="border rounded-xl p-6 space-y-4">
        {/* Title */}
        <Skeleton className="h-6 w-32" />

        {/* Description Lines */}
        <Skeleton className="h-4 w-64" />
        <Skeleton className="h-4 w-48" />

        {/* Button */}
        <Skeleton className="h-10 w-48 rounded-lg" />
      </div>
    </div>
  );
}
