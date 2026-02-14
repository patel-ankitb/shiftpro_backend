// ExceptionFormDialog.tsx
import * as React from "react";
import { useForm } from "react-hook-form";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Switch } from "../ui/switch";
import { Plus } from "lucide-react";

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "../ui/form";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

type Employee = {
  id: number | string;
  firstName: string;
  lastName: string;
};

export type ExceptionFormValues = {
  employeeId: string;
  description: string;
  code?: string | null;
  rate: number | string;
  rateType: "hourly" | "daily" | "fixed";
  startDate?: string | null;
  endDate?: string | null;
  dayOfWeek?: string | null;
  timeStart?: string | null;
  timeEnd?: string | null;
  splitShifts: boolean;
  priority?: number | string;
  isActive: boolean;
};

type ExceptionFormDialogProps = {
  /** Controls dialog visibility */
  open: boolean;
  onOpenChange: (open: boolean) => void;

  /** For create vs edit text + behavior */
  mode?: "create" | "edit";

  /** Pre-fill values when editing */
  initialValues?: Partial<ExceptionFormValues>;

  /** Employee list */
  employees: Employee[];

  /** Called when form is submitted */
  onSubmit: (
    values: ExceptionFormValues,
    mode: "create" | "edit"
  ) => Promise<void> | void;

  /** Disable submit while saving */
  isSubmitting?: boolean;

  /** Optional: show a trigger button inside the component */
  showTriggerButton?: boolean;
};

const defaultValues: ExceptionFormValues = {
  employeeId: "",
  description: "",
  code: "",
  rate: "",
  rateType: "hourly",
  startDate: "",
  endDate: "",
  dayOfWeek: undefined,
  timeStart: "",
  timeEnd: "",
  splitShifts: false,
  priority: "",
  isActive: true,
};
const payRateExceptionSchema = z.object({
  employeeId: z
    .string()
    .min(1, "Employee is required")
    .transform((val) => parseInt(val)),
  description: z.string().min(1, "Description is required"),
  code: z.string().optional(),
  rate: z.string().min(1, "Rate is required"),
  rateType: z.enum(["hourly", "daily", "fixed"]),
  dayOfWeek: z.string().optional(),
  timeStart: z.string().optional(),
  timeEnd: z.string().optional(),
  locationId: z
    .string()
    .optional()
    .transform((val) => (val && val !== "any" ? parseInt(val) : undefined)),
  departmentId: z
    .string()
    .optional()
    .transform((val) => (val && val !== "any" ? parseInt(val) : undefined)),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  minAge: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val) : undefined)),
  maxAge: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val) : undefined)),
  splitShifts: z.boolean().default(false),
  priority: z
    .string()
    .optional()
    .transform((val) => (val ? parseInt(val) : 100)),
  isActive: z.boolean().default(true),
});
export function ExceptionFormDialog({
  open,
  onOpenChange,
  mode = "create",
  initialValues,
  employees,
  onSubmit,
  isSubmitting = false,
  showTriggerButton = false,
}: ExceptionFormDialogProps) {
  const form = useForm<ExceptionFormValues>({
    resolver: zodResolver(payRateExceptionSchema),
    defaultValues: {
      ...defaultValues,
      ...initialValues,
    },
  });

  // Reset form when dialog opens or initialValues change (e.g. switching between edit/create)
  React.useEffect(() => {
    if (open) {
      form.reset({
        ...defaultValues,
        ...initialValues,
      });
    }
  }, [open, initialValues, form]);

  const handleSubmit = form.handleSubmit(async (values) => {
    await onSubmit(values, mode);
    // Parent can decide to keep it open or not, but this is usually desired:
    onOpenChange(false);
  });

  const title =
    mode === "edit" ? "Edit Pay Rate Exception" : "Create Pay Rate Exception";

  const description =
    "Set special pay rates for specific employees based on conditions like time, location, or day of week.";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {showTriggerButton && (
        <div className="mb-4">
          <Button
            type="button"
            onClick={() => {
              onOpenChange(true);
            }}
          >
            <Plus className="w-4 h-4 mr-2" />
            Create Exception
          </Button>
        </div>
      )}

      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Employee Selection */}
            <FormField
              control={form.control}
              name="employeeId"
              render={({ field }) => {
                console.log("🚀 ~ ExceptionFormDialog ~ field:", field.value)
                return <FormItem>
                  <FormLabel>Employee *</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select employee" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {employees.map((employee) => (
                        <SelectItem
                          key={employee.id}
                          value={employee.id.toString()}
                        >
                          {employee.firstName} {employee.lastName} (
                          {employee.id})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>;
              }}
            />

            {/* Basic Fields */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description *</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="e.g., Weekend Premium"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="code"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Code (Optional)</FormLabel>
                    <FormControl>
                      <Input placeholder="WKD_PREM" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Rate Information */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="rate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rate Amount *</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        step="0.01"
                        placeholder="35.00"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="rateType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Rate Type *</FormLabel>
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select rate type" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="hourly">Hourly</SelectItem>
                        <SelectItem value="daily">Daily</SelectItem>
                        <SelectItem value="fixed">Fixed Amount</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Date Range */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => {
                  console.log("🚀 ~ ExceptionFormDialog ~ field:", field.value)
                  return <FormItem>
                    <FormLabel>Start Date (Optional)</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>;
                }}
              />
              <FormField
                control={form.control}
                name="endDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>End Date (Optional)</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Day of Week */}
            <FormField
              control={form.control}
              name="dayOfWeek"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Day of Week (Optional)</FormLabel>
                  <Select
                    onValueChange={field.onChange}
                    value={field.value || ""}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Any day" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="monday">Monday</SelectItem>
                      <SelectItem value="tuesday">Tuesday</SelectItem>
                      <SelectItem value="wednesday">Wednesday</SelectItem>
                      <SelectItem value="thursday">Thursday</SelectItem>
                      <SelectItem value="friday">Friday</SelectItem>
                      <SelectItem value="saturday">Saturday</SelectItem>
                      <SelectItem value="sunday">Sunday</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Time Range */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="timeStart"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Start Time (Optional)</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="timeEnd"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>End Time (Optional)</FormLabel>
                    <FormControl>
                      <Input type="time" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Additional Settings */}
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="splitShifts"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                    <div className="space-y-0.5">
                      <FormLabel className="text-base">
                        Split Shifts
                      </FormLabel>
                      <div className="text-sm text-muted-foreground">
                        Apply to split shifts only
                      </div>
                    </div>
                    <FormControl>
                      <Switch
                        checked={field.value}
                        onCheckedChange={field.onChange}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="priority"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Priority</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="100"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Status */}
            <FormField
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                  <div className="space-y-0.5">
                    <FormLabel className="text-base">Active</FormLabel>
                    <div className="text-sm text-muted-foreground">
                      Exception is currently active
                    </div>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Actions */}
            <div className="flex justify-end space-x-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  form.reset({
                    ...defaultValues,
                    ...initialValues,
                  });
                  onOpenChange(false);
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {mode === "edit" ? "Update" : "Create"} Exception
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export default ExceptionFormDialog;
