import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import Sidebar from "@/components/layout/sidebar";
import MobileNav from "@/components/layout/mobile-nav";
import { 
  Users, 
  Building2, 
  Settings, 
  Database, 
  Shield, 
  BarChart3, 
  Mail, 
  FileText, 
  Trash2, 
  Edit, 
  Plus, 
  Eye,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  DollarSign,
  Globe,
  Zap,
  Activity
} from "lucide-react";

export default function SuperAdminPage() {
  const [activeTab, setActiveTab] = useState("overview");
  const [selectedWorkplace, setSelectedWorkplace] = useState<any>(null);
  const [isCreateWorkplaceOpen, setIsCreateWorkplaceOpen] = useState(false);
  const [isEditUserOpen, setIsEditUserOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  
  // Integration settings state
  const [xeroSettings, setXeroSettings] = useState({
    xeroEnabled: false,
    xeroClientId: "",
    xeroClientSecret: "",
    xeroRedirectUri: "",
    xeroScopes: "",
    xeroAutoSync: false
  });
  
  const [myobSettings, setMyobSettings] = useState({
    myobEnabled: false,
    myobClientId: "",
    myobClientSecret: "",
    myobRedirectUri: "",
    myobScopes: "",
    myobAutoSync: false
  });
  
  const [hasXeroChanges, setHasXeroChanges] = useState(false);
  const [hasMyobChanges, setHasMyobChanges] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();

  // Fetch all system data with typed responses
  const { data: systemStats } = useQuery({
    queryKey: ["/api/super-admin/stats"]
  });

  const { data: workplaces } = useQuery({
    queryKey: ["/api/super-admin/workplaces"]
  });

  const { data: users } = useQuery({
    queryKey: ["/api/super-admin/users"]
  });

  const { data: systemLogs } = useQuery({
    queryKey: ["/api/super-admin/logs"]
  });

  const { data: systemSettings } = useQuery({
    queryKey: ["/api/super-admin/system-settings"]
  });

  // Update local state when systemSettings data changes
  useEffect(() => {
    if (systemSettings) {
      setXeroSettings({
        xeroEnabled: systemSettings.xeroEnabled || false,
        xeroClientId: systemSettings.xeroClientId || "",
        xeroClientSecret: systemSettings.xeroClientSecret || "",
        xeroRedirectUri: systemSettings.xeroRedirectUri || "",
        xeroScopes: systemSettings.xeroScopes || "",
        xeroAutoSync: systemSettings.xeroAutoSync || false
      });
      
      setMyobSettings({
        myobEnabled: systemSettings.myobEnabled || false,
        myobClientId: systemSettings.myobClientId || "",
        myobClientSecret: systemSettings.myobClientSecret || "",
        myobRedirectUri: systemSettings.myobRedirectUri || "",
        myobScopes: systemSettings.myobScopes || "",
        myobAutoSync: systemSettings.myobAutoSync || false
      });
      
      // Reset change flags when fresh data is loaded
      setHasXeroChanges(false);
      setHasMyobChanges(false);
    }
  }, [systemSettings]);

  const { data: analyticsData } = useQuery({
    queryKey: ["/api/super-admin/analytics"]
  });

  // Mutations
  const createWorkplaceMutation = useMutation({
    mutationFn: (data: any) => apiRequest("/api/super-admin/workplaces", "POST", data),
    onSuccess: () => {
      toast({ title: "Success", description: "Workplace created successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/super-admin/workplaces"] });
      setIsCreateWorkplaceOpen(false);
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to create workplace", variant: "destructive" });
    }
  });

  const updateUserMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => apiRequest(`/api/super-admin/users/${id}`, "PUT", data),
    onSuccess: () => {
      toast({ title: "Success", description: "User updated successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/super-admin/users"] });
      setIsEditUserOpen(false);
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to update user", variant: "destructive" });
    }
  });

  const deleteWorkplaceMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/super-admin/workplaces/${id}`, "DELETE"),
    onSuccess: () => {
      toast({ title: "Success", description: "Workplace deleted successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/super-admin/workplaces"] });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to delete workplace", variant: "destructive" });
    }
  });

  const updateSystemSettingMutation = useMutation({
    mutationFn: ({ key, value }: { key: string; value: any }) => apiRequest("/api/super-admin/system-settings", "PUT", { key, value }),
    onSuccess: () => {
      toast({ title: "Success", description: "System setting updated successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/super-admin/system-settings"] });
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to update system setting", variant: "destructive" });
    }
  });

  const saveXeroSettingsMutation = useMutation({
    mutationFn: async () => {
      const promises = Object.entries(xeroSettings).map(([key, value]) => 
        apiRequest("/api/super-admin/system-settings", "PUT", { key, value })
      );
      return Promise.all(promises);
    },
    onSuccess: () => {
      toast({ title: "Success", description: "Xero integration settings saved successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/super-admin/system-settings"] });
      setHasXeroChanges(false);
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to save Xero settings", variant: "destructive" });
    }
  });

  const saveMyobSettingsMutation = useMutation({
    mutationFn: async () => {
      const promises = Object.entries(myobSettings).map(([key, value]) => 
        apiRequest("/api/super-admin/system-settings", "PUT", { key, value })
      );
      return Promise.all(promises);
    },
    onSuccess: () => {
      toast({ title: "Success", description: "MYOB integration settings saved successfully" });
      queryClient.invalidateQueries({ queryKey: ["/api/super-admin/system-settings"] });
      setHasMyobChanges(false);
    },
    onError: (error: any) => {
      toast({ title: "Error", description: error.message || "Failed to save MYOB settings", variant: "destructive" });
    }
  });

  const handleCreateWorkplace = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data = {
      name: formData.get("name"),
      description: formData.get("description"),
      industry: formData.get("industry"),
      adminEmail: formData.get("adminEmail"),
      adminName: formData.get("adminName")
    };
    createWorkplaceMutation.mutate(data);
  };

  const handleUpdateUser = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedUser) return;
    
    const formData = new FormData(e.currentTarget);
    const data = {
      role: formData.get("role"),
      isActive: formData.get("isActive") === "on"
    };
    updateUserMutation.mutate({ id: selectedUser.id, data });
  };

  const updateXeroSetting = (key: string, value: any) => {
    setXeroSettings(prev => ({ ...prev, [key]: value }));
    setHasXeroChanges(true);
  };

  const updateMyobSetting = (key: string, value: any) => {
    setMyobSettings(prev => ({ ...prev, [key]: value }));
    setHasMyobChanges(true);
  };

  const handleSaveXeroSettings = () => {
    saveXeroSettingsMutation.mutate();
  };

  const handleSaveMyobSettings = () => {
    saveMyobSettingsMutation.mutate();
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "active": return "bg-green-100 text-green-800";
      case "inactive": return "bg-red-100 text-red-800";
      case "pending": return "bg-yellow-100 text-yellow-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-AU', { style: 'currency', currency: 'AUD' }).format(amount);
  };

  // Safe data access with fallbacks
  const stats = systemStats as any || {};
  const workplaceList = workplaces as any[] || [];
  const userList = users as any[] || [];
  const logList = systemLogs as any[] || [];
  const settings = systemSettings as any || {};
  const analytics = analyticsData as any || {};

  return (
    <div className="flex h-screen bg-background">
      {/* <Sidebar /> */}
      <MobileNav />
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="border-b">
          <div className="flex items-center justify-between px-6 py-4">
            <div>
              <h1 className="text-2xl font-bold">Super Admin Panel</h1>
              <p className="text-muted-foreground">Manage system-wide settings and workplaces</p>
            </div>
            <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
              <Shield className="h-3 w-3 mr-1" />
              Super Admin
            </Badge>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-6">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <TabsList className="grid w-full grid-cols-8">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="workplaces">Workplaces</TabsTrigger>
              <TabsTrigger value="users">Users</TabsTrigger>
              <TabsTrigger value="system">System</TabsTrigger>
              <TabsTrigger value="logs">Logs</TabsTrigger>
              <TabsTrigger value="analytics">Analytics</TabsTrigger>
              <TabsTrigger value="integrations">Integrations</TabsTrigger>
              <TabsTrigger value="settings">Settings</TabsTrigger>
            </TabsList>

            {/* Overview Tab */}
            <TabsContent value="overview" className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Workplaces</CardTitle>
                    <Building2 className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stats.totalWorkplaces || 0}</div>
                    <p className="text-xs text-muted-foreground">+{stats.newWorkplacesThisMonth || 0} this month</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Users</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stats.totalUsers || 0}</div>
                    <p className="text-xs text-muted-foreground">+{stats.newUsersThisMonth || 0} this month</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">System Load</CardTitle>
                    <Activity className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stats.systemLoad || "0%"}</div>
                    <p className="text-xs text-muted-foreground">CPU usage</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Revenue</CardTitle>
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{formatCurrency(stats.totalRevenue || 0)}</div>
                    <p className="text-xs text-muted-foreground">This month</p>
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Activity</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-64">
                      <div className="space-y-3">
                        {logList.slice(0, 10).map((log: any, index: number) => (
                          <div key={index} className="flex items-center gap-3 p-2 rounded-lg bg-muted/50">
                            <div className={`w-2 h-2 rounded-full ${log.level === 'error' ? 'bg-red-500' : log.level === 'warning' ? 'bg-yellow-500' : 'bg-green-500'}`} />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium truncate">{log.message}</p>
                              <p className="text-xs text-muted-foreground">{log.timestamp}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>System Health</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Database className="h-4 w-4" />
                          <span className="text-sm">Database</span>
                        </div>
                        <Badge className="bg-green-100 text-green-800">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Healthy
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Globe className="h-4 w-4" />
                          <span className="text-sm">API</span>
                        </div>
                        <Badge className="bg-green-100 text-green-800">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Online
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Mail className="h-4 w-4" />
                          <span className="text-sm">Email Service</span>
                        </div>
                        <Badge className="bg-green-100 text-green-800">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Active
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Zap className="h-4 w-4" />
                          <span className="text-sm">Background Jobs</span>
                        </div>
                        <Badge className="bg-yellow-100 text-yellow-800">
                          <Clock className="h-3 w-3 mr-1" />
                          Running
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Workplaces Tab */}
            <TabsContent value="workplaces" className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Workplace Management</h2>
                <Dialog open={isCreateWorkplaceOpen} onOpenChange={setIsCreateWorkplaceOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <Plus className="h-4 w-4 mr-2" />
                      Create Workplace
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>Create New Workplace</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleCreateWorkplace} className="space-y-4">
                      <div>
                        <Label htmlFor="name">Workplace Name</Label>
                        <Input id="name" name="name" required />
                      </div>
                      <div>
                        <Label htmlFor="description">Description</Label>
                        <Textarea id="description" name="description" />
                      </div>
                      <div>
                        <Label htmlFor="industry">Industry</Label>
                        <Select name="industry" required>
                          <SelectTrigger>
                            <SelectValue placeholder="Select industry" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="retail">Retail</SelectItem>
                            <SelectItem value="hospitality">Hospitality</SelectItem>
                            <SelectItem value="healthcare">Healthcare</SelectItem>
                            <SelectItem value="manufacturing">Manufacturing</SelectItem>
                            <SelectItem value="other">Other</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="adminName">Admin Name</Label>
                        <Input id="adminName" name="adminName" required />
                      </div>
                      <div>
                        <Label htmlFor="adminEmail">Admin Email</Label>
                        <Input id="adminEmail" name="adminEmail" type="email" required />
                      </div>
                      <Button type="submit" className="w-full" disabled={createWorkplaceMutation.isPending}>
                        {createWorkplaceMutation.isPending ? "Creating..." : "Create Workplace"}
                      </Button>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>

              <Card>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Industry</TableHead>
                        <TableHead>Users</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {workplaceList.map((workplace: any) => (
                        <TableRow key={workplace.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{workplace.name}</div>
                              <div className="text-sm text-muted-foreground">{workplace.description}</div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{workplace.industry}</Badge>
                          </TableCell>
                          <TableCell>{workplace.userCount || 0}</TableCell>
                          <TableCell>
                            <Badge className={getStatusColor(workplace.status)}>
                              {workplace.status}
                            </Badge>
                          </TableCell>
                          <TableCell>{new Date(workplace.createdAt).toLocaleDateString()}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setSelectedWorkplace(workplace)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button variant="ghost" size="sm">
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>Delete Workplace</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      Are you sure you want to delete "{workplace.name}"? This action cannot be undone.
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => deleteWorkplaceMutation.mutate(workplace.id)}
                                      className="bg-red-600 hover:bg-red-700"
                                    >
                                      Delete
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
                </CardContent>
              </Card>
            </TabsContent>

            {/* Users Tab */}
            <TabsContent value="users" className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">User Management</h2>
                <div className="flex items-center gap-2">
                  <Input placeholder="Search users..." className="w-64" />
                  <Select>
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="Role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Roles</SelectItem>
                      <SelectItem value="admin">Admin</SelectItem>
                      <SelectItem value="manager">Manager</SelectItem>
                      <SelectItem value="employee">Employee</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <Card>
                <CardContent className="p-0">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>User</TableHead>
                        <TableHead>Workplace</TableHead>
                        <TableHead>Role</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Last Login</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {userList.map((user: any) => (
                        <TableRow key={user.id}>
                          <TableCell>
                            <div>
                              <div className="font-medium">{user.username}</div>
                              <div className="text-sm text-muted-foreground">{user.email}</div>
                            </div>
                          </TableCell>
                          <TableCell>{user.workplaceName}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{user.role}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge className={getStatusColor(user.isActive ? 'active' : 'inactive')}>
                              {user.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </TableCell>
                          <TableCell>{user.lastLogin ? new Date(user.lastLogin).toLocaleDateString() : 'Never'}</TableCell>
                          <TableCell>
                            <Dialog open={isEditUserOpen && selectedUser?.id === user.id} onOpenChange={setIsEditUserOpen}>
                              <DialogTrigger asChild>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => setSelectedUser(user)}
                                >
                                  <Edit className="h-4 w-4" />
                                </Button>
                              </DialogTrigger>
                              <DialogContent>
                                <DialogHeader>
                                  <DialogTitle>Edit User</DialogTitle>
                                </DialogHeader>
                                <form onSubmit={handleUpdateUser} className="space-y-4">
                                  <div>
                                    <Label>Username</Label>
                                    <Input value={selectedUser?.username} disabled />
                                  </div>
                                  <div>
                                    <Label htmlFor="role">Role</Label>
                                    <Select name="role" defaultValue={selectedUser?.role}>
                                      <SelectTrigger>
                                        <SelectValue />
                                      </SelectTrigger>
                                      <SelectContent>
                                        <SelectItem value="admin">Admin</SelectItem>
                                        <SelectItem value="manager">Manager</SelectItem>
                                        <SelectItem value="employee">Employee</SelectItem>
                                      </SelectContent>
                                    </Select>
                                  </div>
                                  <div className="flex items-center space-x-2">
                                    <input 
                                      type="checkbox"
                                      id="isActive" 
                                      name="isActive" 
                                      defaultChecked={selectedUser?.isActive}
                                    />
                                    <Label htmlFor="isActive">Active</Label>
                                  </div>
                                  <Button type="submit" className="w-full" disabled={updateUserMutation.isPending}>
                                    {updateUserMutation.isPending ? "Updating..." : "Update User"}
                                  </Button>
                                </form>
                              </DialogContent>
                            </Dialog>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>
            </TabsContent>

            {/* System Tab */}
            <TabsContent value="system" className="space-y-6">
              <h2 className="text-xl font-semibold">System Management</h2>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Database Management</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span>Database Size</span>
                      <Badge variant="outline">{stats.databaseSize || "0 MB"}</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Total Tables</span>
                      <Badge variant="outline">{stats.totalTables || 0}</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Last Backup</span>
                      <Badge variant="outline">{stats.lastBackup || "Never"}</Badge>
                    </div>
                    <Separator />
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm">
                        <Database className="h-4 w-4 mr-2" />
                        Backup Now
                      </Button>
                      <Button variant="outline" size="sm">
                        <FileText className="h-4 w-4 mr-2" />
                        Export Data
                      </Button>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Performance Metrics</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span>Memory Usage</span>
                      <Badge variant="outline">{stats.memoryUsage || "0%"}</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>CPU Usage</span>
                      <Badge variant="outline">{stats.cpuUsage || "0%"}</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Disk Usage</span>
                      <Badge variant="outline">{stats.diskUsage || "0%"}</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span>Uptime</span>
                      <Badge variant="outline">{stats.uptime || "0 days"}</Badge>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Logs Tab */}
            <TabsContent value="logs" className="space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">System Logs</h2>
                <div className="flex items-center gap-2">
                  <Select>
                    <SelectTrigger className="w-32">
                      <SelectValue placeholder="Level" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Levels</SelectItem>
                      <SelectItem value="error">Error</SelectItem>
                      <SelectItem value="warning">Warning</SelectItem>
                      <SelectItem value="info">Info</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button variant="outline" size="sm">
                    <FileText className="h-4 w-4 mr-2" />
                    Export Logs
                  </Button>
                </div>
              </div>

              <Card>
                <CardContent className="p-0">
                  <ScrollArea className="h-96">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Level</TableHead>
                          <TableHead>Message</TableHead>
                          <TableHead>Source</TableHead>
                          <TableHead>Timestamp</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {logList.map((log: any, index: number) => (
                          <TableRow key={index}>
                            <TableCell>
                              <Badge className={
                                log.level === 'error' ? 'bg-red-100 text-red-800' :
                                log.level === 'warning' ? 'bg-yellow-100 text-yellow-800' :
                                'bg-blue-100 text-blue-800'
                              }>
                                {log.level}
                              </Badge>
                            </TableCell>
                            <TableCell className="max-w-md truncate">{log.message}</TableCell>
                            <TableCell>{log.source}</TableCell>
                            <TableCell>{log.timestamp}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </ScrollArea>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Analytics Tab */}
            <TabsContent value="analytics" className="space-y-6">
              <h2 className="text-xl font-semibold">System Analytics</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Daily Active Users</CardTitle>
                    <Users className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{analytics.userEngagement?.dailyActiveUsers || 0}</div>
                    <p className="text-xs text-muted-foreground">Session Duration: {analytics.userEngagement?.averageSessionDuration || "0 min"}</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">User Retention</CardTitle>
                    <BarChart3 className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{analytics.userEngagement?.userRetention || "0%"}</div>
                    <p className="text-xs text-muted-foreground">Bounce Rate: {analytics.userEngagement?.bounceRate || "0%"}</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">API Performance</CardTitle>
                    <Zap className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{analytics.performanceMetrics?.apiResponseTime || "0ms"}</div>
                    <p className="text-xs text-muted-foreground">Uptime: {analytics.performanceMetrics?.uptime || "0%"}</p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Revenue Growth</CardTitle>
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{analytics.businessMetrics?.revenueGrowth || "0%"}</div>
                    <p className="text-xs text-muted-foreground">Churn Rate: {analytics.businessMetrics?.churnRate || "0%"}</p>
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Feature Usage Analytics</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {Object.entries(analytics.featureUsage || {}).map(([feature, data]: [string, any]) => (
                        <div key={feature} className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="capitalize">{feature.replace(/([A-Z])/g, ' $1').trim()}</span>
                            <div className="flex items-center gap-2">
                              <span className="font-semibold">{data.usage}%</span>
                              <Badge variant="outline" className="text-green-600">{data.trend}</Badge>
                            </div>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-blue-600 h-2 rounded-full" 
                              style={{ width: `${data.usage}%` }}
                            ></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Industry Breakdown</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {(analytics.workplaceBreakdown || []).map((industry: any, index: number) => (
                        <div key={index} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                          <div>
                            <div className="font-medium capitalize">{industry.industry}</div>
                            <div className="text-sm text-muted-foreground">{industry.count} workplaces</div>
                          </div>
                          <div className="text-right">
                            <div className="font-semibold">{formatCurrency(industry.revenue)}</div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Performance Metrics</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <span>API Response Time</span>
                        <Badge variant="outline">{analytics.performanceMetrics?.apiResponseTime || "0ms"}</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Database Query Time</span>
                        <Badge variant="outline">{analytics.performanceMetrics?.databaseQueryTime || "0ms"}</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Page Load Time</span>
                        <Badge variant="outline">{analytics.performanceMetrics?.pageLoadTime || "0s"}</Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span>Error Rate</span>
                        <Badge variant="outline">{analytics.performanceMetrics?.errorRate || "0%"}</Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Recent Activity Trends</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      {(analytics.recentActivity || []).map((activity: any, index: number) => (
                        <div key={index} className="flex items-center justify-between">
                          <div>
                            <div className="font-medium capitalize">{activity.type.replace(/_/g, ' ')}</div>
                            <div className="text-sm text-muted-foreground">{activity.count.toLocaleString()} total</div>
                          </div>
                          <Badge variant="outline" className="text-green-600">{activity.trend}</Badge>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            {/* Integrations Tab */}
            <TabsContent value="integrations" className="space-y-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-semibold">Integration Management</h2>
                  <p className="text-muted-foreground">Manage workspace-level integrations for payroll processing</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center">
                        <span className="text-white text-xs font-bold">X</span>
                      </div>
                      Xero Integration
                    </CardTitle>
                    <CardDescription>
                      Connect with Xero for automated payroll processing
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="xero-enabled">Enable Xero Integration</Label>
                      <div className="flex items-center space-x-2">
                        <Switch 
                          id="xero-enabled"
                          checked={xeroSettings.xeroEnabled}
                          onCheckedChange={(checked) => updateXeroSetting('xeroEnabled', checked)}
                        />
                        <span className="text-sm text-muted-foreground">
                          Automatically sync payroll data to Xero
                        </span>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="xero-client-id">Xero Client ID</Label>
                      <Input
                        id="xero-client-id"
                        placeholder="OAuth2 Client ID from Xero Developer Portal"
                        value={xeroSettings.xeroClientId}
                        onChange={(e) => updateXeroSetting('xeroClientId', e.target.value)}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="xero-client-secret">Xero Client Secret</Label>
                      <Input
                        id="xero-client-secret"
                        type="password"
                        placeholder="OAuth2 Client Secret from Xero Developer Portal"
                        value={xeroSettings.xeroClientSecret}
                        onChange={(e) => updateXeroSetting('xeroClientSecret', e.target.value)}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="xero-redirect-uri">Redirect URI</Label>
                      <Input
                        id="xero-redirect-uri"
                        placeholder="OAuth2 redirect URI (configure in Xero app)"
                        value={xeroSettings.xeroRedirectUri || `${window.location.origin}/api/integrations/xero/callback`}
                        onChange={(e) => updateXeroSetting('xeroRedirectUri', e.target.value)}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="xero-scopes">Scopes</Label>
                      <Input
                        id="xero-scopes"
                        placeholder="Required OAuth2 scopes for Xero integration"
                        value={xeroSettings.xeroScopes || 'accounting.transactions payroll.employees payroll.payruns'}
                        onChange={(e) => updateXeroSetting('xeroScopes', e.target.value)}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Auto-sync Settings</Label>
                      <div className="flex items-center space-x-2">
                        <Switch 
                          checked={xeroSettings.xeroAutoSync}
                          onCheckedChange={(checked) => updateXeroSetting('xeroAutoSync', checked)}
                        />
                        <span className="text-sm text-muted-foreground">
                          Automatically sync payroll when periods are calculated
                        </span>
                      </div>
                    </div>
                    
                    <div className="pt-4 border-t">
                      <Button 
                        onClick={handleSaveXeroSettings}
                        disabled={!hasXeroChanges || saveXeroSettingsMutation.isPending}
                        className="w-full"
                      >
                        {saveXeroSettingsMutation.isPending ? "Saving..." : "Save Xero Settings"}
                      </Button>
                      {hasXeroChanges && (
                        <p className="text-sm text-muted-foreground mt-2">
                          You have unsaved changes
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-green-600 rounded flex items-center justify-center">
                        <span className="text-white text-xs font-bold">M</span>
                      </div>
                      MYOB Integration
                    </CardTitle>
                    <CardDescription>
                      Connect with MYOB for automated payroll processing
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="myob-enabled">Enable MYOB Integration</Label>
                      <div className="flex items-center space-x-2">
                        <Switch 
                          id="myob-enabled"
                          checked={myobSettings.myobEnabled}
                          onCheckedChange={(checked) => updateMyobSetting('myobEnabled', checked)}
                        />
                        <span className="text-sm text-muted-foreground">
                          Automatically sync payroll data to MYOB
                        </span>
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="myob-client-id">MYOB Client ID</Label>
                      <Input
                        id="myob-client-id"
                        placeholder="OAuth2 Client ID from MYOB Developer Portal"
                        value={myobSettings.myobClientId}
                        onChange={(e) => updateMyobSetting('myobClientId', e.target.value)}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="myob-client-secret">MYOB Client Secret</Label>
                      <Input
                        id="myob-client-secret"
                        type="password"
                        placeholder="OAuth2 Client Secret from MYOB Developer Portal"
                        value={myobSettings.myobClientSecret}
                        onChange={(e) => updateMyobSetting('myobClientSecret', e.target.value)}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="myob-redirect-uri">Redirect URI</Label>
                      <Input
                        id="myob-redirect-uri"
                        placeholder="OAuth2 redirect URI (configure in MYOB app)"
                        value={myobSettings.myobRedirectUri || `${window.location.origin}/api/integrations/myob/callback`}
                        onChange={(e) => updateMyobSetting('myobRedirectUri', e.target.value)}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="myob-scopes">Scopes</Label>
                      <Input
                        id="myob-scopes"
                        placeholder="Required OAuth2 scopes for MYOB integration"
                        value={myobSettings.myobScopes || 'CompanyFile'}
                        onChange={(e) => updateMyobSetting('myobScopes', e.target.value)}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label>Auto-sync Settings</Label>
                      <div className="flex items-center space-x-2">
                        <Switch 
                          checked={myobSettings.myobAutoSync}
                          onCheckedChange={(checked) => updateMyobSetting('myobAutoSync', checked)}
                        />
                        <span className="text-sm text-muted-foreground">
                          Automatically sync payroll when periods are calculated
                        </span>
                      </div>
                    </div>
                    
                    <div className="pt-4 border-t">
                      <Button 
                        onClick={handleSaveMyobSettings}
                        disabled={!hasMyobChanges || saveMyobSettingsMutation.isPending}
                        className="w-full"
                      >
                        {saveMyobSettingsMutation.isPending ? "Saving..." : "Save MYOB Settings"}
                      </Button>
                      {hasMyobChanges && (
                        <p className="text-sm text-muted-foreground mt-2">
                          You have unsaved changes
                        </p>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Card>
                <CardHeader>
                  <CardTitle>Integration Status</CardTitle>
                  <CardDescription>
                    Current status of all integrations across workplaces
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium">Xero Integration</h4>
                          <Badge variant={(xeroSettings.xeroEnabled && xeroSettings.xeroClientId && xeroSettings.xeroClientSecret) ? "default" : "secondary"}>
                            {(xeroSettings.xeroEnabled && xeroSettings.xeroClientId && xeroSettings.xeroClientSecret) ? "Enabled" : "Disabled"}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {(xeroSettings.xeroEnabled && xeroSettings.xeroClientId && xeroSettings.xeroClientSecret)
                            ? "Ready for workplace authentication" 
                            : xeroSettings.xeroClientId && xeroSettings.xeroClientSecret
                              ? "Enable integration to activate"
                              : "Configure Client ID and Secret to enable integration"
                          }
                        </p>
                      </div>
                      
                      <div className="p-4 border rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium">MYOB Integration</h4>
                          <Badge variant={(myobSettings.myobEnabled && myobSettings.myobClientId && myobSettings.myobClientSecret) ? "default" : "secondary"}>
                            {(myobSettings.myobEnabled && myobSettings.myobClientId && myobSettings.myobClientSecret) ? "Enabled" : "Disabled"}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {(myobSettings.myobEnabled && myobSettings.myobClientId && myobSettings.myobClientSecret)
                            ? "Ready for workplace authentication" 
                            : myobSettings.myobClientId && myobSettings.myobClientSecret
                              ? "Enable integration to activate"
                              : "Configure Client ID and Secret to enable integration"
                          }
                        </p>
                      </div>
                    </div>
                    
                    <div className="mt-6">
                      <h4 className="font-medium mb-3">Connected Workplaces</h4>
                      <div className="space-y-2">
                        {workplaceList.map((workplace: any) => (
                          <div key={workplace.id} className="flex items-center justify-between p-3 border rounded-lg">
                            <div>
                              <div className="font-medium">{workplace.name}</div>
                              <div className="text-sm text-muted-foreground">
                                {workplace.industry || 'No industry specified'}
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <Badge variant="outline" className="text-xs">
                                Xero: {workplace.xeroConnected ? 'Connected' : 'Not Connected'}
                              </Badge>
                              <Badge variant="outline" className="text-xs">
                                MYOB: {workplace.myobConnected ? 'Connected' : 'Not Connected'}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Settings Tab */}
            <TabsContent value="settings" className="space-y-6">
              <h2 className="text-xl font-semibold">System Settings</h2>
              
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>General Settings</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Maintenance Mode</Label>
                        <p className="text-sm text-muted-foreground">Put system in maintenance mode</p>
                      </div>
                      <Switch 
                        checked={settings.maintenanceMode || false}
                        onCheckedChange={(checked) => updateSystemSettingMutation.mutate({ key: 'maintenanceMode', value: checked })}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Registration Enabled</Label>
                        <p className="text-sm text-muted-foreground">Allow new user registration</p>
                      </div>
                      <Switch 
                        checked={settings.registrationEnabled !== false}
                        onCheckedChange={(checked) => updateSystemSettingMutation.mutate({ key: 'registrationEnabled', value: checked })}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Email Notifications</Label>
                        <p className="text-sm text-muted-foreground">Send system notifications via email</p>
                      </div>
                      <Switch 
                        checked={settings.emailNotifications !== false}
                        onCheckedChange={(checked) => updateSystemSettingMutation.mutate({ key: 'emailNotifications', value: checked })}
                      />
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Security Settings</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Two-Factor Authentication</Label>
                        <p className="text-sm text-muted-foreground">Require 2FA for admin accounts</p>
                      </div>
                      <Switch 
                        checked={settings.require2FA || false}
                        onCheckedChange={(checked) => updateSystemSettingMutation.mutate({ key: 'require2FA', value: checked })}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Password Complexity</Label>
                        <p className="text-sm text-muted-foreground">Enforce strong password requirements</p>
                      </div>
                      <Switch 
                        checked={settings.passwordComplexity !== false}
                        onCheckedChange={(checked) => updateSystemSettingMutation.mutate({ key: 'passwordComplexity', value: checked })}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Session Timeout</Label>
                        <p className="text-sm text-muted-foreground">Auto-logout after inactivity</p>
                      </div>
                      <Select 
                        value={settings.sessionTimeout || '30'}
                        onValueChange={(value) => updateSystemSettingMutation.mutate({ key: 'sessionTimeout', value })}
                      >
                        <SelectTrigger className="w-24">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="15">15 min</SelectItem>
                          <SelectItem value="30">30 min</SelectItem>
                          <SelectItem value="60">1 hour</SelectItem>
                          <SelectItem value="120">2 hours</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
