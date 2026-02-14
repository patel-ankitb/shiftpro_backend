import { useEffect, useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { CalendarIcon, Plus, Clock, DollarSign, Users, Info, ChevronLeft, ChevronRight } from 'lucide-react';
import { format, addDays, addWeeks, addMonths, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from 'date-fns';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import moment from 'moment-timezone';
import { getWorkplaceTimezone } from '@/lib/date-utils';
import { useAuth } from '@/hooks/use-auth';
import { DateRangePicker } from '../ui/date-range-picker';

const periodSchema = z.object({
  periodType: z.string().min(1, "Period type is required"),
  startDate: z.date(),
  endDate: z.date(),
  payDate: z.date(),
  customName: z.string().optional(),
}).refine(data => data.endDate >= data.startDate, {
  message: "End date must be after start date",
  path: ["endDate"]
}).refine(data => data.payDate >= data.endDate, {
  message: "Pay date must be after end date",
  path: ["payDate"]
});

type PeriodFormData = z.infer<typeof periodSchema>;

interface NewPeriodModalProps {
  children?: React.ReactNode;
  onPeriodCreated?: (periodId: number) => void;
}

export function NewPeriodModal({ children, onPeriodCreated }: NewPeriodModalProps) {
  const { user } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [selectedPeriodType, setSelectedPeriodType] = useState<string>('');
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const timeZone = user?.workPlaceTz || "Australia/Melbourne";
  const [dateRange, setDateRange] = useState({
    startDate: moment().tz(timeZone).startOf('week').toDate(),
    endDate: moment().tz(timeZone).endOf('week').toDate(),
  });

  const form = useForm<PeriodFormData>({
    resolver: zodResolver(periodSchema),
    defaultValues: {
      periodType: '',
      startDate: new Date(),
      endDate: addDays(new Date(), 13), // Default 2-week period
      payDate: addDays(new Date(), 16), // 3 days after end date
      customName: ''
    }
  });

  useEffect(() => {
    if (!isOpen) {
      // Get current date/time in that timezone
      const now = moment().tz(timeZone);

      form.reset({
        periodType: "",
        startDate: now.toDate(), // Convert moment to JS Date
        endDate: now.clone().add(13, "days").toDate(), // 2 weeks period
        payDate: now.clone().add(16, "days").toDate(), // 3 days after end date
        customName: "",
      });

      setSelectedPeriodType("");
    }
  }, [isOpen]);

  const periodTypes = [
    {
      value: 'weekly',
      label: 'Weekly',
      description: 'Monday to Sunday',
      duration: 7,
      payOffset: 3
    },
    {
      value: 'monthly',
      label: 'Monthly',
      description: 'First to last day of month',
      duration: 30,
      payOffset: 5
    },
    {
      value: 'semi-monthly',
      label: 'Semi-Monthly',
      description: '1st-15th, 16th-end of month',
      duration: 15,
      payOffset: 3
    },
    {
      value: 'custom',
      label: 'Custom Period',
      description: 'Set your own dates',
      duration: 0,
      payOffset: 3
    }
  ];

  const createPeriodMutation = useMutation({
    mutationFn: async (data: PeriodFormData) => {
      const normalizedStartDate = moment
        .tz(moment(data.startDate).format("YYYY-MM-DD"), timeZone)
        .startOf("day")
        .toDate();
      const normalizedEndDate = moment
        .tz(moment(data.endDate).format("YYYY-MM-DD"), timeZone)
        .endOf("day")
        .toDate();
      const normalizedPayDate = moment
        .tz(moment(data.payDate).format("YYYY-MM-DD"), timeZone)
        .endOf("day")
        .toDate();

      const response = await fetch('/api/payroll/periods', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'user-id': localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')!).id : '1'
        },
        body: JSON.stringify({
          startDate: normalizedStartDate,
          endDate: normalizedEndDate,
          payDate: normalizedPayDate,
          status: 'draft'
        })
      });
      if (!response.ok) throw new Error('Failed to create period');
      return response.json();
    },
    onSuccess: (createdPeriod) => {
      toast({
        title: 'Period Created',
        description: 'New payroll period created successfully',
      });
      queryClient.invalidateQueries({ queryKey: ['/api/payroll/periods'] });
      setIsOpen(false);
      form.reset();
      if (onPeriodCreated) onPeriodCreated(createdPeriod.id);
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.message || 'Failed to create period',
        variant: 'destructive',
      });
    }
  });

  const handlePeriodTypeChange = (value: string) => {
    setSelectedPeriodType(value);

    const today = moment.tz(timeZone);
    const periodType = periodTypes.find((p) => p.value === value);
    if (!periodType) return;

    let startDate: Date;
    let endDate: Date;
    let payDate: Date;

    switch (value) {
      case "weekly":
      case 'custom':
        // Week: Monday → Sunday
        startDate = today.clone().startOf("isoWeek").toDate(); // Monday
        endDate = today.clone().endOf("isoWeek").endOf("day").toDate(); // Sunday 23:59:59.999
        payDate = moment
          .tz(endDate, timeZone)
          .add(periodType.payOffset, "days")
          .toDate();
        break;

      case "bi-weekly":
        // Bi-weekly: 2 consecutive weeks starting Monday
        startDate = today.clone().startOf("isoWeek").toDate(); // Monday
        endDate = endDate = moment.tz(startDate, timeZone).add(13, "days").endOf("day").toDate();
        payDate = moment
          .tz(endDate, timeZone)
          .add(periodType.payOffset, "days")
          .toDate();
        break;

      case "monthly":
        startDate = today.clone().startOf("month").toDate(); // 1st of month
        endDate = today.clone().endOf("month").endOf("day").toDate(); // last day of month
        payDate = moment
          .tz(endDate, timeZone)
          .add(periodType.payOffset, "days")
          .toDate();
        break;

      case "semi-monthly":
        const day = today.date();
        if (day <= 15) {
          startDate = today.clone().startOf("month").toDate(); // 1st
          endDate = today.clone().date(15).endOf("day").toDate(); // 15th
        } else {
          startDate = today.clone().date(16).toDate(); // 16th
          endDate = today.clone().endOf("month").endOf("day").toDate(); // last day
        }
        payDate = moment
          .tz(endDate, timeZone)
          .add(periodType.payOffset, "days")
          .toDate();
        break;

      default:
        // Fallback: 2-week period starting today
        startDate = today.toDate();
        endDate = moment
          .tz(today, timeZone)
          .add(13, "days")
          .endOf("day")
          .toDate();
        payDate = moment.tz(endDate, timeZone).add(3, "days").toDate();
    }

    // Set form values
    form.setValue("periodType", value);
    form.setValue("startDate", startDate);
    form.setValue("endDate", endDate);
    form.setValue("payDate", payDate);

    // Also update dateRange state to keep DateRangePicker in sync
    setDateRange({
      startDate: startDate,
      endDate: endDate
    });

    // Force a re-render to ensure DateRangePicker updates
    setTimeout(() => {
      setDateRange({
        startDate: startDate,
        endDate: endDate
      });
    }, 0);
  };


  const handleCustomDateChange = (field: "startDate" | "endDate" | "payDate", date: Date) => {
    if (!date) return;

    // Convert the picked date to the payroll timezone
    const tzDate =
      field === "endDate" || field === "payDate"
        ? moment.tz(date, timeZone).endOf("day").toDate() // endOf day for end/pay date
        : moment.tz(date, timeZone).startOf("day").toDate(); // startOf day for startDate

    form.setValue(field, tzDate);

    // Update dateRange state if startDate or endDate changed
    if (field === "startDate" || field === "endDate") {
      const currentStart = field === "startDate" ? tzDate : form.getValues("startDate");
      const currentEnd = field === "endDate" ? tzDate : form.getValues("endDate");

      setDateRange({
        startDate: currentStart,
        endDate: currentEnd
      });
    }

    // Optionally adjust dependent dates if needed
    if (field === "startDate") {
      const currentEnd = form.getValues("endDate");
      if (!currentEnd || currentEnd < tzDate) {
        const newEnd = moment.tz(tzDate, timeZone).add(13, "days").endOf("day").toDate();
        form.setValue("endDate", newEnd);

        const newPay = moment.tz(newEnd, timeZone).add(3, "days").endOf("day").toDate();
        form.setValue("payDate", newPay);

        // Update dateRange for the new end date
        setDateRange({
          startDate: tzDate,
          endDate: newEnd
        });
      }
    } else if (field === "endDate") {
      const newPay = moment.tz(tzDate, timeZone).add(3, "days").endOf("day").toDate();
      form.setValue("payDate", newPay);
    }

    setSelectedPeriodType("custom");
  };


  // const handleDateRangeNavigation = (direction: 'previous' | 'next') => {
  //   const currentStart = form.getValues("startDate");
  //   const currentEnd = form.getValues("endDate");
  //   const currentPay = form.getValues("payDate");

  //   if (!currentStart || !currentEnd) return;

  //   let newStart: Date;
  //   let newEnd: Date;
  //   let newPay: Date;

  //   const duration = moment.tz(currentEnd, timeZone).diff(moment.tz(currentStart, timeZone), 'days') + 1;

  //   if (direction === 'previous') {
  //     newStart = moment.tz(currentStart, timeZone).subtract(duration, 'days').startOf('day').toDate();
  //     newEnd = moment.tz(currentEnd, timeZone).subtract(duration, 'days').endOf('day').toDate();
  //     newPay = moment.tz(currentPay, timeZone).subtract(duration, 'days').toDate();
  //   } else {
  //     newStart = moment.tz(currentStart, timeZone).add(duration, 'days').startOf('day').toDate();
  //     newEnd = moment.tz(currentEnd, timeZone).add(duration, 'days').endOf('day').toDate();
  //     newPay = moment.tz(currentPay, timeZone).add(duration, 'days').toDate();
  //   }

  //   form.setValue("startDate", newStart);
  //   form.setValue("endDate", newEnd);
  //   form.setValue("payDate", newPay);

  //   // Update dateRange state to keep DateRangePicker in sync
  //   setDateRange({
  //     startDate: newStart,
  //     endDate: newEnd
  //   });

  //   setSelectedPeriodType("custom");
  // };



  function getDurationInDays(startDate, endDate, tz) {
    const start = moment.tz(startDate, tz).startOf('day'); // normalize to start of day in timezone
    const end = moment.tz(endDate, tz).startOf('day');     // normalize to start of day in timezone
    return end.diff(start, 'days') + 1;                   // +1 for inclusive
  }

  const onSubmit = (data: PeriodFormData) => {
    createPeriodMutation.mutate(data);
  };

  const selectedType = periodTypes.find(p => p.value === selectedPeriodType);
  const watchedDates = form.watch(['startDate', 'endDate', 'payDate']);

  // Debug: Log current values
  console.log('Current state:', {
    selectedPeriodType,
    watchedDates,
    dateRange,
    watchedDatesFormatted: watchedDates.map(d => d ? moment(d).format('YYYY-MM-DD') : 'null')
  });

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            New Period
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5" />
            Create New Payroll Period
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
          {/* Period Type Selection */}
          <div className="space-y-3">
            <Label className="text-base font-semibold">Period Type</Label>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {periodTypes.map((type) => (
                <Card
                  key={type.value}
                  className={`cursor-pointer transition-all ${selectedPeriodType === type.value
                    ? 'ring-2 ring-primary bg-primary/5'
                    : 'hover:bg-muted/50'
                    }`}
                  onClick={() => handlePeriodTypeChange(type.value)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="font-medium">{type.label}</h4>
                        <p className="text-sm text-muted-foreground">{type.description}</p>
                      </div>
                      {selectedPeriodType === type.value && (
                        <Badge>Selected</Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>



          {/* Date Range Picker */}
          {selectedPeriodType && watchedDates[0] && watchedDates[1] && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">

              {/* Date Range Section */}
              <div className="space-y-2">
                <Label className="text-base font-semibold">Date Range</Label>

                <div className="flex items-center space-x-2 px-3 rounded-md border h-10">
                  {/* Date Range Picker */}
                  <DateRangePicker
                    value={dateRange}
                    timeZone={timeZone}
                    onChange={(range) => {
                      if (!range?.startDate || !range?.endDate) return;

                      setDateRange({
                        startDate: range.startDate,
                        endDate: range.endDate,
                      });

                      form.setValue("startDate", range.startDate);
                      form.setValue("endDate", range.endDate);
                      setSelectedPeriodType("custom");
                    }}
                    placeholder="Select date range"
                    className="min-w-48 border-0 bg-transparent p-0 shadow-none text-sm font-medium hover:text-current hover:bg-transparent h-full"
                  />
                </div>
              </div>

              {/* Pay Date Section */}
              <div className="space-y-2">
                <Label>Pay Date</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className="w-full justify-start text-left font-normal"
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {watchedDates[2]
                        ? moment
                          .tz(watchedDates[2], timeZone)
                          .format("MMM DD, YYYY")
                        : "Pick a date"}
                    </Button>
                  </PopoverTrigger>

                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={watchedDates[2]}
                      onSelect={(date) => {
                        if (!date) return;

                        handleCustomDateChange("payDate", date);
                        setSelectedPeriodType("custom");
                      }}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

            </div>
          )}


          {/* Period Summary */}
          {selectedType && watchedDates[0] && watchedDates[1] && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Period Summary</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Duration</p>
                      <p className="text-sm text-muted-foreground">
                        {getDurationInDays(watchedDates[0], watchedDates[1], timeZone)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <CalendarIcon className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Work Days</p>
                      <p className="text-sm text-muted-foreground">
                        {selectedType.value === 'weekly' ? '7 days' :
                          selectedType.value === 'bi-weekly' ? '14 days' :
                            selectedType.value === 'semi-monthly' ? '15 days' :
                              selectedType.value === 'monthly' ? '~30 days' : 'Custom'}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium">Pay Date</p>
                      <p className="text-sm text-muted-foreground">
                        {watchedDates[2] ? format(watchedDates[2], 'MMM dd, yyyy') : 'Not set'}
                      </p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Custom Name (Optional) */}
          {selectedPeriodType === 'custom' && (
            <div className="space-y-2">
              <Label>Custom Period Name (Optional)</Label>
              <Input
                placeholder="e.g., Holiday Period, Special Project"
                {...form.register('customName')}
              />
            </div>
          )}

          {/* Info Alert */}
          <Alert>
            <Info className="h-4 w-4" />
            <AlertDescription>
              The payroll period will be created in draft status. You can calculate payroll once time entries are recorded for this period.
            </AlertDescription>
          </Alert>

          {/* Form Errors */}
          {form.formState.errors && Object.keys(form.formState.errors).length > 0 && (
            <Alert variant="destructive">
              <AlertDescription>
                {Object.values(form.formState.errors).map((error, index) => (
                  <div key={index}>{error.message}</div>
                ))}
              </AlertDescription>
            </Alert>
          )}

          {/* Action Buttons */}
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={createPeriodMutation.isPending || !selectedPeriodType}
            >
              {createPeriodMutation.isPending ? 'Creating...' : 'Create Period'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
