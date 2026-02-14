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

export class RoleManagementService {
  // Define all available roles and their permissions
  private static readonly ROLE_CONFIGS: Record<string, RoleConfig> = {
    super_admin: {
      name: 'super_admin',
      displayName: 'Super Admin',
      description: 'Full system access across all workplaces',
      permissions: [
        // System-wide permissions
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
        // Workplace-wide permissions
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
        { resource: 'templates', action: 'manage' },
        { resource: 'leave_requests', action: 'approve' },
        { resource: 'time_entries', action: 'manage' },
      ]
    },
    manager: {
      name: 'manager',
      displayName: 'Manager',
      description: 'Manage teams and schedules within assigned locations',
      permissions: [
        // Limited management permissions
        { resource: 'employees', action: 'read' },
        { resource: 'employees', action: 'update' },
        { resource: 'shifts', action: 'create' },
        { resource: 'shifts', action: 'read' },
        { resource: 'shifts', action: 'update' },
        { resource: 'shifts', action: 'delete' },
        { resource: 'templates', action: 'read' },
        { resource: 'templates', action: 'use' },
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
        // Self-service permissions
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

  // Check if a user has permission to perform an action on a resource
  static hasPermission(userRole: string, resource: string, action: string): boolean {
    const config = this.ROLE_CONFIGS[userRole];
    if (!config) return false;

    // Super admin has access to everything
    if (userRole === 'super_admin') return true;

    // Check specific permissions
    return config.permissions.some(
      permission => permission.resource === resource && permission.action === action
    );
  }

  // Get all permissions for a role
  static getRolePermissions(role: string): Permission[] {
    const config = this.ROLE_CONFIGS[role];
    return config ? config.permissions : [];
  }

  // Get all available roles
  static getAllRoles(): RoleConfig[] {
    return Object.values(this.ROLE_CONFIGS);
  }

  // Get role configuration
  static getRoleConfig(role: string): RoleConfig | null {
    return this.ROLE_CONFIGS[role] || null;
  }

  // Check if role exists
  static isValidRole(role: string): boolean {
    return role in this.ROLE_CONFIGS;
  }

  // Get role hierarchy (for determining which roles can manage which)
  static canManageRole(managerRole: string, targetRole: string): boolean {
    if (managerRole === 'super_admin') return true;
    if (managerRole === 'workspace_admin' && targetRole !== 'super_admin') return true;
    if (managerRole === 'manager' && targetRole === 'employee') return true;
    return false;
  }

  // Validate role change
  static validateRoleChange(currentUserRole: string, targetUserId: number, newRole: string): {
    valid: boolean;
    error?: string;
  } {
    // Check if the new role is valid
    if (!this.isValidRole(newRole)) {
      return { valid: false, error: 'Invalid role specified' };
    }

    // Check if current user can manage the target role
    if (!this.canManageRole(currentUserRole, newRole)) {
      return { valid: false, error: 'Insufficient permissions to assign this role' };
    }

    return { valid: true };
  }
}

// Middleware function to check permissions
export function requirePermission(resource: string, action: string) {
  return (req: any, res: any, next: any) => {
    const user = req.user;
    if (!user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!RoleManagementService.hasPermission(user.role, resource, action)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
}

// Helper function to check if user can manage another user
export function canManageUser(managerRole: string, targetUserRole: string): boolean {
  return RoleManagementService.canManageRole(managerRole, targetUserRole);
}