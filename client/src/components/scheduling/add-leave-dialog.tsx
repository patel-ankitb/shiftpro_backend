import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { insertLeaveRequestSchema } from "@shared/schema";
import { format } from "date-fns";
import moment from "moment-timezone";

// Extend schema for form usage if needed, or use as is.
// We need to handle date strings/objects properly
const formSchema = insertLeaveRequestSchema.extend({
  // Override to handle both string and date in form
  startDate: z.union([z.string(), z.date()]),
  endDate: z.union([z.string(), z.date()]),
});

interface AddLeaveDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  employeeId: number | null;
  employeeName: string;
  date: Date | null;
  timeZone?: string;
}

export function AddLeaveDialog({
  isOpen,
  onOpenChange,
  employeeId,
  employeeName,
  date,
  timeZone = "Australia/Melbourne"
}: AddLeaveDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      employeeId: employeeId || 0,
      startDate: new Date(),
      endDate: new Date(),
      leaveType: "annual",
      reason: "",
      status: "approved", // Admin added leave is approved by default
    },
  });

  // Reset form when dialog opens with new data
  useEffect(() => {
    if (isOpen && employeeId && date) {
      // Use the passed timeZone to format the date string correctly
      const dateStr = moment(date).tz(timeZone).format("YYYY-MM-DD");
      form.reset({
        employeeId: employeeId,
        startDate: dateStr,
        endDate: dateStr,
        leaveType: "annual",
        reason: "",
        status: "approved",
      });
    }
  }, [isOpen, employeeId, date, form, timeZone]);

  const createLeaveMutation = useMutation({
    mutationFn: async (values: z.infer<typeof formSchema>) => {
      // Create dates in the specific timezone
      const payload = {
        ...values,
        // We take the YYYY-MM-DD string and treat it as the day in the target timezone
        startDate: moment.tz(values.startDate, timeZone).startOf('day').toISOString(),
        endDate: moment.tz(values.endDate, timeZone).endOf('day').toISOString(),
      };
      return await apiRequest("/api/leave-requests", "POST", payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/leave-requests"] });
      queryClient.invalidateQueries({ queryKey: ["/api/shifts"] }); // Shifts might need refresh if leave blocks them
      toast({
        title: "Success",
        description: "Leave request added successfully",
      });
      onOpenChange(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    createLeaveMutation.mutate(values);
  }

  if (!employeeId || !date) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add Leave</DialogTitle>
          <DialogDescription>
            Add approved leave for {employeeName}.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} value={field.value ? format(new Date(field.value), "yyyy-MM-dd") : ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="endDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>End Date</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} value={field.value ? format(new Date(field.value), "yyyy-MM-dd") : ""} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="leaveType"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Leave Type</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select leave type" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="annual">Annual Leave</SelectItem>
                      <SelectItem value="sick">Sick Leave</SelectItem>
                      <SelectItem value="personal">Personal Leave</SelectItem>
                      <SelectItem value="unpaid">Unpaid Leave</SelectItem>
                      <SelectItem value="long_service">Long Service Leave</SelectItem>
                      <SelectItem value="bereavement">Bereavement Leave</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Reason</FormLabel>
                  <FormControl>
                    <Textarea placeholder="Optional reason..." {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createLeaveMutation.isPending}>
                {createLeaveMutation.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Save Leave
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
