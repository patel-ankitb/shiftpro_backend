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
import { Plus, Edit, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertShiftTypeSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { DataTable } from "@/components/ui/data-table";
import { useAuth } from "@/hooks/use-auth";

export default function ShiftTypesPage() {
  const { user } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingShiftType, setEditingShiftType] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: shiftTypes = [],isLoading } = useQuery({ queryKey: ["/api/shift-types"] });
 
    const shiftTypeColumn = [
      { key: 'name', header: 'Shift Name' },
      { key: 'color', header: 'Color' ,format: 'color'},
      { key: 'description', header: 'Description' ,  maxLength: 10},
      { key: 'createdAt', header: 'createdAt',format: 'date' as const },
    {key:"action",header: "Actions",utils:["update","delete"]}
  ];

  const timezone = user?.workPlaceTz || "Australia/Melbourne";
  const form = useForm({
    resolver: zodResolver(insertShiftTypeSchema),
    defaultValues: { name: "", label: "", color: "bg-blue-100 text-blue-800 border-blue-200", description: "", isActive: true },
  });

 const createMutation = useMutation({
  mutationFn: (data: any) => apiRequest("/api/shift-types", "POST", data),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["/api/shift-types"] });
    toast({ title: "Shift type created successfully" });
    setIsDialogOpen(false);
    form.reset();
  },
  onError: (error: any) => {
    toast({
      title: "Error creating shift type",
      description: error?.message || "Something went wrong",
      variant: "destructive",
    });
  },
});

const updateMutation = useMutation({
  mutationFn: ({ id, data }: { id: number; data: any }) =>
    apiRequest(`/api/shift-types/${id}`, "PUT", data),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["/api/shift-types"] });
    toast({ title: "Shift type updated successfully" });
    setIsDialogOpen(false);
    setEditingShiftType(null);
    form.reset();
  },
  onError: (error: any) => {
    toast({
      title: "Error updating shift type",
      description: error?.message || "Something went wrong",
      variant: "destructive",
    });
  },
});

const deleteMutation = useMutation({
  mutationFn: (id: number) => apiRequest(`/api/shift-types/${id}`, "DELETE"),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["/api/shift-types"] });
    toast({ title: "Shift type deleted successfully" });
  },
  onError: (error: any) => {
    toast({
      title: "Error deleting shift type",
      description: error?.message || "Something went wrong",
      variant: "destructive",
    });
  },
});

  const handleSubmit = (data: any) => {
    if (editingShiftType) updateMutation.mutate({ id: editingShiftType.id, data });
    else createMutation.mutate(data);
  };

  const handleEdit = (shiftType: any) => {
    setEditingShiftType(shiftType);
    form.reset({
      name: shiftType.name,
      label: shiftType.label,
      color: shiftType.color,
      description: shiftType.description || "",
      isActive: shiftType.isActive,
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
                   <h1 className="text-2xl font-bold">Shift Types</h1>
                   <p className="text-sm text-muted-foreground">
    Create and manage shift types to assign work schedules and calculate hours accurately.
</p>
                </div>
         
          <Button onClick={() => setIsDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" /> Add Shift Type
          </Button>
        </div>
          </header>
            <main className="flex-1 p-6 overflow-auto">
      

            <DataTable 
         
                                    columns={shiftTypeColumn}
                                    data={
                                    Array.isArray(shiftTypes) ? shiftTypes : []
                                    }
                                    searchable={true}
                                    pageSize={5}
                                    searchPlaceholder="Search..."
                                    handleEdit={handleEdit}
                                    handleDelete={handleDelete}
                                    timeZone={timezone}
                                    isLoading={isLoading}
                                  />
                 

        <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) setEditingShiftType(null); }}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingShiftType ? "Edit Shift Type" : "Add Shift Type"}</DialogTitle>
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
                <FormField control={form.control} name="label" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Label</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
            <FormField
  control={form.control}
  name="color"
  render={({ field }) => (
    <FormItem>
      <FormLabel>Color Classes</FormLabel>
      <FormControl>
        <Select
          value={field.value}
          onValueChange={field.onChange}
        >
          <SelectTrigger>
            <SelectValue placeholder="Select color" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="bg-blue-100 text-blue-800 border-blue-200">Blue</SelectItem>
            <SelectItem value="bg-red-100 text-red-800 border-red-200">Red</SelectItem>
            <SelectItem value="bg-green-100 text-green-800 border-green-200">Green</SelectItem>
            <SelectItem value="bg-yellow-100 text-yellow-800 border-yellow-200">Yellow</SelectItem>
            <SelectItem value="bg-purple-100 text-purple-800 border-purple-200">Purple</SelectItem>
          </SelectContent>
        </Select>
      </FormControl>
      <FormMessage />
    </FormItem>
  )}
/>

                <FormField control={form.control} name="description" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl><Textarea {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <div className="flex gap-2 pt-4">
                  <Button type="button" variant="outline" className="flex-1" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                  <Button type="submit" className="flex-1">{editingShiftType ? "Update" : "Add"}</Button>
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
