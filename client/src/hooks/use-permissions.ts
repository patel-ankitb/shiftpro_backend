import { usePlan } from "@/contexts/plan-context";
import { useAuth } from "@/hooks/use-auth";
import RoleManagement from "@/pages/role-management";
import { useEffect } from "react";


export interface Permission {
  resource: string;
  action: string;
}

export interface RoleConfig {
  name: string;
  displayName: string;
  permissions: Permission[];
  description: string;
}

export interface PlanConfig {
  id: string;
  name: string;
  productFamily: string;
  price: number;
  currency: string;
  period: string;
  periodUnit: number;
  trialPeriod: number;
  trialPeriodUnit: string;
  description: string;
  metadata: {
    employeeLimit: number;
    locationLimit: number;
  };
  modules: string[];
}

export const PLAN_CONFIGS: Record<string | number, PlanConfig> = {
  3: {
    id: "shiftpro-business-monthly-aud",
    name: "Business Monthly",
    productFamily: "shiftpro-workforce-management",
    price: 60,
    currency: "AUD",
    period: "month",
    periodUnit: 1,
    trialPeriod: 14,
    trialPeriodUnit: "days",
    description: "Ideal for growing businesses",
    metadata: {
      employeeLimit: 100,
      locationLimit: 5,
    },
    modules: [
      "dashboard",
      "roster",
      "employees",
      "time-tracking",
      "timesheets",
      "leave-management",
      "payroll",
      "pay-rate-exceptions",
      "reports",
      "templates",
      "public-holidays",
      "billing",
      "settings",
      "admin",
      "locations",
      "departments",
      "shift-type",
      "user-management"
    ],
  },
  2: {
    id: "shiftpro-starter-monthly-aud",
    name: "Starter Monthly",
    productFamily: "shiftpro-workforce-management",
    price: 25,
    currency: "AUD",
    period: "month",
    periodUnit: 1,
    trialPeriod: 14,
    trialPeriodUnit: "days",
    description: "Perfect for small businesses getting started",
    metadata: {
      employeeLimit: 20,
      locationLimit: 1,
    },
    modules: [
      "dashboard",
      "roster",
      "employees",
      "time-tracking",
      "timesheets",
      "billing",
      "public-holidays",
      "settings",
      "admin",
      "locations",
      "departments",
      "shift-type",
      "user-management"
    ],
  },
};


// Role configurations
const ROLE_CONFIGS: Record<string, RoleConfig> = {
  super_admin: {
    name: 'super_admin',
    displayName: 'Super Admin',
    description: 'Full system access across all workplaces',
    permissions: [
      { resource: 'system', action: 'manage' },
      { resource: 'workplaces', action: 'create' },
      { resource: 'workplaces', action: 'read' },
      { resource: 'workplaces', action: 'update' },
      { resource: 'workplaces', action: 'delete' },
      { resource: 'users', action: 'create' },
      { resource: 'users', action: 'read' },
      { resource: 'users', action: 'update' },
      { resource: 'users', action: 'delete' },
      { resource: 'roles', action: 'manage' },
      { resource: 'system_settings', action: 'manage' },
    ]
  },
  workspace_admin: {
    name: 'workspace_admin',
    displayName: 'Workspace Admin',
    description: 'Full access within their workplace',
    permissions: [
      { resource: 'employees', action: 'create' },
      { resource: 'employees', action: 'read' },
      { resource: 'employees', action: 'update' },
      { resource: 'employees', action: 'delete' },
      { resource: 'shifts', action: 'create' },
      { resource: 'shifts', action: 'read' },
      { resource: 'shifts', action: 'update' },
      { resource: 'shifts', action: 'delete' },
      { resource: 'payroll', action: 'create' },
      { resource: 'payroll', action: 'read' },
      { resource: 'payroll', action: 'update' },
      { resource: 'payroll', action: 'delete' },
      { resource: 'reports', action: 'read' },
      { resource: 'settings', action: 'update' },
      { resource: 'locations', action: 'manage' },
      { resource: 'departments', action: 'manage' },
      { resource: 'shift-type', action: 'manage' },
      { resource: 'templates', action: 'manage' },
      { resource: 'leave_requests', action: 'approve' },
      { resource: 'time_entries', action: 'manage' },
      { resource: 'pay_rate_exceptions', action: 'create' },
      { resource: 'pay_rate_exceptions', action: 'read' },
      { resource: 'pay_rate_exceptions', action: 'update' },
      { resource: 'pay_rate_exceptions', action: 'delete' },
    ]
  },
  manager: {
    name: 'manager',
    displayName: 'Manager',
    description: 'Manage teams and schedules within assigned locations',
    permissions: [
      { resource: 'employees', action: 'read' },
      { resource: 'employees', action: 'update' },
      { resource: 'shifts', action: 'create' },
      { resource: 'shifts', action: 'read' },
      { resource: 'shifts', action: 'update' },
      { resource: 'shifts', action: 'delete' },
      { resource: 'templates', action: 'read' },
      { resource: 'templates', action: 'use' },
      { resource: 'locations', action: 'manage' },
      { resource: 'departments', action: 'manage' },
      { resource: 'shift-type', action: 'manage' },
      { resource: 'leave_requests', action: 'approve' },
      { resource: 'time_entries', action: 'read' },
      { resource: 'time_entries', action: 'update' },
      { resource: 'reports', action: 'read' },
    ]
  },
  employee: {
    name: 'employee',
    displayName: 'Employee',
    description: 'View own schedule and request leave',
    permissions: [
      { resource: 'own_profile', action: 'read' },
      { resource: 'own_profile', action: 'update' },
      { resource: 'own_shifts', action: 'read' },
      { resource: 'own_time_entries', action: 'create' },
      { resource: 'own_time_entries', action: 'read' },
      { resource: 'leave_requests', action: 'create' },
      { resource: 'leave_requests', action: 'read' },
      { resource: 'shift_swaps', action: 'create' },
      { resource: 'shift_swaps', action: 'read' },
    ]
  }
};

export function usePermissions() {
  const { user } = useAuth();
  const { plan } = usePlan();

  const userPlanConfig = plan?.planId && plan?.isPlanAccessible
    ? PLAN_CONFIGS[plan.planId]
    : null

const isModuleEnabled = (module: string) => {
  if (!user || !user.role) return module === "billing";

  // 🚨 Skip plan restrictions for super_admin
  if (user.role === "super_admin") return true;

  if (!userPlanConfig) return module === "billing";
  return userPlanConfig.modules.includes(module);
};

  const hasPermission = (resource: string, action: string) => {
    if (!user || !user.role) return false;
    if (user.role === "super_admin") return true;

    const config = ROLE_CONFIGS[user.role];
    if (!config) return false;

    return config.permissions.some(
      (p) => p.resource === resource && p.action === action
    );
  };



  const canAccessNavItem = (navItem: string): boolean => {
    if (!user || !user.role) return false;
    
    if (!isModuleEnabled(navItem)) return false;

    const userRole = user.role;

    switch (navItem) {
      case "dashboard":
        return true;
      case "roster":
        return hasPermission("shifts", "read") || hasPermission("own_shifts", "read");
      case "employees":
        return hasPermission("employees", "read") || hasPermission("employees", "create");
      case "time-tracking":
        return hasPermission("time_entries", "read") || hasPermission("own_time_entries", "read");
      case "timesheets":
        return hasPermission("time_entries", "manage") || hasPermission("time_entries", "update");
      case "leave-management":
        return (
          hasPermission("leave_requests", "approve") ||
          hasPermission("leave_requests", "read") ||
          hasPermission("leave_requests", "create")
        );
      case "payroll":
        return hasPermission("payroll", "read");
      case "templates":
        return hasPermission("templates", "manage") || hasPermission("templates", "read");
      case "settings":
        return hasPermission("settings", "update");
      case "admin":
        return hasPermission("locations", "manage") || hasPermission("departments", "manage");
      case "role-management":
        return userRole === "super_admin";
      case "user-management":
        return ["manager", "workspace_admin"].includes(userRole);
      case "super-admin":
        return userRole === "super_admin";
      case "mobile-kiosk":
        return ["super_admin", "workspace_admin", "manager"].includes(userRole);
      case "public-holidays":
        return ["super_admin", "workspace_admin"].includes(userRole);
      case "pay-rate-exceptions":
        return ["super_admin", "workspace_admin"].includes(userRole);
      case "billing":
        return ["super_admin", "workspace_admin"].includes(userRole);
      case "reports":
        return hasPermission("reports", "read") || ["super_admin", "workspace_admin", "manager"].includes(userRole);
      case "locations":
      case "departments":
      case "shift-type":
         return  hasPermission(navItem, "manage") 
      default:
        return false;
    }
  };

  return {
    hasPermission,
    canAccessNavItem,
    isModuleEnabled,
    getUserRoleConfig: () => (user?.role ? ROLE_CONFIGS[user.role] : null),
    getUserPermissions: () => (user?.role ? ROLE_CONFIGS[user.role]?.permissions || [] : []),
    canManageRole: (targetRole: string) => {
      if (!user || !user.role) return false;
      if (user.role === "super_admin") return true;
      if (user.role === "workspace_admin" && targetRole !== "super_admin") return true;
      if (user.role === "manager" && targetRole === "employee") return true;
      return false;
    },
    userRole: user?.role,
    userPlan: userPlanConfig,
  };
}
