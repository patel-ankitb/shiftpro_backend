import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import Sidebar from "@/components/layout/sidebar";
import { useAuth } from "@/hooks/use-auth";
import { UserAvatar } from "@/components/ui/user-avatar";
import {
  Users,
  Shield,
  Settings,
  Eye,
  Edit,
  Trash2,
  Plus,
  Search,
  Filter,
  UserCheck,
  UserX,
  Crown,
  Briefcase,
  UserCog,
  User,
} from "lucide-react";
import moment from "moment-timezone";

interface Role {
  name: string;
  displayName: string;
  description: string;
}

interface User {
  id: number;
  username: string;
  email: string;
  firstName?: string;
  lastName?: string;
  profilePicture?: string;
  role: string;
  isActive: boolean;
  workplaceId?: number;
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

// Role icons mapping
const roleIcons = {
  super_admin: Crown,
  workspace_admin: Shield,
  manager: Briefcase,
  employee: User,
};

// Role colors mapping for light mode
const roleColors = {
  super_admin: "bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950 dark:text-purple-300 dark:border-purple-800",
  workspace_admin: "bg-red-50 text-red-700 border-red-200 dark:bg-red-950 dark:text-red-300 dark:border-red-800",
  manager: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950 dark:text-blue-300 dark:border-blue-800",
  employee: "bg-green-50 text-green-700 border-green-200 dark:bg-green-950 dark:text-green-300 dark:border-green-800",
};

// Role gradients for cards
const roleGradients = {
  super_admin: "from-purple-500 to-purple-600 dark:from-purple-600 dark:to-purple-700",
  workspace_admin: "from-red-500 to-red-600 dark:from-red-600 dark:to-red-700",
  manager: "from-blue-500 to-blue-600 dark:from-blue-600 dark:to-blue-700",
  employee: "from-green-500 to-green-600 dark:from-green-600 dark:to-green-700",
};

export default function UserManagement() {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedRole, setSelectedRole] = useState<string>("all");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

  const timeZone = user?.workPlaceTz || "Australia/Melbourne";

  // Fetch available roles
  const { data: roles = [], isLoading: rolesLoading } = useQuery({
    queryKey: ['/api/roles'],
  });

  // Fetch all users
  const { data: users = [], isLoading: usersLoading } = useQuery({
    queryKey: ['/api/users'],
  });

  // Update user role mutation
  const updateRoleMutation = useMutation({
    mutationFn: async ({ userId, role }: { userId: number; role: string }) => {
      const response = await fetch(`/api/users/${userId}/role`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      if (!response.ok) throw new Error('Failed to update role');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "Role Updated",
        description: "User role has been successfully updated.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
      setIsEditDialogOpen(false);
      setSelectedUser(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update user role.",
        variant: "destructive",
      });
    },
  });

  // Activate user mutation
  const activateUserMutation = useMutation({
    mutationFn: async (userId: number) => {
      const response = await fetch(`/api/users/${userId}/activate`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error('Failed to activate user');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "User Activated",
        description: "User has been successfully activated.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to activate user.",
        variant: "destructive",
      });
    },
  });

  // Deactivate user mutation
  const deactivateUserMutation = useMutation({
    mutationFn: async (userId: number) => {
      const response = await fetch(`/api/users/${userId}/deactivate`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
      });
      if (!response.ok) throw new Error('Failed to deactivate user');
      return response.json();
    },
    onSuccess: () => {
      toast({
        title: "User Deactivated",
        description: "User has been successfully deactivated.",
      });
      queryClient.invalidateQueries({ queryKey: ['/api/users'] });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to deactivate user.",
        variant: "destructive",
      });
    },
  });

  // Filter users based on search term and role
  const filteredUsers = (users as User[]).filter((wpuser: User) => {
    const matchesSearch = (wpuser.username?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (wpuser.email?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (`${wpuser.firstName || ''} ${wpuser.lastName || ''}`.toLowerCase()).includes(searchTerm.toLowerCase());
    const matchesRole = selectedRole === "all" || wpuser.role === selectedRole;

    const currentWorkPlaceUser = user?.role !== "super_admin" ? wpuser.workplaceId === user?.workplaceId : true
    return matchesSearch && matchesRole && currentWorkPlaceUser;
  });

  // Get workplace-filtered users for stats
  const workplaceUsers = (users as User[]).filter((u: User) => {
    return user?.role === "super_admin" || u.workplaceId === user?.workplaceId;
  });

  // Check if current user can manage another user's role
  const canManageUser = (targetUser: User) => {
    if (user?.role === 'super_admin') return true;
    if (user?.role === 'workspace_admin' && targetUser.role !== 'super_admin') return true;
    if (user?.role === 'manager' && targetUser.role === 'employee') return true;
    return false;
  };

  // Get available roles for assignment based on current user's role
  const getAssignableRoles = () => {
    const rolesArray = roles as Role[];

    // Handle different role naming variations
    if (user?.role === 'super_admin') return rolesArray;
    if (user?.role === 'workspace_admin' || user?.role === 'admin') return rolesArray.filter((r: Role) => r.name !== 'super_admin');
    if (user?.role === 'manager') return rolesArray.filter((r: Role) => r.name === 'employee');

    // For debugging - return all roles if we can't determine permissions (temporary)
    return rolesArray;
  };

  const handleEditRole = (user: User) => {
    setSelectedUser(user);
    setIsEditDialogOpen(true);
  };

  const handleUpdateRole = (newRole: string) => {
    if (selectedUser) {
      updateRoleMutation.mutate({ userId: selectedUser.id, role: newRole });
    }
  };

  const handleToggleUserStatus = (user: User) => {
    if (user.isActive) {
      deactivateUserMutation.mutate(user.id);
    } else {
      activateUserMutation.mutate(user.id);
    }
  };

  const getRoleIcon = (role: string) => {
    const IconComponent = roleIcons[role as keyof typeof roleIcons] || User;
    return <IconComponent className="w-4 h-4" />;
  };

  const getRoleBadge = (role: string) => {
    const rolesArray = roles as Role[];
    const roleInfo = rolesArray.find((r: Role) => r.name === role);
    const colorClass = roleColors[role as keyof typeof roleColors] || "bg-gray-50 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700";

    return (
      <Badge variant="outline" className={`${colorClass} flex items-center gap-1.5 px-2.5 py-1`}>
        {getRoleIcon(role)}
        <span className="font-medium">{roleInfo?.displayName || role}</span>
      </Badge>
    );
  };

  if (rolesLoading || usersLoading) {
    return (
      <div className="flex min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="flex-1 p-6 space-y-8">
          {/* Loading Header */}
          <div className="space-y-2">
            <div className="h-8 bg-muted rounded-md animate-pulse w-64"></div>
            <div className="h-4 bg-muted rounded-md w-80 animate-pulse"></div>
          </div>

          {/* Loading Role Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <Card key={i} className="animate-pulse dark:bg-slate-800 dark:border-slate-700">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-10 h-10 bg-muted rounded-lg dark:bg-slate-700"></div>
                      <div className="h-5 bg-muted rounded w-20 dark:bg-slate-700"></div>
                    </div>
                    <div className="h-6 bg-muted rounded w-8 dark:bg-slate-700"></div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="h-4 bg-muted rounded w-full dark:bg-slate-700"></div>
                    <div className="h-4 bg-muted rounded w-3/4 dark:bg-slate-700"></div>
                    <div className="flex justify-between">
                      <div className="h-8 bg-muted rounded w-12 dark:bg-slate-700"></div>
                      <div className="space-y-1">
                        <div className="h-4 bg-muted rounded w-16 dark:bg-slate-700"></div>
                        <div className="h-3 bg-muted rounded w-12 dark:bg-slate-700"></div>
                      </div>
                    </div>
                    <div className="h-2 bg-muted rounded-full dark:bg-slate-700"></div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Loading User Management Section */}
          <Card className="dark:bg-slate-800 dark:border-slate-700">
            <CardHeader>
              <div className="flex items-center gap-4">
                <div className="h-10 bg-muted rounded-md flex-1 animate-pulse dark:bg-slate-700"></div>
                <div className="h-10 bg-muted rounded-md w-40 animate-pulse dark:bg-slate-700"></div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex items-center gap-4 animate-pulse">
                    <div className="w-10 h-10 bg-muted rounded-full dark:bg-slate-700"></div>
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-muted rounded w-32 dark:bg-slate-700"></div>
                      <div className="h-3 bg-muted rounded w-48 dark:bg-slate-700"></div>
                    </div>
                    <div className="h-6 bg-muted rounded w-16 dark:bg-slate-700"></div>
                    <div className="h-6 bg-muted rounded w-16 dark:bg-slate-700"></div>
                    <div className="h-4 bg-muted rounded w-20 dark:bg-slate-700"></div>
                    <div className="flex gap-2">
                      <div className="h-8 w-8 bg-muted rounded dark:bg-slate-700"></div>
                      <div className="h-8 w-8 bg-muted rounded dark:bg-slate-700"></div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      {/* <Sidebar /> */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-card shadow-sm border-b border-border px-6 pt-4 pb-2">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="flex items-center gap-3">
              <div>
                <h1 className="text-2xl font-bold dark:text-white">{user?.role === "super_admin" ? "Role Management" : "User Management"}</h1>
                <p className="text-sm text-muted-foreground dark:text-slate-400">Manage user roles and permissions across your workspace</p>
              </div>
            </div>
          </div>
        </header>
        <main className="flex-1 flex flex-col overflow-y-auto m-4 gap-4">
          {/* Role Overview Cards */}
          <div className={`grid gap-6 ${(roles as Role[]).filter((role: Role) =>
            user?.role === 'super_admin' || role.name !== 'super_admin'
          ).length === 3
            ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
            : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4'
            }`}>
            {(roles as Role[]).filter((role: Role) => {
              // Hide super_admin card if current user is not super_admin
              if (user?.role !== 'super_admin' && role.name === 'super_admin') {
                return false;
              }
              return true;
            }).map((role: Role) => {
              // Filter users by workplace if not super_admin
              const userCount = workplaceUsers.filter((u: User) => u.role === role.name).length;
              const activeUsers = workplaceUsers.filter((u: User) => u.role === role.name && u.isActive).length;
              const IconComponent = roleIcons[role.name as keyof typeof roleIcons] || Shield;
              const gradient = roleGradients[role.name as keyof typeof roleGradients] || "from-gray-500 to-gray-600 dark:from-gray-600 dark:to-gray-700";

              return (
                <Card key={role.name} className="group hover:shadow-xl transition-all duration-300 border-slate-200 hover:border-slate-300  dark:border-slate-700 dark:hover:border-slate-600 overflow-hidden">
                  <div className={`h-1.5 bg-gradient-to-r ${gradient}`}></div>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`p-3 rounded-xl bg-gradient-to-br ${gradient} shadow-md`}>
                          <IconComponent className="w-5 h-5 text-white" />
                        </div>
                        <div>
                          <CardTitle className="text-lg font-semibold dark:text-white">{role.displayName}</CardTitle>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{userCount} {userCount === 1 ? 'user' : 'users'}</p>
                        </div>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-sm text-slate-600 dark:text-slate-300 line-clamp-2 min-h-[40px]">{role.description}</p>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-700">
                      <div>
                        <div className="text-2xl font-bold bg-gradient-to-r from-slate-700 to-slate-900 dark:from-slate-300 dark:to-slate-100 bg-clip-text text-transparent">
                          {userCount}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">Total</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-semibold text-green-600 dark:text-green-400">{activeUsers}</div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">Active</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* User Management */}
          <Card className="shadow-xl border-slate-200 dark:border-slate-700">
            <CardHeader className="flex flex-col space-y-1.5 p-6 border-b border-slate-100   dark:border-slate-700">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <CardTitle className="flex items-center gap-2 text-xl dark:text-white">
                    <Users className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    User Management
                  </CardTitle>
                  <CardDescription className="mt-1 dark:text-slate-400">
                    View and manage user roles and permissions
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-6">
              {/* Filters */}
              <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400 w-4 h-4 dark:text-slate-500" />
                    <Input
                      placeholder="Search by name, email, or username..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10 border-slate-200 focus:border-blue-500 focus:ring-blue-500  dark:border-slate-700 dark:text-white dark:focus:border-blue-400 dark:focus:ring-blue-400"
                    />
                  </div>
                </div>
                <Select value={selectedRole} onValueChange={setSelectedRole}>
                  <SelectTrigger className="w-[200px] border-slate-200  dark:border-slate-700 dark:text-white">
                    <div className="flex items-center gap-2">
                      <Filter className="w-4 h-4 text-slate-500 dark:text-slate-400" />
                      <SelectValue placeholder="Filter by role" />
                    </div>
                  </SelectTrigger>
                  <SelectContent className=" dark:border-slate-700">
                    <SelectItem value="all" className="dark:focus:bg-slate-700">All Roles</SelectItem>
                    {(roles as Role[]).filter((role: Role) => {
                      if (user?.role === "super_admin") {
                        return role.name === "super_admin"; // only keep super_admin
                      }
                      return role.name !== "super_admin";   // normal users cannot see it
                    }).map((role: Role) => (
                      <SelectItem key={role.name} value={role.name} className="dark:focus:bg-slate-700">
                        <div className="flex items-center gap-2">
                          {getRoleIcon(role.name)}
                          <span className="dark:text-white">{role.displayName}</span>
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Users Table */}
              <div className="rounded-xl border border-slate-200  shadow-sm overflow-hidden  dark:border-slate-700">
                <div className=" px-6 py-4 border-b border-slate-200  dark:border-slate-600">
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="font-semibold text-slate-900 dark:text-white">All Users</h3>
                      <p className="text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                        Showing {filteredUsers.length} of {workplaceUsers.length} users
                      </p>
                    </div>
                    <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 font-medium dark:bg-green-900 dark:text-green-300 dark:border-green-700">
                      {workplaceUsers.filter((u: User) => u.isActive).length} active
                    </Badge>
                  </div>
                </div>
                <div className="max-h-[500px] overflow-y-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="border-slate-200 dark:border-slate-600 dark:hover:bg-transparent">
                        <TableHead className="h-12 px-6 font-semibold text-slate-700 dark:text-slate-300">User</TableHead>
                        <TableHead className="h-12 font-semibold text-slate-700 dark:text-slate-300">Role</TableHead>
                        <TableHead className="h-12 font-semibold text-slate-700 dark:text-slate-300">Status</TableHead>
                        <TableHead className="h-12 font-semibold text-slate-700 dark:text-slate-300">Last Login</TableHead>
                        <TableHead className="h-12 text-right pr-6 font-semibold text-slate-700 dark:text-slate-300">
                          Actions
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredUsers.map((user: User) => (
                        <TableRow
                          key={user.id}
                          className="hover:bg-slate-50 transition-colors border-slate-100 dark:hover:bg-slate-700/50 dark:border-slate-600"
                        >
                          <TableCell className="px-6 py-4">
                            <div className="flex items-center gap-3">
                              <UserAvatar
                                user={{
                                  firstName: user.firstName,
                                  lastName: user.lastName,
                                  username: user.username,
                                  profilePicture: user.profilePicture,
                                }}
                                size="lg"
                              />
                              <div>
                                <div className="font-medium text-slate-900 dark:text-white">
                                  {user.firstName && user.lastName
                                    ? `${user.firstName} ${user.lastName}`
                                    : user.username}
                                </div>
                                <div className="text-sm text-slate-500 dark:text-slate-400">
                                  {user.email}
                                </div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            {getRoleBadge(user.role)}
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="flex items-center gap-2">
                              <div
                                className={`w-2 h-2 rounded-full ${user.isActive ? "bg-green-500 animate-pulse" : "bg-slate-400 dark:bg-slate-500"
                                  }`}
                              ></div>
                              <Badge
                                variant={user.isActive ? "default" : "secondary"}
                                className={user.isActive
                                  ? "bg-green-100 text-green-700 border-green-200 font-normal dark:bg-green-900 dark:text-green-300 dark:border-green-700"
                                  : "bg-slate-100 text-slate-600 border-slate-200 font-normal dark:bg-slate-700 dark:text-slate-400 dark:border-slate-600"
                                }
                              >
                                {user.isActive ? "Active" : "Inactive"}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell className="py-4">
                            <div className="text-sm">
                              {user.lastLoginAt ? (
                                <div>
                                  <div className="font-medium text-slate-900 dark:text-white">
                                    {moment(user.lastLoginAt).tz(timeZone).format("MMM D, YYYY")}
                                  </div>
                                  <div className="text-xs text-slate-500 dark:text-slate-400">
                                    {moment(user.lastLoginAt).tz(timeZone).format("hh:mm A")}
                                  </div>
                                </div>
                              ) : (
                                <span className="text-slate-400 dark:text-slate-500">
                                  Never
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="py-4 text-right pr-6">
                            <div className="flex items-center justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleEditRole(user)}
                                className="h-9 w-9 p-0 hover:bg-blue-50 hover:text-blue-600 dark:hover:bg-blue-900 dark:hover:text-blue-400"
                                title="Edit role"
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className={`h-9 w-9 p-0 ${user.isActive
                                      ? "hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-900 dark:hover:text-red-400"
                                      : "hover:bg-green-50 hover:text-green-600 dark:hover:bg-green-900 dark:hover:text-green-400"
                                      }`}
                                    title={
                                      user.isActive
                                        ? "Deactivate user"
                                        : "Activate user"
                                    }
                                  >
                                    {user.isActive ? (
                                      <UserX className="w-4 h-4" />
                                    ) : (
                                      <UserCheck className="w-4 h-4" />
                                    )}
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="dark:bg-slate-800 dark:border-slate-700">
                                  <AlertDialogHeader>
                                    <AlertDialogTitle className="dark:text-white">
                                      {user.isActive ? "Deactivate" : "Activate"} User
                                    </AlertDialogTitle>
                                    <AlertDialogDescription className="dark:text-slate-400">
                                      Are you sure you want to{" "}
                                      {user.isActive ? "deactivate" : "activate"}{" "}
                                      {user.firstName && user.lastName ? `${user.firstName} ${user.lastName}` : user.username}?
                                      {user.isActive &&
                                        " This will prevent them from logging in."}
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel className="dark:bg-slate-700 dark:text-white dark:border-slate-600 dark:hover:bg-slate-600">Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleToggleUserStatus(user)}
                                      className={
                                        user.isActive
                                          ? "bg-red-600 hover:bg-red-700 dark:bg-red-700 dark:hover:bg-red-800"
                                          : "bg-green-600 hover:bg-green-700 dark:bg-green-700 dark:hover:bg-green-800"
                                      }
                                    >
                                      {user.isActive ? "Deactivate" : "Activate"}
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>

              {filteredUsers.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16 px-4">
                  <div className="w-20 h-20 rounded-full bg-slate-100 dark:bg-slate-700 flex items-center justify-center mb-4">
                    <Users className="w-10 h-10 text-slate-400 dark:text-slate-500" />
                  </div>
                  <h3 className="text-xl font-semibold text-slate-900 dark:text-white mb-2">No users found</h3>
                  <p className="text-slate-600 dark:text-slate-400 text-center max-w-md mb-4">
                    {searchTerm || selectedRole !== "all"
                      ? "No users match your current search and filter criteria. Try adjusting your filters."
                      : "No users have been added to the system yet."
                    }
                  </p>
                  {(searchTerm || selectedRole !== "all") && (
                    <Button
                      variant="outline"
                      className="gap-2 dark:bg-slate-700 dark:text-white dark:border-slate-600 dark:hover:bg-slate-600"
                      onClick={() => {
                        setSearchTerm("");
                        setSelectedRole("all");
                      }}
                    >
                      Clear filters
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </main>
      </div>

      {/* Edit Role Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[500px] dark:bg-slate-800 dark:border-slate-700">
          <DialogHeader>
            <DialogTitle className="text-xl dark:text-white">Edit User Role</DialogTitle>
            <DialogDescription className="text-slate-600 dark:text-slate-400">
              Change the role for {selectedUser?.firstName && selectedUser?.lastName ? `${selectedUser.firstName} ${selectedUser.lastName}` : selectedUser?.username}. This will affect their permissions and access levels.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="role" className="text-sm font-medium dark:text-white">Select Role</Label>
              <Select
                defaultValue={selectedUser?.role}
                onValueChange={handleUpdateRole}
              >
                <SelectTrigger className="border-slate-200 dark:bg-slate-700 dark:border-slate-600 dark:text-white">
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent className="dark:bg-slate-700 dark:border-slate-600">
                  {getAssignableRoles().map((role: Role) => (
                    <SelectItem key={role.name} value={role.name} className="dark:focus:bg-slate-600">
                      <div className="flex items-start gap-3 py-1">
                        <div className="mt-0.5">{getRoleIcon(role.name)}</div>
                        <div>
                          <div className="font-medium dark:text-white">{role.displayName}</div>
                          <div className="text-sm text-slate-500 dark:text-slate-400">{role.description}</div>
                        </div>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)} className="dark:bg-slate-700 dark:text-white dark:border-slate-600 dark:hover:bg-slate-600">
              Cancel
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

