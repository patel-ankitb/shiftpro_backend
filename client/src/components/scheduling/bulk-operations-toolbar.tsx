import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Copy, Forward, CalendarIcon, Trash2, Edit, CheckSquare } from "lucide-react";
import { format, startOfWeek, addDays } from "date-fns";
import { cn } from "@/lib/utils";
import { getStartOfWeek } from "@/utils";

interface BulkOperationsToolbarProps {
  currentWeek: Date;
  selectedShifts: number[];
  onSelectionChange: (shiftIds: number[]) => void;
  onOperationComplete: () => void;
  timeZone:string;
  weekStartSetting:string;  
}

export default function BulkOperationsToolbar({
  currentWeek,
  selectedShifts,
  onSelectionChange,
  onOperationComplete,
  timeZone,
  weekStartSetting
}: BulkOperationsToolbarProps) {
  const [isCopyDialogOpen, setIsCopyDialogOpen] = useState(false);
  const [isForwardDialogOpen, setIsForwardDialogOpen] = useState(false);
  const [selectedTargetWeek, setSelectedTargetWeek] = useState<Date>();
  const [forwardWeeks, setForwardWeeks] = useState<string>("1");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const getCurrentWeekStart = () => {
      const weekStart = getStartOfWeek(currentWeek, timeZone,weekStartSetting)
    return weekStart
  };

  const handleCopyPreviousWeek = async () => {
    setIsLoading(true);
    try {
      const currentWeekStart = getCurrentWeekStart();
      const previousWeekStart = addDays(currentWeekStart, -7);
      
      const response = await apiRequest("/api/shifts/copy-week", "POST", {
        sourceWeekStart: previousWeekStart.toISOString(),
        targetWeekStart: currentWeekStart.toISOString(),
      });

      const data = await response.json();
      if (data.success) {
        toast({
          title: "Success",
          description: data.message,
        });
        onOperationComplete();
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to copy previous week",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyToSelectedWeek = async () => {
    if (!selectedTargetWeek) return;
    
    setIsLoading(true);
    try {
      const currentWeekStart = getCurrentWeekStart();
      const targetWeekStart = startOfWeek(selectedTargetWeek, { weekStartsOn: 1 });
      
      const response = await apiRequest("/api/shifts/copy-week", "POST", {
        sourceWeekStart: currentWeekStart.toISOString(),
        targetWeekStart: targetWeekStart.toISOString(),
      });

      const data = await response.json();
      if (data.success) {
        toast({
          title: "Success",
          description: data.message,
        });
        setIsCopyDialogOpen(false);
        onOperationComplete();
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to copy schedule",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleForwardSchedule = async () => {
    const weeks = parseInt(forwardWeeks);
    if (weeks < 1 || weeks > 12) {
      toast({
        title: "Error",
        description: "Please select between 1 and 12 weeks",
        variant: "destructive",
      });
      return;
    }
    
    setIsLoading(true);
    try {
      const currentWeekStart = getCurrentWeekStart();
      const promises = [];
      
      for (let i = 1; i <= weeks; i++) {
        const targetWeekStart = addDays(currentWeekStart, i * 7);
        promises.push(
          apiRequest("/api/shifts/copy-week", "POST", {
            sourceWeekStart: currentWeekStart.toISOString(),
            targetWeekStart: targetWeekStart.toISOString(),
          })
        );
      }
      
      const responses = await Promise.all(promises);
      const results = await Promise.all(responses.map(r => r.json()));
      const totalCopied = results.reduce((sum, result) => sum + (result.copiedCount || 0), 0);
      
      toast({
        title: "Success",
        description: `Forwarded schedule for ${weeks} weeks. ${totalCopied} shifts created.`,
      });
      
      setIsForwardDialogOpen(false);
      onOperationComplete();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to forward Roster",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedShifts.length === 0) {
      toast({
        title: "Error",
        description: "Please select shifts to delete",
        variant: "destructive",
      });
      return;
    }
    
    setIsLoading(true);
    try {
      const response = await apiRequest("/api/shifts/bulk-delete", "DELETE", {
        shiftIds: selectedShifts,
      });

      const data = await response.json();
      if (data.success) {
        toast({
          title: "Success",
          description: data.message,
        });
        onSelectionChange([]);
        onOperationComplete();
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete shifts",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex items-center gap-2 p-4 bg-muted/50 rounded-lg">
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={handleCopyPreviousWeek}
          disabled={isLoading}
        >
          <Copy className="h-4 w-4 mr-2" />
          Copy Previous Week
        </Button>

        <Dialog open={isCopyDialogOpen} onOpenChange={setIsCopyDialogOpen}>
          {/* <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Copy className="h-4 w-4 mr-2" />
              Copy to Week
            </Button>
          </DialogTrigger> */}
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Copy Schedule to Another Week</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Select Target Week:</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      className={cn(
                        "w-full justify-start text-left font-normal",
                        !selectedTargetWeek && "text-muted-foreground"
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {selectedTargetWeek ? format(selectedTargetWeek, "PPP") : "Pick a date"}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={selectedTargetWeek}
                      onSelect={setSelectedTargetWeek}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setIsCopyDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleCopyToSelectedWeek}
                  disabled={!selectedTargetWeek || isLoading}
                >
                  Copy Schedule
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <Dialog open={isForwardDialogOpen} onOpenChange={setIsForwardDialogOpen}>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm">
              <Forward className="h-4 w-4 mr-2" />
              Forward Roster
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Forward Roster</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-2 block">Number of weeks to forward:</label>
                <Select value={forwardWeeks} onValueChange={setForwardWeeks}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Array.from({ length: 12 }, (_, i) => i + 1).map((week) => (
                      <SelectItem key={week} value={week.toString()}>
                        {week} week{week > 1 ? 's' : ''}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() => setIsForwardDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button onClick={handleForwardSchedule} disabled={isLoading}>
                  Forward Roster
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <div className="border-l pl-2 ml-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleBulkDelete}
            disabled={selectedShifts.length === 0 || isLoading}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            {`Delete Selected (${selectedShifts.length})`}
          </Button>
        </div>
      </div>
    </div>
  );
}
