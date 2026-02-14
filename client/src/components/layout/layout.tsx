// src/components/layout/Layout.jsx

import { usePlan } from "@/contexts/plan-context";
import Sidebar from "./sidebar";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";

export default function Layout({ children }) {
  const { user} = useAuth();
  const { isLoading, plan } = usePlan();
  const [location] = useLocation();
  // Show loading state
  if (isLoading) {
    return (
      <div className="flex min-h-screen h-screen overflow-hidden bg-background">
        <Sidebar isLoading={isLoading} />
        <main className="flex-1 overflow-auto">
          <div className="h-full flex items-center justify-center">
            <div className="text-center space-y-4">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
              <div>
                <h3 className="text-lg font-medium">Checking Module Access</h3>
                <p className="text-muted-foreground text-sm">
                  Verifying your accessible modules and permissions...
                </p>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Show plan not accessible state
  if (plan && !plan?.isPlanAccessible && location && location !== "/billing" && location !== "/pricing"  && user && 'role' in user && user.role !== "super_admin" && !isLoading) {
    return (
      <div className="flex min-h-screen h-screen overflow-hidden bg-background">
        <Sidebar isLoading={isLoading} />
        <main className="flex-1 overflow-auto">
          <div className="h-full flex items-center justify-center">
            <div className="text-center space-y-6 max-w-md mx-auto p-6">
              <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto">
                <svg className="w-8 h-8 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
              </div>
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-2">Access Restricted</h2>
                <p className="text-muted-foreground">
                  Your current plan doesn't include access to this application.
                  Please upgrade your plan or contact your administrator for access.
                </p>
              </div>
              <div className="space-y-3">
                <button
                  onClick={() => window.location.href = 'mailto:support@shiftpro.com'}
                  className="w-full border border-border py-2 px-4 rounded-md hover:bg-muted transition-colors"
                >
                  Contact Support
                </button>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  // Normal state - user has access
  return (
    <div className="flex min-h-screen h-screen overflow-hidden bg-background">
      <Sidebar isLoading={isLoading} />
      <main className="flex-1 overflow-auto">
        {children}
      </main>
    </div>
  );
}
