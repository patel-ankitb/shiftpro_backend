import { useState } from "react";
import Sidebar from "@/components/layout/sidebar";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Plus, Edit, Trash2, MapPin } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertLocationSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { DataTable } from "@/components/ui/data-table";
import { useAuth } from "@/hooks/use-auth";

export default function LocationsPage() {
  const { user } = useAuth();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<any>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: locations = [], isLoading } = useQuery({ queryKey: ["/api/locations"] });
  const locationColumns = [
    { key: 'name', header: 'Location name' }, 
    { key: 'address', header: 'Address' },
    { key: 'phone', header: 'Phone' },
    {key:"action", header: "Actions", utils:["update","delete"]}
  ];
  const form = useForm({
    resolver: zodResolver(insertLocationSchema),
    defaultValues: { name: "", address: "", phone: "", isActive: true },
  });

  const timezone = user?.workPlaceTz || "Australia/Melbourne";
const createMutation = useMutation({
  mutationFn: (data: any) => apiRequest("/api/locations", "POST", data),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
    toast({ title: "Location created successfully" });
    setIsDialogOpen(false);
    form.reset();
  },
  onError: (error: any) => {
    toast({
      title: "Error creating location",
      description: error?.message || "Something went wrong",
      variant: "destructive",
    });
  },
});

const updateMutation = useMutation({
  mutationFn: ({ id, data }: { id: number; data: any }) =>
    apiRequest(`/api/locations/${id}`, "PUT", data),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
    toast({ title: "Location updated successfully" });
    setIsDialogOpen(false);
    setEditingLocation(null);
    form.reset();
  },
  onError: (error: any) => {
    toast({
      title: "Error updating location",
      description: error?.message || "Something went wrong",
      variant: "destructive",
    });
  },
});

const deleteMutation = useMutation({
  mutationFn: (id: number) => apiRequest(`/api/locations/${id}`, "DELETE"),
  onSuccess: () => {
    queryClient.invalidateQueries({ queryKey: ["/api/locations"] });
    toast({ title: "Location deleted successfully" });
  },
  onError: (error: any) => {
    toast({
      title: "Error deleting location",
      description: error?.message || "Something went wrong",
      variant: "destructive",
    });
  },
});

  const handleSubmit = (data: any) => {
    if (editingLocation) updateMutation.mutate({ id: editingLocation.id, data });
    else createMutation.mutate(data);
  };

  const handleEdit = (location: any) => {
    setEditingLocation(location);
    form.reset({ name: location.name, address: location.address, phone: location.phone || "", isActive: location.isActive });
    setIsDialogOpen(true);
  };
  
  const handleDelete = (id:number) => {
    deleteMutation.mutate(id)
  }
  
  return (
    <div className="flex h-screen bg-background">
      {/* <Sidebar /> Sidebar on left */}
 <div className="flex-1 flex flex-col overflow-hidden">
    <header className="bg-card shadow-sm border-b border-border px-6 pt-4 pb-2">
         <div className="flex items-center justify-between ">
           <div>
             <h1 className="text-2xl font-bold">Locations</h1><p className="text-sm text-muted-foreground">
    Organize and manage all your company's physical offices, branches, and worksites.
</p></div>
         
          
          <Button onClick={() => setIsDialogOpen(true)}>
            <Plus className="h-4 w-4 mr-2" /> Add Location
          </Button>
        </div>
       </header>
      <main className="flex-1 p-6 overflow-auto">
       
   <DataTable

                   searchable={true}
                   columns={locationColumns}
                   data={
                   Array.isArray(locations) ? locations : []
                   }
                  //  searchable={true}
                   pageSize={5}
                   searchPlaceholder="Search..."
                   handleEdit={handleEdit}
                   handleDelete={handleDelete}
                 isLoading={isLoading}
                 timeZone={timezone}
                 />




        <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) setEditingLocation(null); }}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{editingLocation ? "Edit Location" : "Add Location"}</DialogTitle>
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
                <FormField control={form.control} name="address" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl><Textarea {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />
                <FormField control={form.control} name="phone" render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )} />

                <div className="flex gap-2 pt-4">
                  <Button type="button" variant="outline" className="flex-1" onClick={() => setIsDialogOpen(false)}>Cancel</Button>
                  <Button type="submit" className="flex-1">{editingLocation ? "Update" : "Add"}</Button>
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
