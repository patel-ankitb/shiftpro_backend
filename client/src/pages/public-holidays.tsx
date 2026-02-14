import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { format, startOfYear, endOfYear } from "date-fns";
import { Calendar, Plus, Trash2, Edit2, Download, Upload, CalendarDays } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Sidebar } from "@/components/layout/sidebar";
import type { PublicHoliday, InsertPublicHoliday } from "@shared/schema";
import { getWorkplaceTimezone } from "@/lib/date-utils";
import moment from "moment-timezone";
import { useAuth } from "@/hooks/use-auth";

// Australian public holidays for pre-population
const australianHolidays = [
  { name: "New Year's Day", date: "01-01", holidayType: "national", isRecurring: true },
  { name: "Australia Day", date: "01-26", holidayType: "national", isRecurring: true },
  { name: "Good Friday", date: "03-29", holidayType: "national", isRecurring: false }, // Variable date
  { name: "Easter Saturday", date: "03-30", holidayType: "national", isRecurring: false },
  { name: "Easter Monday", date: "04-01", holidayType: "national", isRecurring: false },
  { name: "Anzac Day", date: "04-25", holidayType: "national", isRecurring: true },
  { name: "Queen's Birthday", date: "06-10", holidayType: "state", isRecurring: false }, // Variable date
  { name: "Christmas Day", date: "12-25", holidayType: "national", isRecurring: true },
  { name: "Boxing Day", date: "12-26", holidayType: "national", isRecurring: true },
];

export default function PublicHolidaysPage() {
   const { user } = useAuth();
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [editingHoliday, setEditingHoliday] = useState<PublicHoliday | null>(null);
  const [isImportDialogOpen, setIsImportDialogOpen] = useState(false);
  const { toast } = useToast();


  const timeZone = user?.workPlaceTz || "Australia/Melbourne";

  // Form state
  const [formData, setFormData] = useState<Partial<InsertPublicHoliday>>({
    name: "",
    date: moment.tz(new Date(), timeZone).toDate(),
    year: selectedYear,
    holidayType: "national",
    isRecurring: false,
    description: "",
    isActive: true,
  });

  // Fetch public holidays
  const { data: holidays, isLoading } = useQuery<PublicHoliday[]>({
    queryKey: [`/api/public-holidays?year=${selectedYear}`],
  });

  // Create holiday mutation
  const createHolidayMutation = useMutation({
    mutationFn: (data: InsertPublicHoliday) =>
      apiRequest("/api/public-holidays", "POST", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/public-holidays?year=${selectedYear}`] });
      toast({ title: "Success", description: "Public holiday created successfully" });
      setIsAddDialogOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create public holiday",
        variant: "destructive",
      });
    },
  });

  // Update holiday mutation
  const updateHolidayMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<InsertPublicHoliday> }) =>
      apiRequest(`/api/public-holidays/${id}`, "PUT", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/public-holidays?year=${selectedYear}`] });
      toast({ title: "Success", description: "Public holiday updated successfully" });
      setEditingHoliday(null);
      setIsAddDialogOpen(false);
      resetForm();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update public holiday",
        variant: "destructive",
      });
    },
  });

  // Delete holiday mutation
  const deleteHolidayMutation = useMutation({
    mutationFn: (id: number) => apiRequest(`/api/public-holidays/${id}`, "DELETE"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/public-holidays?year=${selectedYear}`] });
      toast({ title: "Success", description: "Public holiday deleted successfully" });
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to delete public holiday",
        variant: "destructive",
      });
    },
  });

  // Bulk import mutation
  const bulkImportMutation = useMutation({
    mutationFn: (holidaysData: InsertPublicHoliday[]) =>
      apiRequest("/api/public-holidays/bulk", "POST", { holidays: holidaysData }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [`/api/public-holidays?year=${selectedYear}`] });
      toast({ title: "Success", description: "Public holidays imported successfully" });
      setIsImportDialogOpen(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to import public holidays",
        variant: "destructive",
      });
    },
  });

  const resetForm = () => {
    setFormData({
      name: "",
      date: moment.tz(new Date(), timeZone).toDate(),
      year: selectedYear,
      holidayType: "national",
      isRecurring: false,
      description: "",
      isActive: true,
    });
  };

  const handleSubmit = () => {
    if (!formData.name || !formData.date) {
      toast({
        title: "Validation Error",
        description: "Please provide holiday name and date",
        variant: "destructive",
      });
      return;
    }

    const holidayData: InsertPublicHoliday = {
      ...formData,
      year: new Date(formData.date!).getFullYear(),
    } as InsertPublicHoliday;

    if (editingHoliday) {
      updateHolidayMutation.mutate({ id: editingHoliday.id, data: holidayData });
    } else {
      createHolidayMutation.mutate(holidayData);
    }
  };

  const handleEdit = (holiday: PublicHoliday) => {
    setEditingHoliday(holiday);
    setFormData({
      name: holiday.name,
      date: moment.tz(holiday.date, timeZone).toDate(),
      year: holiday.year,
      holidayType: holiday.holidayType as "national" | "state" | "local" | "workplace",
      isRecurring: holiday.isRecurring || false,
      description: holiday.description || "",
      isActive: holiday.isActive || true,
    });
    setIsAddDialogOpen(true);
  };

  const importAustralianHolidays = () => {
    const holidaysToImport: InsertPublicHoliday[] = australianHolidays.map(
      (holiday) => ({
        name: holiday.name,
        // Convert to the desired timezone and set start of day
        date: moment
          .tz(`${selectedYear}-${holiday.date}`, "YYYY-MM-DD", timeZone)
          .startOf("day")
          .toDate(),
        year: selectedYear,
        holidayType: holiday.holidayType as
          | "national"
          | "state"
          | "local"
          | "workplace",
        isRecurring: holiday.isRecurring,
        description: `Australian ${holiday.holidayType} holiday`,
        isActive: true,
      })
    );

    bulkImportMutation.mutate(holidaysToImport);
  };

  const years = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() + i);

  const getHolidayTypeColor = (type: string) => {
    switch (type) {
      case "national": return "bg-blue-100 text-blue-800 border-blue-200";
      case "state": return "bg-green-100 text-green-800 border-green-200";
      case "local": return "bg-orange-100 text-orange-800 border-orange-200";
      case "workplace": return "bg-purple-100 text-purple-800 border-purple-200";
      default: return "bg-gray-100 text-gray-800 border-gray-200";
    }
  }; 

  useEffect(() => {
    if (!isAddDialogOpen) {
      setFormData({
        name: "",
        date: moment.tz(new Date(), timeZone).toDate(),
        year: selectedYear,
        holidayType: "national",
        isRecurring: false,
        description: "",
        isActive: true,
      })
    }
  }, [isAddDialogOpen]);


  return (
    <div className="flex h-screen bg-background">
      {/* <Sidebar /> */}
      <div className="flex-1 flex flex-col">
        <header className="bg-card shadow-sm border-b border-border px-6 pt-4 pb-2">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Public Holidays</h1>
              <p className="text-sm text-muted-foreground">
                Configure public holidays for scheduling and payroll
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Select
                value={selectedYear.toString()}
                onValueChange={(value) => setSelectedYear(parseInt(value))}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {years.map(year => (
                    <SelectItem key={year} value={year.toString()}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Dialog open={isImportDialogOpen} onOpenChange={setIsImportDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline">
                    <Upload className="h-4 w-4 mr-2" />
                    Import
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Import Public Holidays</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <p className="text-sm text-muted-foreground">
                      Import standard Australian public holidays for {selectedYear}
                    </p>
                    <Button
                      onClick={importAustralianHolidays}
                      disabled={bulkImportMutation.isPending}
                      className="w-full"
                    >
                      <CalendarDays className="h-4 w-4 mr-2" />
                      Import Australian Holidays
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
              <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Holiday
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>
                      {editingHoliday ? "Edit Public Holiday" : "Add Public Holiday"}
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label htmlFor="name">Holiday Name</Label>
                      <Input
                        id="name"
                        value={formData.name || ""}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="e.g., Christmas Day"
                      />
                    </div>
                    <div>
                      <Label htmlFor="date">Date</Label>
                      <Input
                        id="date"
                        type="date"
                        value={
                          formData.date
                            ? moment
                                .tz(formData.date, timeZone)
                                .format("YYYY-MM-DD") // normalized for <input type="date" />
                            : ""
                        }
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            // store as a real Date object in the correct timezone
                            date: moment
                              .tz(e.target.value, "YYYY-MM-DD", timeZone)
                              .toDate(),
                          })
                        }
                      />
                    </div>
                    <div>
                      <Label htmlFor="holidayType">Holiday Type</Label>
                      <Select
                        value={formData.holidayType}
                        onValueChange={(value) => setFormData({ ...formData, holidayType: value as any })}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="national">National</SelectItem>
                          <SelectItem value="state">State</SelectItem>
                          <SelectItem value="local">Local</SelectItem>
                          <SelectItem value="workplace">Workplace</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex items-center space-x-2">
                      <input
                        type="checkbox"
                        id="isRecurring"
                        checked={formData.isRecurring}
                        onChange={(e) => setFormData({ ...formData, isRecurring: e.target.checked })}
                      />
                      <Label htmlFor="isRecurring">Recurring annually</Label>
                    </div>
                    <div>
                      <Label htmlFor="description">Description (Optional)</Label>
                      <Input
                        id="description"
                        value={formData.description || ""}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        placeholder="Additional notes about this holiday"
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        onClick={() => {
                          setIsAddDialogOpen(false);
                          setEditingHoliday(null);
                          resetForm();
                        }}
                      >
                        Cancel
                      </Button>
                      <Button
                        onClick={handleSubmit}
                        disabled={createHolidayMutation.isPending || updateHolidayMutation.isPending}
                      >
                        {editingHoliday ? "Update" : "Create"}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-6">
          <div className="space-y-6">
            {isLoading ? (
              <div className="text-center py-8">Loading public holidays...</div>
            ) : holidays && Array.isArray(holidays) && holidays.length > 0 ? (
              <div className="grid gap-4">
                {holidays
                  .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
                  .map((holiday) => (
                    <Card key={holiday.id}>
                      <CardContent className="flex items-center justify-between p-4">
                        <div className="flex items-center space-x-4">
                          <Calendar className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <h3 className="font-medium">{holiday.name}</h3>
                            <p className="text-sm text-muted-foreground">
                              {moment
                                .tz(holiday.date, timeZone)
                                .format("dddd, MMMM D, YYYY")}
                              {holiday.description &&
                                ` • ${holiday.description}`}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge className={getHolidayTypeColor(holiday.holidayType)}>
                            {holiday.holidayType}
                          </Badge>
                          {holiday.isRecurring && (
                            <Badge variant="outline">Recurring</Badge>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleEdit(holiday)}
                          >
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => deleteHolidayMutation.mutate(holiday.id)}
                            disabled={deleteHolidayMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
              </div>
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No Public Holidays</h3>
                  <p className="text-muted-foreground text-center mb-4">
                    No public holidays configured for {selectedYear}.
                    <br />
                    Add holidays to help with scheduling and payroll calculations.
                  </p>
                  <Button onClick={() => setIsAddDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add First Holiday
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
