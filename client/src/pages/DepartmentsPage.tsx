import { useState } from "react";
import Sidebar from "@/components/layout/sidebar";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2, Building2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertDepartmentSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { DataTable } from "@/components/ui/data-table";
import { useAuth } from "@/hooks/use-auth";

export default function DepartmentsPage() {
  const { user } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingDepartment, setEditingDepartment] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: departments = [], isLoading } = useQuery({ queryKey: ["/api/departments"] });

  const { data: locations = [] } = useQuery({ queryKey: ["/api/locations"] });
  

  const timezone = user?.workPlaceTz || "Australia/Melbourne";
  const departmentColumn = [
    { key: 'locationName', header: 'Location name' }, 
    { key: 'name', header: 'Department Name' },
    { key: 'description', header: 'Description' , maxLength: 10},
    {key:"action",header: "Actions",utils:["update","delete"]}
  ];

  const updatedDepartment = departments?.map(depart => {
    const location = locations?.find(loc => loc.id === depart.locationId);
    return {
      ...depart,
    locationName: location ? location.name : "Unknown"
    };
  });

  const form = useForm({
    resolver: zodResolver(insertDepartmentSchema),
    defaultValues: { name: "", description: "", locationId: undefined, isActive: true },
  });

  const createMutation = useMutation({
  mutationFn: (data: any) => apiRequest("/api/departments", "POST", data),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["/api/departments"] });
    toast({ title: "Department created successfully" });
    setIsDialogOpen(false);
    form.reset();
  },
  onError: (error: any) => {
    toast({
      title: "Error creating department",
      description: error?.message || "Something went wrong",
      variant: "destructive",
    });
  },
});

const updateMutation = useMutation({
  mutationFn: ({ id, data }: { id: number; data: any }) =>
    apiRequest(`/api/departments/${id}`, "PUT", data),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["/api/departments"] });
    toast({ title: "Department updated successfully" });
    setIsDialogOpen(false);
    setEditingDepartment(null);
    form.reset();
  },
  onError: (error: any) => {
    toast({
      title: "Error updating department",
      description: error?.message || "Something went wrong",
      variant: "destructive",
    });
  },
});

const deleteMutation = useMutation({
  mutationFn: (id: number) => apiRequest(`/api/departments/${id}`, "DELETE"),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["/api/departments"] });
    toast({ title: "Department deleted successfully" });
  },
  onError: (error: any) => {
    toast({
      title: "Error deleting department",
      description: error?.message || "Something went wrong",
      variant: "destructive",
    });
  },
});


  const handleSubmit = (data: any) => {
    if (editingDepartment) updateMutation.mutate({ id: editingDepartment.id, data });
    else createMutation.mutate(data);
  };

  const handleEdit = (department: any) => {
    setEditingDepartment(department);
    form.reset({
      name: department.name,
      description: department.description || "",
      locationId: department.locationId,
      isActive: department.isActive,
    });
    setIsDialogOpen(true);
  };
  const handleDelete = (id:number) =>{
    deleteMutation.mutate(id)
  }

  return (
    <div className="flex h-screen">
      {/* <Sidebar /> */}
      <div className="flex-1 flex flex-col overflow-hidden">
         <header className="bg-card shadow-sm border-b border-border px-6 pt-4 pb-2">
         <div className="flex items-center justify-between">
          <div>
              <h1 className="text-2xl font-bold">Departments</h1><p className="text-sm text-muted-foreground">
    Create and manage departments to structure your organization and categorize employees.
</p></div>
        
          <Button onClick={() => setIsDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" /> Add Department
          </Button>
        </div>

       </header>
      <main className="flex-1 p-6 overflow-auto">

            <DataTable 
                  searchable={true}
                            searchPlaceholder="Search..."
                             columns={departmentColumn}
                             data={
                             Array.isArray(updatedDepartment) ? updatedDepartment : []
                             }
                            //  searchable={true}
                             pageSize={5}
                             handleEdit={handleEdit}
                             handleDelete={handleDelete}
                             isLoading={isLoading}
                             timeZone={timezone}
                           />
          
                             

        <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) setEditingDepartment(null); }}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingDepartment ? "Edit Department" : "Add Department"}</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
                <FormField control={form.control} name="name" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Name</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="description" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl><Textarea {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="locationId" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location</FormLabel>
                    <Select value={field.value?.toString() || "none"} onValueChange={(v) => field.onChange(v === "none" ? undefined : parseInt(v))}>
                      <SelectTrigger><SelectValue placeholder="Select location" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">All Locations</SelectItem>
                        {locations.map((l: any) => (<SelectItem key={l.id} value={l.id.toString()}>{l.name}</SelectItem>))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )} />

                <div className="flex gap-2 pt-4">
                  <Button type="button" variant="outline" className="flex-1" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                  <Button type="submit" className="flex-1">{editingDepartment ? "Update" : "Add"}</Button>
                </div>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </main>
      </div>
      
    </div>
  );
}
