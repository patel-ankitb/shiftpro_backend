import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/use-auth";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { ThemeProvider } from "@/contexts/theme-context";
import Dashboard from "@/pages/new-dashboard";
import Login from "@/pages/login";
import Landing from "@/pages/landing";
import NotFound from "@/pages/not-found";
import Employees from "@/pages/employees";
import TimeTracking from "@/pages/time-tracking";
import Templates from "@/pages/templates";
import Admin from "@/pages/admin";
import LeaveManagement from "@/pages/leave-management";
import Payroll from "@/pages/payroll";
import Settings from "@/pages/settings";
import Scheduling from "@/pages/scheduling";
import EmployeeScheduling from "@/pages/employee-scheduling";
import ConditionalScheduling from "@/components/routing/conditional-scheduling";
import SuperAdmin from "@/pages/super-admin";
import RoleManagement from "@/pages/role-management";
import Timesheets from "@/pages/timesheets";
import EnhancedTimesheets from "@/pages/timesheets-enhanced";
import Pricing from "@/pages/pricing";
import About from "@/pages/about";
import Features from "@/pages/features";
import Contact from "@/pages/contact";
import FAQ from "@/pages/faq";
import Terms from "@/pages/terms";
import Privacy from "@/pages/privacy";
import MobileKioskDemo from "@/pages/MobileKioskDemo";
import Profile from "@/pages/profile";
import PublicHolidays from "@/pages/public-holidays";
import PayRateExceptions from "@/pages/pay-rate-exceptions";
import Billing from "@/pages/billing";
import BillingSuccess from "@/pages/billing-success";
import BillingCancel from "@/pages/billing-cancel";
import ChargebeeDemo from "@/pages/chargebee-demo";
import { ReportsPage } from "@/pages/reports";
import { EmployeeDetailedReportPage } from "@/pages/employee-detailed-report";
import ForgotPasswordPage from "@/pages/forgot-password";
import ResetPasswordPage from "@/pages/reset-password";
import OAuthSuccess from "@/pages/oauth-success";
import FeatureScheduling from "@/pages/FeatureSheduling";
import FeatureEmployee from "@/pages/FeatureEmployee"
import { PlanProvider } from "./contexts/plan-context";
import LocationsPage from "./pages/LocationsPage";
import DepartmentsPage from "./pages/DepartmentsPage";
import ShiftTypesPage from "./pages/ShiftTypesPage";
import Layout from "./components/layout/layout";
import { useEffect } from "react";
import { useLocation } from "wouter";
import FeatureTimesheet from "./pages/FeatureTimesheet";
import FeatureBilling from "./pages/FeatureBilling";
import FeatureRoleManagement from "./pages/FeatureRoleManagement";
import FeaturePayrollmanagement from "./pages/FeaturePayrolManagement";
import FeatureRateExceptions from "./pages/FeaturePayRateExceptions";
import FeatureLeaveManagement from "./pages/FeatureLeaveManagement";
import FeatureDepartments from "./pages/FeaturesDepartments";
import FeatureShiftType from "./pages/FeatureShiftType";
import FeatureTemplates from "./pages/FeatureTemplates";
import FeatureReport from "./pages/FeatureReport";
import HelpSupportPage from "./pages/HelpandSupport";


function AuthenticatedApp() {
  return (
     <Layout>
          <Switch>
      <Route path="/" component={Dashboard} />
      <Route path="/dashboard" component={Dashboard} />
      
        <Route path="/roster" component={ConditionalScheduling} />
      
      <Route path="/employees">
        <ProtectedRoute allowedRoles={['super_admin', 'workspace_admin', 'manager']}>
          <Employees />
        </ProtectedRoute>
      </Route>
      
      <Route path="/time-tracking" component={TimeTracking} />
      
      <Route path="/timesheets">
        <ProtectedRoute allowedRoles={['super_admin', 'workspace_admin', 'manager']}>
          <EnhancedTimesheets />
        </ProtectedRoute>
      </Route>
      
      <Route path="/timesheets/legacy">
        <ProtectedRoute allowedRoles={['super_admin', 'workspace_admin', 'manager']}>
          <Timesheets />
        </ProtectedRoute>
      </Route>
      
      <Route path="/leave-management">
        <ProtectedRoute allowedRoles={['super_admin', 'workspace_admin', 'manager', 'employee']}>
          <LeaveManagement />
        </ProtectedRoute>
      </Route>
      
      <Route path="/payroll">
        <ProtectedRoute allowedRoles={['super_admin', 'workspace_admin', 'manager']}>
          <Payroll />
        </ProtectedRoute>
      </Route>
      
      <Route path="/pay-rate-exceptions">
        <ProtectedRoute allowedRoles={['super_admin', 'workspace_admin']}>
          <PayRateExceptions />
        </ProtectedRoute>
      </Route>
      
      <Route path="/templates">
        <ProtectedRoute allowedRoles={['super_admin', 'workspace_admin', 'manager']}>
          <Templates />
        </ProtectedRoute>
      </Route>
      
      <Route path="/locations">
        <ProtectedRoute requiredPermission={{ resource: 'locations', action: 'manage' }}>
          <LocationsPage />
        </ProtectedRoute>
      </Route>

      <Route path="/departments">
        <ProtectedRoute requiredPermission={{ resource: 'locations', action: 'manage' }}>
          <DepartmentsPage />
        </ProtectedRoute>
      </Route>

      <Route path="/shift-type">
        <ProtectedRoute requiredPermission={{ resource: 'locations', action: 'manage' }}>
          <ShiftTypesPage />
        </ProtectedRoute>
      </Route>
      
      <Route path="/super-admin">
        <ProtectedRoute allowedRoles={['super_admin']}>
          <SuperAdmin />
        </ProtectedRoute>
      </Route>
      
      <Route path="/role-management">
        <ProtectedRoute allowedRoles={['super_admin', 'workspace_admin', 'manager']}>
          <RoleManagement />
        </ProtectedRoute>
      </Route>
      
      <Route path="/user-management">
        <ProtectedRoute allowedRoles={['super_admin', 'workspace_admin', 'manager']}>
            <RoleManagement />
        </ProtectedRoute>
      </Route>
      
      <Route path="/settings">
        <ProtectedRoute allowedRoles={['super_admin', 'workspace_admin', 'manager']}>
          <Settings />
        </ProtectedRoute>
      </Route>
      
      <Route path="/public-holidays">
        <ProtectedRoute allowedRoles={['super_admin', 'workspace_admin']}>
          <PublicHolidays />
        </ProtectedRoute>
      </Route>
      
      <Route path="/profile" component={Profile} />
      
      <Route path="/billing">
        <ProtectedRoute allowedRoles={['super_admin', 'workspace_admin']}>
          <Billing />
        </ProtectedRoute>
      </Route>
      
      <Route path="/billing/success" component={BillingSuccess} />
      <Route path="/billing/cancel" component={BillingCancel} />
      
      <Route path="/chargebee-demo">
        <ProtectedRoute allowedRoles={['super_admin', 'workspace_admin']}>
          <ChargebeeDemo />
        </ProtectedRoute>
      </Route>
      <Route path="/pricing" component={Pricing} />
      
      <Route path="/reports">
        <ProtectedRoute allowedRoles={['super_admin', 'workspace_admin', 'manager']}>
          <ReportsPage />
        </ProtectedRoute>
      </Route>
      
      <Route path="/reports/employee-detailed">
        <ProtectedRoute allowedRoles={['super_admin', 'workspace_admin', 'manager']}>
          <EmployeeDetailedReportPage />
        </ProtectedRoute>
      </Route>
      
      <Route path="/mobile-kiosk-demo">
        <ProtectedRoute allowedRoles={['super_admin', 'workspace_admin', 'manager']}>
          <MobileKioskDemo />
        </ProtectedRoute>
      </Route>
      
      <Route component={NotFound} />
    </Switch>
     </Layout>

  );
}

function Router() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <Switch>
        <Route path="/login" component={Login} />
        <Route path="/oauth-success" component={OAuthSuccess} />
        <Route path="/forgot-password" component={ForgotPasswordPage} />
        <Route path="/reset-password" component={ResetPasswordPage} />
        <Route path="/pricing" component={Pricing} />
        <Route path="/billing/success" component={BillingSuccess} />
        <Route path="/billing/cancel" component={BillingCancel} />
        <Route path="/about" component={About} />
        <Route path="/features/scheduling" component={FeatureScheduling} />
        <Route path="/features/employee" component={FeatureEmployee} />
        <Route path="/features/timesheet" component={FeatureTimesheet} />
        <Route path="/features/billing" component={FeatureBilling} />
        <Route path="/features/role-management" component={FeatureRoleManagement} />
        <Route path="/features/payroll-management" component={FeaturePayrollmanagement} />
        <Route path="/features/rate-exceptions" component={FeatureRateExceptions} />
        <Route path="/features/leave-management" component={FeatureLeaveManagement} />
        <Route path="/features/departments" component={FeatureDepartments} />
        <Route path="/features/shifttype" component={FeatureShiftType} />
        <Route path="/features/templates" component={FeatureTemplates} />
        <Route path="/features/reports" component={FeatureReport} />
         <Route path="/help-support" component={HelpSupportPage} />
        <Route path="/contact" component={Contact} />
        <Route path="/faq" component={FAQ} />
        <Route path="/terms" component={Terms} />
        <Route path="/privacy" component={Privacy} />
        <Route component={Landing} />
      </Switch>
    );
  }

  return <AuthenticatedApp />;
}

function App() {
  const ScrollToTop = () => {
    const [location] = useLocation();

    useEffect(() => {
      window.scrollTo(0, 0);
    }, [location]);

    return null;
  };
  return (
    <QueryClientProvider client={queryClient}>
      <PlanProvider>
        <ThemeProvider>
          <TooltipProvider>
            <Toaster />
              <ScrollToTop />
            <Router />
          </TooltipProvider>
        </ThemeProvider>
      </PlanProvider>
    </QueryClientProvider>
  );
}

export default App;
