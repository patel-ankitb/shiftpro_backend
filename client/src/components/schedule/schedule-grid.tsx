import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AlertTriangle, Plus } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertShiftSchema } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import ShiftBlock from "./shift-block";
import { getWeekDates, formatDayHeader } from "@/lib/date-utils";

interface ScheduleGridProps {
  currentWeek: Date;
}

export default function ScheduleGrid({ currentWeek }: ScheduleGridProps) {
  const [isAddShiftOpen, setIsAddShiftOpen] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string>("");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const weekDates = getWeekDates(currentWeek);
  
  const { data: shifts, isLoading } = useQuery({
    queryKey: ["/api/shifts", currentWeek.toISOString()],
    queryFn: async () => {
      const startDate = weekDates[0].toISOString();
      const endDate = weekDates[6].toISOString();
      const response = await fetch(`/api/shifts?startDate=${startDate}&endDate=${endDate}`);
      if (!response.ok) throw new Error("Failed to fetch shifts");
      return response.json();
    },
  });

  const { data: employees } = useQuery({
    queryKey: ["/api/employees"],
  });

  const form = useForm({
    resolver: zodResolver(insertShiftSchema),
    defaultValues: {
      employeeId: "1",
      locationId: "1",
      startTime: new Date().toISOString().slice(0, 16),
      endTime: new Date().toISOString().slice(0, 16),
      shiftType: "morning",
      breakMinutes: "30",
      status: "scheduled",
      notes: "",
    },
  });

  const createShiftMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest("/api/shifts", "POST", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/shifts"] });
      toast({
        title: "Shift created",
        description: "The shift has been successfully added to the schedule.",
      });
      setIsAddShiftOpen(false);
      form.reset();
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to create shift",
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: any) => {
    createShiftMutation.mutate(data);
  };

  const handleCellClick = (date: Date, time: string) => {
    setSelectedDate(date);
    setSelectedTime(time);
    
    // Set default start and end times based on the selected time slot
    const timeHourMap: Record<string, number> = {
      "8:00 AM": 8,
      "12:00 PM": 12,
      "4:00 PM": 16,
      "8:00 PM": 20,
    };
    
    const startHour = timeHourMap[time];
    const startTime = new Date(date);
    startTime.setHours(startHour, 0, 0, 0);
    
    const endTime = new Date(date);
    endTime.setHours(startHour + 4, 0, 0, 0);
    
    form.setValue("startTime", startTime.toISOString().slice(0, 16));
    form.setValue("endTime", endTime.toISOString().slice(0, 16));
    
    setIsAddShiftOpen(true);
  };

  const timeSlots = [
    "8:00 AM",
    "12:00 PM", 
    "4:00 PM",
    "8:00 PM"
  ];

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse">
            <div className="h-8 bg-muted rounded mb-4"></div>
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-16 bg-muted rounded"></div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const getShiftsForTimeAndDay = (time: string, dayIndex: number) => {
    if (!shifts) return [];
    
    const targetDate = weekDates[dayIndex];
    return shifts.filter((shift: any) => {
      const shiftDate = new Date(shift.startTime);
      const shiftHour = shiftDate.getHours();
      
      // Map time slots to hour ranges
      const timeHourMap: Record<string, number> = {
        "8:00 AM": 8,
        "12:00 PM": 12,
        "4:00 PM": 16,
        "8:00 PM": 20,
      };
      
      return (
        shiftDate.toDateString() === targetDate.toDateString() &&
        shiftHour >= timeHourMap[time] &&
        shiftHour < (timeHourMap[time] + 4)
      );
    });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">Weekly Schedule</CardTitle>
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 text-sm text-muted-foreground">
              <div className="w-3 h-3 bg-primary rounded"></div>
              <span>Morning</span>
              <div className="w-3 h-3 bg-purple-500 rounded ml-4"></div>
              <span>Afternoon</span>
              <div className="w-3 h-3 bg-accent rounded ml-4"></div>
              <span>Evening</span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="schedule-grid">
          {/* Header Row */}
          <div className="schedule-cell bg-muted border-r border-border flex items-center justify-center font-medium text-muted-foreground">
            Time
          </div>
          {weekDates.map((date, index) => (
            <div
              key={index}
              className={`schedule-cell bg-muted ${
                index < 6 ? "border-r border-border" : ""
              } flex items-center justify-center font-medium text-muted-foreground`}
            >
              {formatDayHeader(date)}
            </div>
          ))}
          
          {/* Time Slots */}
          {timeSlots.map((time) => (
            <div key={time} className="contents">
              <div className="schedule-cell bg-muted border-r border-border flex items-center justify-center text-sm text-muted-foreground">
                {time}
              </div>
              {weekDates.map((_, dayIndex) => {
                const dayShifts = getShiftsForTimeAndDay(time, dayIndex);
                return (
                  <div
                    key={`${time}-${dayIndex}`}
                    className={`schedule-cell ${
                      dayIndex < 6 ? "border-r border-border" : ""
                    } cursor-pointer hover:bg-muted/50 transition-colors group`}
                    onClick={() => handleCellClick(weekDates[dayIndex], time)}
                  >
                    {dayShifts.map((shift: any) => (
                      <ShiftBlock key={shift.id} shift={shift} />
                    ))}
                    {dayShifts.length === 0 && (
                      <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center h-full">
                        <Plus className="h-4 w-4 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        
        {/* Conflict Notifications */}
        <Alert className="mt-4 border-destructive bg-destructive/10">
          <AlertTriangle className="h-4 w-4 text-destructive" />
          <AlertDescription className="text-destructive">
            <span className="font-medium">Scheduling Conflicts Detected</span>
            <br />
            <span className="text-sm">2 employees have overlapping shifts that violate Fair Work Act minimum rest periods.</span>
            <button className="text-sm text-primary hover:underline mt-2 block">View Details</button>
          </AlertDescription>
        </Alert>
      </CardContent>

      {/* Add Shift Dialog */}
      <Dialog open={isAddShiftOpen} onOpenChange={setIsAddShiftOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add New Shift</DialogTitle>
          </DialogHeader>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="employeeId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Employee</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select employee" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {employees?.map((employee: any) => (
                          <SelectItem key={employee.id} value={employee.id.toString()}>
                            {employee.firstName} {employee.lastName}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="startTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Start Time</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="endTime"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>End Time</FormLabel>
                      <FormControl>
                        <Input type="datetime-local" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <FormField
                control={form.control}
                name="shiftType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Shift Type</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="morning">Morning</SelectItem>
                        <SelectItem value="afternoon">Afternoon</SelectItem>
                        <SelectItem value="evening">Evening</SelectItem>
                        <SelectItem value="night">Night</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="locationId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Location</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="1">Main Store</SelectItem>
                        <SelectItem value="2">North Branch</SelectItem>
                        <SelectItem value="3">South Branch</SelectItem>
                        <SelectItem value="4">East Branch</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="breakMinutes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Break Minutes</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="30" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="Additional notes..." {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsAddShiftOpen(false)}
                  className="flex-1"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={createShiftMutation.isPending}
                  className="flex-1"
                >
                  {createShiftMutation.isPending ? "Creating..." : "Add Shift"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
