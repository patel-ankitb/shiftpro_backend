import { useAuth } from "@/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";
import { useLocation } from "wouter";
import { useEffect } from "react";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPermission?: {
    resource: string;
    action: string;
  };
  allowedRoles?: string[];
  fallbackPath?: string;
}

export function ProtectedRoute({ 
  children, 
  requiredPermission, 
  allowedRoles,
  fallbackPath = "/" 
}: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const { hasPermission } = usePermissions();
  const [, setLocation] = useLocation();

  useEffect(() => {
    // Don't redirect while still loading user data
    if (loading) return;
    
    if (!user) {
      setLocation("/login");
      return;
    }

    // Check role-based access
    if (allowedRoles && !allowedRoles.includes(user.role)) {
      setLocation(fallbackPath);
      return;
    }

    // Check permission-based access
    if (requiredPermission && !hasPermission(requiredPermission.resource, requiredPermission.action)) {
      setLocation(fallbackPath);
      return;
    }
  }, [user, loading, allowedRoles, requiredPermission, setLocation, fallbackPath, hasPermission]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  // Check access permissions
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Access Denied</h2>
          <p className="text-muted-foreground mb-4">You don't have permission to access this page.</p>
          <p className="text-sm text-muted-foreground">Required role: {allowedRoles.join(", ")}</p>
        </div>
      </div>
    );
  }

  if (requiredPermission && !hasPermission(requiredPermission.resource, requiredPermission.action)) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Access Denied</h2>
          <p className="text-muted-foreground mb-4">You don't have permission to access this page.</p>
          <p className="text-sm text-muted-foreground">
            Required permission: {requiredPermission.action} on {requiredPermission.resource}
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}