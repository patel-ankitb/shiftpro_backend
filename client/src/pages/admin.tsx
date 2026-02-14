import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2, Settings, MapPin, Building2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertLocationSchema, insertDepartmentSchema, insertShiftTypeSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import MobileNav from "@/components/layout/mobile-nav";

export default function Admin() {
  // Get tab from URL params or default to locations
  const urlParams = new URLSearchParams(window.location.search);
  const initialTab = urlParams.get('tab') || "locations";
  const [selectedTab, setSelectedTab] = useState(initialTab);
  const [isLocationDialogOpen, setIsLocationDialogOpen] = useState(false);
  const [isDepartmentDialogOpen, setIsDepartmentDialogOpen] = useState(false);
  const [isShiftTypeDialogOpen, setIsShiftTypeDialogOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<any>(null);
  const [editingDepartment, setEditingDepartment] = useState<any>(null);
  const [editingShiftType, setEditingShiftType] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: locations = [] } = useQuery({
    queryKey: ["/api/locations"],
  });

  const { data: departments = [] } = useQuery({
    queryKey: ["/api/departments"],
  });

  const { data: shiftTypes = [] } = useQuery({
    queryKey: ["/api/shift-types"],
  });

  const locationForm = useForm({
    resolver: zodResolver(insertLocationSchema),
    defaultValues: {
      name: "",
      address: "",
      phone: "",
      isActive: true,
    },
  });

  const departmentForm = useForm({
    resolver: zodResolver(insertDepartmentSchema),
    defaultValues: {
      name: "",
      description: "",
      locationId: undefined,
      isActive: true,
    },
  });

  const shiftTypeForm = useForm({
    resolver: zodResolver(insertShiftTypeSchema),
    defaultValues: {
      name: "",
      label: "",
      color: "bg-blue-100 text-blue-800 border-blue-200",
      description: "",
      isActive: true,
    },
  });

  const createLocationMutation = useMutation({
    mutationFn: (data: any) => apiRequest("/api/locations", "POST", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
      toast({ title: "Location created successfully" });
      setIsLocationDialogOpen(false);
      locationForm.reset();
    },
    onError: (error: any) => {
      toast({ title: "Error creating location", description: error.message, variant: "destructive" });
    },
  });

  const updateLocationMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => apiRequest(`/api/locations/${id}`, "PUT", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
      toast({ title: "Location updated successfully" });
      setIsLocationDialogOpen(false);
      setEditingLocation(null);
      locationForm.reset();
    },
    onError: (error: any) => {
      toast({ title: "Error updating location", description: error.message, variant: "destructive" });
    },
  });

  const deleteLocationMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/locations/${id}`, "DELETE"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
      toast({ title: "Location deleted successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error deleting location", description: error.message, variant: "destructive" });
    },
  });

  const createDepartmentMutation = useMutation({
    mutationFn: (data: any) => apiRequest("/api/departments", "POST", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/departments"] });
      toast({ title: "Department created successfully" });
      setIsDepartmentDialogOpen(false);
      departmentForm.reset();
    },
    onError: (error: any) => {
      toast({ title: "Error creating department", description: error.message, variant: "destructive" });
    },
  });

  const updateDepartmentMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => apiRequest(`/api/departments/${id}`, "PUT", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/departments"] });
      toast({ title: "Department updated successfully" });
      setIsDepartmentDialogOpen(false);
      setEditingDepartment(null);
      departmentForm.reset();
    },
    onError: (error: any) => {
      toast({ title: "Error updating department", description: error.message, variant: "destructive" });
    },
  });

  const deleteDepartmentMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/departments/${id}`, "DELETE"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/departments"] });
      toast({ title: "Department deleted successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error deleting department", description: error.message, variant: "destructive" });
    },
  });

  const createShiftTypeMutation = useMutation({
    mutationFn: (data: any) => apiRequest("/api/shift-types", "POST", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shift-types"] });
      toast({ title: "Shift type created successfully" });
      setIsShiftTypeDialogOpen(false);
      shiftTypeForm.reset();
    },
    onError: (error: any) => {
      toast({ title: "Error creating shift type", description: error.message, variant: "destructive" });
    },
  });

  const updateShiftTypeMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: any }) => apiRequest(`/api/shift-types/${id}`, "PUT", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shift-types"] });
      toast({ title: "Shift type updated successfully" });
      setIsShiftTypeDialogOpen(false);
      setEditingShiftType(null);
      shiftTypeForm.reset();
    },
    onError: (error: any) => {
      toast({ title: "Error updating shift type", description: error.message, variant: "destructive" });
    },
  });

  const deleteShiftTypeMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/shift-types/${id}`, "DELETE"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shift-types"] });
      toast({ title: "Shift type deleted successfully" });
    },
    onError: (error: any) => {
      toast({ title: "Error deleting shift type", description: error.message, variant: "destructive" });
    },
  });

  const handleLocationSubmit = (data: any) => {
    console.log('Location form data:', data);
    console.log('Form validation errors:', locationForm.formState.errors);
    if (editingLocation) {
      updateLocationMutation.mutate({ id: editingLocation.id, data });
    } else {
      createLocationMutation.mutate(data);
    }
  };

  const handleDepartmentSubmit = (data: any) => {
    console.log('Department form data:', data);
    console.log('Form validation errors:', departmentForm.formState.errors);
    if (editingDepartment) {
      updateDepartmentMutation.mutate({ id: editingDepartment.id, data });
    } else {
      createDepartmentMutation.mutate(data);
    }
  };

  const handleEditLocation = (location: any) => {
    setEditingLocation(location);
    locationForm.reset({
      name: location.name,
      address: location.address,
      phone: location.phone || "",
      isActive: location.isActive,
    });
    setIsLocationDialogOpen(true);
  };

  const handleEditDepartment = (department: any) => {
    setEditingDepartment(department);
    departmentForm.reset({
      name: department.name,
      description: department.description || "",
      locationId: department.locationId,
      isActive: department.isActive,
    });
    setIsDepartmentDialogOpen(true);
  };

  const handleShiftTypeSubmit = (data: any) => {
    console.log('Shift type form data:', data);
    console.log('Form validation errors:', shiftTypeForm.formState.errors);
    if (editingShiftType) {
      updateShiftTypeMutation.mutate({ id: editingShiftType.id, data });
    } else {
      createShiftTypeMutation.mutate(data);
    }
  };

  const handleEditShiftType = (shiftType: any) => {
    setEditingShiftType(shiftType);
    shiftTypeForm.reset({
      name: shiftType.name,
      label: shiftType.label,
      color: shiftType.color,
      description: shiftType.description || "",
      isActive: shiftType.isActive,
    });
    setIsShiftTypeDialogOpen(true);
  };

  return (
    <div className="flex h-screen bg-background">
      {/* <Sidebar /> */}
      
      <div className="flex-1 flex flex-col">
        <main className="flex-1 overflow-auto p-6">
          <div className="max-w-7xl mx-auto space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold text-foreground">Admin Panel</h1>
                <p className="text-muted-foreground">Manage locations, departments, and shift types</p>
              </div>
            </div>

            <Tabs value={selectedTab} onValueChange={(value) => {
              setSelectedTab(value);
              // Update URL without full page reload
              window.history.replaceState({}, '', `/admin?tab=${value}`);
            }}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="locations">Locations</TabsTrigger>
                <TabsTrigger value="departments">Departments</TabsTrigger>
                <TabsTrigger value="shift-types">Shift Types</TabsTrigger>
              </TabsList>

              <TabsContent value="locations" className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold">Locations</h2>
                  <Button onClick={() => setIsLocationDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Location
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {locations?.map((location: any) => (
                    <Card key={location.id} className="hover:shadow-md transition-shadow">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <CardTitle className="text-lg flex items-center gap-2">
                              <MapPin className="h-4 w-4" />
                              {location.name}
                            </CardTitle>
                            <Badge variant={location.isActive ? "default" : "secondary"}>
                              {location.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </div>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="sm" onClick={() => handleEditLocation(location)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => deleteLocationMutation.mutate(location.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <p className="text-sm text-muted-foreground">{location.address}</p>
                        {location.phone && (
                          <p className="text-sm text-muted-foreground">{location.phone}</p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="departments" className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold">Departments</h2>
                  <Button onClick={() => setIsDepartmentDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Department
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {departments?.map((department: any) => (
                    <Card key={department.id} className="hover:shadow-md transition-shadow">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <CardTitle className="text-lg flex items-center gap-2">
                              <Building2 className="h-4 w-4" />
                              {department.name}
                            </CardTitle>
                            <Badge variant={department.isActive ? "default" : "secondary"}>
                              {department.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </div>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="sm" onClick={() => handleEditDepartment(department)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => deleteDepartmentMutation.mutate(department.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        {department.description && (
                          <p className="text-sm text-muted-foreground">{department.description}</p>
                        )}
                        {department.locationId && (
                          <p className="text-sm text-muted-foreground">
                            Location: {locations?.find((l: any) => l.id === department.locationId)?.name || "Unknown"}
                          </p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>

              <TabsContent value="shift-types" className="space-y-6">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-semibold">Shift Types</h2>
                  <Button onClick={() => setIsShiftTypeDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Shift Type
                  </Button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {shiftTypes?.map((shiftType: any) => (
                    <Card key={shiftType.id} className="hover:shadow-md transition-shadow">
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between">
                          <div className="space-y-1">
                            <CardTitle className="text-lg flex items-center gap-2">
                              <div className={`w-3 h-3 rounded ${shiftType.color}`} />
                              {shiftType.label}
                            </CardTitle>
                            <Badge variant={shiftType.isActive ? "default" : "secondary"}>
                              {shiftType.isActive ? "Active" : "Inactive"}
                            </Badge>
                          </div>
                          <div className="flex gap-1">
                            <Button variant="ghost" size="sm" onClick={() => handleEditShiftType(shiftType)}>
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              onClick={() => deleteShiftTypeMutation.mutate(shiftType.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-2">
                        <p className="text-sm text-muted-foreground">Name: {shiftType.name}</p>
                        {shiftType.description && (
                          <p className="text-sm text-muted-foreground">{shiftType.description}</p>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </main>
      </div>

      <MobileNav />

      {/* Location Dialog */}
      <Dialog open={isLocationDialogOpen} onOpenChange={(open) => {
        setIsLocationDialogOpen(open);
        if (!open) {
          setEditingLocation(null);
          locationForm.reset();
        }
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingLocation ? "Edit Location" : "Add New Location"}
            </DialogTitle>
          </DialogHeader>
          <Form {...locationForm}>
            <form onSubmit={locationForm.handleSubmit(handleLocationSubmit)} className="space-y-4">
              <FormField
                control={locationForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Main Store" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={locationForm.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Enter full address..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={locationForm.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. (02) 1234 5678" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsLocationDialogOpen(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createLocationMutation.isPending || updateLocationMutation.isPending}
                  className="flex-1"
                >
                  {createLocationMutation.isPending || updateLocationMutation.isPending
                    ? "Saving..."
                    : editingLocation
                    ? "Update Location"
                    : "Add Location"
                  }
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Department Dialog */}
      <Dialog open={isDepartmentDialogOpen} onOpenChange={(open) => {
        setIsDepartmentDialogOpen(open);
        if (!open) {
          setEditingDepartment(null);
          departmentForm.reset();
        }
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingDepartment ? "Edit Department" : "Add New Department"}
            </DialogTitle>
          </DialogHeader>
          <Form {...departmentForm}>
            <form onSubmit={departmentForm.handleSubmit(handleDepartmentSubmit)} className="space-y-4">
              <FormField
                control={departmentForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Department Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Sales, Kitchen, Management" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={departmentForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Describe the department's role..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={departmentForm.control}
                name="locationId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location (Optional)</FormLabel>
                    <Select onValueChange={(value) => field.onChange(value === "none" ? undefined : parseInt(value))} value={field.value?.toString() || "none"}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select location" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">All Locations</SelectItem>
                        {locations?.map((location: any) => (
                          <SelectItem key={location.id} value={location.id.toString()}>
                            {location.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsDepartmentDialogOpen(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createDepartmentMutation.isPending || updateDepartmentMutation.isPending}
                  className="flex-1"
                >
                  {createDepartmentMutation.isPending || updateDepartmentMutation.isPending
                    ? "Saving..."
                    : editingDepartment
                    ? "Update Department"
                    : "Add Department"
                  }
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Shift Type Dialog */}
      <Dialog open={isShiftTypeDialogOpen} onOpenChange={(open) => {
        setIsShiftTypeDialogOpen(open);
        if (!open) {
          setEditingShiftType(null);
          shiftTypeForm.reset();
        }
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingShiftType ? "Edit Shift Type" : "Add New Shift Type"}
            </DialogTitle>
          </DialogHeader>
          <Form {...shiftTypeForm}>
            <form onSubmit={shiftTypeForm.handleSubmit(handleShiftTypeSubmit)} className="space-y-4">
              <FormField
                control={shiftTypeForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Shift Type Name</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. morning, evening, night" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={shiftTypeForm.control}
                name="label"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Display Label</FormLabel>
                    <FormControl>
                      <Input placeholder="e.g. Morning Shift, Evening Shift" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={shiftTypeForm.control}
                name="color"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Color Classes</FormLabel>
                    <FormControl>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <SelectTrigger>
                          <SelectValue placeholder="Select color scheme" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="bg-blue-100 text-blue-800 border-blue-200">Blue</SelectItem>
                          <SelectItem value="bg-green-100 text-green-800 border-green-200">Green</SelectItem>
                          <SelectItem value="bg-red-100 text-red-800 border-red-200">Red</SelectItem>
                          <SelectItem value="bg-yellow-100 text-yellow-800 border-yellow-200">Yellow</SelectItem>
                          <SelectItem value="bg-purple-100 text-purple-800 border-purple-200">Purple</SelectItem>
                          <SelectItem value="bg-pink-100 text-pink-800 border-pink-200">Pink</SelectItem>
                          <SelectItem value="bg-indigo-100 text-indigo-800 border-indigo-200">Indigo</SelectItem>
                          <SelectItem value="bg-gray-100 text-gray-800 border-gray-200">Gray</SelectItem>
                        </SelectContent>
                      </Select>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={shiftTypeForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description (Optional)</FormLabel>
                    <FormControl>
                      <Textarea placeholder="Describe this shift type..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsShiftTypeDialogOpen(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createShiftTypeMutation.isPending || updateShiftTypeMutation.isPending}
                  className="flex-1"
                >
                  {createShiftTypeMutation.isPending || updateShiftTypeMutation.isPending
                    ? "Saving..."
                    : editingShiftType
                    ? "Update Shift Type"
                    : "Add Shift Type"
                  }
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
