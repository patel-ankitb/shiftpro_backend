import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, Edit, Trash2, Copy, Clock, Users, Calendar, Palette, ChevronDown, ChevronUp } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertShiftTemplateSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import Sidebar from "@/components/layout/sidebar";
import MobileNav from "@/components/layout/mobile-nav";
import TemplateBuilder from "@/components/templates/template-builder";
import { DataTable } from "@/components/ui/data-table";

type Shift = {
  id: string;
  startTime: string;
  endTime: string;
  shiftType: string;
  breakMinutes: number;
  minimumStaff: number;
  department: string;
};

type TemplateFormValues = {
  name: string;
  locationId: string;
  templateData: string;
  category: string;
  description: string;
  isActive: boolean;
  shifts: Shift[];
  totalStaffRequired: number;
  estimatedCost: number;
};

export default function Templates() {
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<any>(null);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: templates, isLoading } = useQuery({
    queryKey: ["/api/templates"],
  });

  const { data: locations } = useQuery({
    queryKey: ["/api/locations"],
  });

  const { data: departments } = useQuery({
    queryKey: ["/api/departments"],
  });

  const { data: shiftTypes } = useQuery({
    queryKey: ["/api/shift-types"],
  });

  const form = useForm<TemplateFormValues>({
    resolver: zodResolver(insertShiftTemplateSchema),
    defaultValues: {
      name: "",
      locationId: "all",
      templateData: "{}",
      category: "full-day",
      description: "",
      isActive: true,
      // User-friendly fields
      shifts: [],
      totalStaffRequired: 1,
      estimatedCost: 0,
    },
  });

  const createTemplateMutation = useMutation({
    mutationFn: async (data: any) => {
      // Build template data from user-friendly fields
      const templateData = {
        shifts: data.shifts || [],
        rules: {
          totalStaffRequired: data.totalStaffRequired || 1,
          estimatedCost: data.estimatedCost || 0,
          category: data.category,
        },
        metadata: {
          createdWith: "form-builder",
          description: data.description,
        }
      };
      
      const formattedData = {
        name: data.name,
        locationId: data.locationId && data.locationId !== "all" ? data.locationId : "all",
        templateData: JSON.stringify(templateData),
        category: data.category,
        description: data.description,
        isActive: data.isActive,
      };
      return apiRequest("/api/templates", "POST", formattedData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/templates"] });
      toast({
        title: "Template created",
        description: "The shift template has been successfully created.",
      });
      setIsCreateOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create template",
        variant: "destructive",
      });
    },
  });

  const updateTemplateMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      // Build template data from user-friendly fields
      const templateData = {
        shifts: data.shifts || [],
        rules: {
          totalStaffRequired: data.totalStaffRequired || 1,
          estimatedCost: data.estimatedCost || 0,
          category: data.category,
        },
        metadata: {
          createdWith: "form-builder",
          description: data.description,
        }
      };
      
      const formattedData = {
        name: data.name,
        locationId: data.locationId && data.locationId !== "all" ? data.locationId : "all",
        templateData: JSON.stringify(templateData),
        category: data.category,
        description: data.description,
        isActive: data.isActive,
      };
      return apiRequest(`/api/templates/${id}`, "PUT", formattedData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/templates"] });
      toast({
        title: "Template updated",
        description: "The shift template has been successfully updated.",
      });
      setIsCreateOpen(false);
      setEditingTemplate(null);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update template",
        variant: "destructive",
      });
    },
  });

  const deleteTemplateMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/templates/${id}`, "DELETE");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/templates"] });
      toast({
        title: "Template deleted",
        description: "The shift template has been successfully deleted.",
      });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete template",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: any) => {
    const shifts = form.getValues("shifts") || [];
    const totalStaffRequired = form.getValues("totalStaffRequired") || 1;
    const estimatedCost = form.getValues("estimatedCost") || 0;
    const formatted = { ...data, shifts, totalStaffRequired, estimatedCost };
    if (editingTemplate) {

      updateTemplateMutation.mutate({
        id: editingTemplate.id,
        data: formatted,
      });
    } else {
      createTemplateMutation.mutate(formatted);
    }
  };

  const handleBuilderSave = (templateData: any) => {
    const formData = {
      name: `Visual Template ${new Date().toLocaleDateString()}`,
      category: "full-day",
      description: "Created with visual builder",
      locationId: "all",
      templateData,
      isActive: true,
      shifts: templateData.shifts || [],
      totalStaffRequired: templateData.rules?.totalStaffRequired || 0,
      estimatedCost: templateData.rules?.estimatedCost || 0
    };
    
    createTemplateMutation.mutate(formData);
    setIsBuilderOpen(false);
  };

  const handleEdit = (template: any) => {
    setEditingTemplate(template);
    
    // Parse template data for user-friendly fields
    let templateData = template.templateData || {};

    // Handle case where templateData is a string
    if (typeof templateData === 'string') {
      try {
        templateData = JSON.parse(templateData);
      } catch (error) {
        console.error('Error parsing template data:', error);
        templateData = {};
      }
    }

    const shifts = templateData.shifts || [];
    const rules = templateData.rules || {};

    form.reset({
      name: template.name,
      locationId: template.locationId?.toString() || "all",
      templateData: JSON.stringify(templateData, null, 2),
      category: template.category,
      description: template.description || "",
      isActive: template.isActive,
      shifts: shifts,
      totalStaffRequired: rules.totalStaffRequired || shifts.reduce((sum: number, shift: any) => sum + (shift.minimumStaff || 1), 0),
      estimatedCost: rules.estimatedCost || 0,
    });
    setIsCreateOpen(true);
  };

  const handleDelete = (id: number) => {
      deleteTemplateMutation.mutate(id);
 
  };

  const predefinedTemplates = {
    "full-day": {
      name: "Full Day Standard",
      description: "8:00 AM - 5:00 PM with meal break",
      templateData: {
        shifts: [
          {
            startTime: "08:00",
            endTime: "17:00",
            breakMinutes: 60,
            shiftType: "morning",
            minimumStaff: 2,
            maxHours: 9,
            penaltyRates: {
              overtime: 1.5,
              weekend: 1.5,
              publicHoliday: 2.5
            }
          }
        ],
        rules: {
          minimumHours: 7.6,
          maximumHours: 9,
          restBetweenShifts: 12,
          mealBreakRequired: true,
          restBreaks: 2
        }
      }
    },
    "half-day": {
      name: "Half Day Morning",
      description: "8:00 AM - 1:00 PM",
      templateData: {
        shifts: [
          {
            startTime: "08:00",
            endTime: "13:00",
            breakMinutes: 15,
            shiftType: "morning",
            minimumStaff: 1,
            maxHours: 5
          }
        ],
        rules: {
          minimumHours: 3,
          maximumHours: 5,
          restBetweenShifts: 12,
          mealBreakRequired: false,
          restBreaks: 1
        }
      }
    },
    "casual": {
      name: "Casual Shift",
      description: "Flexible 3-6 hours with 25% loading",
      templateData: {
        shifts: [
          {
            startTime: "flexible",
            endTime: "flexible",
            breakMinutes: 15,
            shiftType: "flexible",
            minimumStaff: 1,
            maxHours: 6,
            casualLoading: 0.25
          }
        ],
        rules: {
          minimumHours: 3,
          maximumHours: 6,
          restBetweenShifts: 12,
          flexibleScheduling: true,
          casualLoading: 0.25
        }
      }
    },
    "split": {
      name: "Split Department Shift",
      description: "Multi-department coverage",
      templateData: {
        shifts: [
          {
            startTime: "08:00",
            endTime: "12:00",
            department: "A",
            breakMinutes: 15,
            shiftType: "morning"
          },
          {
            startTime: "13:00",
            endTime: "17:00",
            department: "B",
            breakMinutes: 15,
            shiftType: "afternoon"
          }
        ],
        rules: {
          minimumHours: 3,
          splitDepartments: true,
          supervisoryApprovalRequired: true
        }
      }
    }
  }; 

  const shiftTypeColumns = [
    { key: 'name', header: 'Template name', maxLength: 20 },
    { key: 'category', header: 'category' }, 
    { key: 'description', header: 'description' , maxLength: 10}, 
    { key: 'locationName', header: 'Location name', maxLength: 10 }, 
    { key: 'createdAt', header: 'createdAt', format: 'date' as const }, 
    { key: 'updatedAt', header: 'updatedAt', format: 'date' as const }, 
    {key:"action",header: "Actions",utils:["update","delete"]}
  ];

  const insertPredefinedTemplate = (templateKey: string) => {
    const template = predefinedTemplates[templateKey as keyof typeof predefinedTemplates];
    form.reset({
      name: template.name,
      locationId: "",
      templateData: JSON.stringify(template.templateData, null, 2),
      category: templateKey,
      description: template.description,
      isActive: true,
    });
    setIsCreateOpen(true);
  };

  const filteredTemplates = templates?.filter((template: any) => 
    selectedCategory === "all" || template.category === selectedCategory
).map((t)=> ({
  ...t,
  locationName: locations?.find((loc:any)=> loc.id === t.locationId)?.name,
  children:
   t.templateData.shifts

}));

  useEffect(() => {
    if (!isCreateOpen) {
      form.reset({
        name: "",
        locationId: "all",
        templateData: "{}",
        category: "full-day",
        description: "",
        isActive: true,
        shifts: [],
        totalStaffRequired: 1,
        estimatedCost: 0,
      });
      setEditingTemplate(null);
    }
  }, [isCreateOpen]);

 

  return (
    <div className="flex h-screen bg-background">
      {/* <Sidebar /> */}

      <div className="flex-1 flex flex-col overflow-hidden">
          <header className="bg-card shadow-sm border-b border-border px-6 pt-4 pb-2">
              <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold">Shift Templates</h1>
                <p className="text-sm text-muted-foreground">Manage dynamic shift templates for all scenarios</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={() => setIsBuilderOpen(true)}>
                  <Palette className="h-4 w-4 mr-2" />
                  Visual Builder
                </Button>
                <Button onClick={() => setIsCreateOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Template
                </Button>
              </div>
            </div>
          </header>
        <main className="flex-1 overflow-auto p-6">
             <DataTable
                             columns={shiftTypeColumns}
                             data={
                             Array.isArray(filteredTemplates) ? filteredTemplates : []
                             }
                            
                             searchable={true}
                             pageSize={5}
                             searchPlaceholder="Search..."
                             handleEdit={handleEdit}
                             handleDelete={handleDelete}
                             enableAccordion={true}
                             isLoading={isLoading}
                           />

        </main>
      </div>

      <MobileNav />

      {/* Visual Template Builder Dialog */}
      <Dialog open={isBuilderOpen} onOpenChange={setIsBuilderOpen}>
        <DialogContent className="max-w-7xl max-h-[95vh] overflow-hidden">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Palette className="h-5 w-5" />
              Visual Template Builder
            </DialogTitle>
          </DialogHeader>
          <div className="overflow-y-auto max-h-[80vh]">
            <TemplateBuilder onSave={handleBuilderSave} />
          </div>
        </DialogContent>
      </Dialog>

      {/* Create/Edit Template Dialog */}
      <Dialog open={isCreateOpen} onOpenChange={(open) => {
        setIsCreateOpen(open);
        if (!open) {
          setEditingTemplate(null);
          form.reset();
        }
      }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingTemplate ? "Edit Template" : "Create New Template"}
            </DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Template Name</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Morning Full Shift" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="full-day">Full Day</SelectItem>
                          <SelectItem value="half-day">Half Day</SelectItem>
                          <SelectItem value="casual">Casual</SelectItem>
                          <SelectItem value="split">Split Shifts</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="locationId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location (Optional)</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select location or leave blank for all" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="all">All Locations</SelectItem>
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

              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea
                        placeholder="Describe when and how to use this template..."
                        className="min-h-[80px]"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="totalStaffRequired"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Total Staff Required</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          onChange={(e) => field.onChange(parseInt(e.target.value) || 1)}
                          min="1"
                          placeholder="1"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="estimatedCost"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Estimated Daily Cost ($)</FormLabel>
                      <FormControl>
                        <Input
                          type="number"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          min="0"
                          step="0.01"
                          placeholder="0.00"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label className="text-sm font-medium">Shift Configuration</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const currentShifts = form.getValues("shifts") || [];
                      const newShift = {
                        id: Date.now().toString(),
                        startTime: "09:00",
                        endTime: "17:00",
                        shiftType: shiftTypes?.[0]?.name || "morning",
                        breakMinutes: 30,
                        minimumStaff: 1,
                        department: departments?.[0]?.name || "General"
                      };
                      form.setValue("shifts", [...currentShifts, newShift]);
                    }}
                  >
                    Add Shift
                  </Button>
                </div>

                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {(form.watch("shifts") || []).map((shift: any, index: number) => (
                    <ShiftConfigurationCard
                      key={shift.id || index}
                      shift={shift}
                      index={index}
                      onUpdate={(updatedShift) => {
                        const currentShifts = form.getValues("shifts") || [];
                        const newShifts = [...currentShifts];
                        newShifts[index] = updatedShift;
                        form.setValue("shifts", newShifts);
                      }}
                      onDelete={() => {
                        const currentShifts = form.getValues("shifts") || [];
                        form.setValue("shifts", currentShifts.filter((_: any, i: number) => i !== index));
                      }}
                    />
                  ))}
                  {(!form.watch("shifts") || form.watch("shifts").length === 0) && (
                    <div className="text-center py-8 text-muted-foreground">
                      <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      <p>No shifts configured yet</p>
                      <p className="text-sm">Use "Add Shift" or "Visual Builder" to create shifts</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsCreateOpen(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createTemplateMutation.isPending || updateTemplateMutation.isPending}
                  className="flex-1"
                >
                  {createTemplateMutation.isPending || updateTemplateMutation.isPending
                    ? "Saving..."
                    : editingTemplate
                    ? "Update Template"
                    : "Create Template"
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

function ShiftConfigurationCard({ shift, index, onUpdate, onDelete }: any) {
  const [isExpanded, setIsExpanded] = useState(false);

  // Fetch departments and shift types
  const { data: departments } = useQuery({
    queryKey: ["/api/departments"],
  });

  const { data: shiftTypes } = useQuery({
    queryKey: ["/api/shift-types"],
  });

  const timeSlots = Array.from({ length: 24 }, (_, i) => {
    const hour = i.toString().padStart(2, '0');
    return `${hour}:00`;
  });

  const handleFieldChange = (field: string, value: any) => {
    onUpdate({
      ...shift,
      [field]: value
    });
  };

  return (
    <div className="border rounded-lg">
      <div className="flex items-center gap-2 p-3">
        <div className="flex-1 grid grid-cols-4 gap-2 text-sm">
          <span>{shift.startTime} - {shift.endTime}</span>
          <span>{shift.department || "General"}</span>
          <span>{shift.minimumStaff || 1} staff</span>
          <span>{shift.breakMinutes || 30}min break</span>
        </div>
        <div className="flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded(!isExpanded)}
          >
            {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={onDelete}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
      
      {isExpanded && (
        <div className="border-t p-3 bg-gray-50 dark:bg-gray-800">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="text-xs font-medium">Start Time</Label>
              <Select
                value={shift.startTime || "09:00"}
                onValueChange={(value) => handleFieldChange("startTime", value)}
              >
                <SelectTrigger className="h-8 mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {timeSlots.map(time => (
                    <SelectItem key={time} value={time}>{time}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label className="text-xs font-medium">End Time</Label>
              <Select
                value={shift.endTime || "17:00"}
                onValueChange={(value) => handleFieldChange("endTime", value)}
              >
                <SelectTrigger className="h-8 mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {timeSlots.map(time => (
                    <SelectItem key={time} value={time}>{time}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label className="text-xs font-medium">Department</Label>
              <Select
                value={shift.department || departments?.[0]?.name || "General"}
                onValueChange={(value) => handleFieldChange("department", value)}
              >
                <SelectTrigger className="h-8 mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {departments?.map(dept => (
                    <SelectItem key={dept.id} value={dept.name}>{dept.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label className="text-xs font-medium">Shift Type</Label>
              <Select
                value={shift.shiftType || shiftTypes?.[0]?.name || "morning"}
                onValueChange={(value) => handleFieldChange("shiftType", value)}
              >
                <SelectTrigger className="h-8 mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {shiftTypes?.map(type => (
                    <SelectItem key={type.id} value={type.name}>{type.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label className="text-xs font-medium">Minimum Staff</Label>
              <Input
                type="number"
                value={shift.minimumStaff || 1}
                onChange={(e) => handleFieldChange("minimumStaff", parseInt(e.target.value) || 1)}
                min="1"
                className="h-8 mt-1"
              />
            </div>
            
            <div>
              <Label className="text-xs font-medium">Break Duration (minutes)</Label>
              <Select
                value={(shift.breakMinutes || 30).toString()}
                onValueChange={(value) => handleFieldChange("breakMinutes", parseInt(value))}
              >
                <SelectTrigger className="h-8 mt-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">No Break</SelectItem>
                  <SelectItem value="15">15 minutes</SelectItem>
                  <SelectItem value="30">30 minutes</SelectItem>
                  <SelectItem value="45">45 minutes</SelectItem>
                  <SelectItem value="60">60 minutes</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function TemplateCard({ template, onEdit, onDelete }: any) {
  const getCategoryColor = (category: string) => {
    switch (category) {
      case "full-day": return "bg-blue-100 text-blue-800 border-blue-200";
      case "half-day": return "bg-green-100 text-green-800 border-green-200";
      case "casual": return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "split": return "bg-purple-100 text-purple-800 border-purple-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const templateData = typeof template.templateData === 'string' 
    ? JSON.parse(template.templateData) 
    : template.templateData;

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg">{template.name}</CardTitle>
            <Badge className={getCategoryColor(template.category)}>
              {template.category}
            </Badge>
          </div>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" onClick={() => onEdit(template)}>
              <Edit className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onDelete(template.id)}>
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {template.description && (
          <p className="text-sm text-muted-foreground">{template.description}</p>
        )}
        
        <div className="flex items-center gap-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-1">
            <Clock className="h-4 w-4" />
            {templateData?.shifts?.length || 0} shifts
          </div>
          {templateData?.rules?.minimumHours && (
            <div className="flex items-center gap-1">
              <Users className="h-4 w-4" />
              {templateData.rules.minimumHours}h min
            </div>
          )}
        </div>

        {template.location && (
          <div className="flex items-center gap-1 text-sm text-muted-foreground">
            <Calendar className="h-4 w-4" />
            {template.location.name}
          </div>
        )}
        
        <div className="flex justify-between items-center pt-2">
          <Badge variant={template.isActive ? "default" : "secondary"}>
            {template.isActive ? "Active" : "Inactive"}
          </Badge>
          <Button variant="outline" size="sm">
            <Copy className="h-4 w-4 mr-1" />
            Apply
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
