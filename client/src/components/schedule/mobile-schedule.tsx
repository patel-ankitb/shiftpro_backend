import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Plus, Clock } from "lucide-react";
import { getWeekDates, formatMobileDayHeader } from "@/lib/date-utils";

interface MobileScheduleProps {
  currentWeek: Date;
}

export default function MobileSchedule({ currentWeek }: MobileScheduleProps) {
  const weekDates = getWeekDates(currentWeek);
  
  const { data: shifts, isLoading } = useQuery({
    queryKey: ["/api/shifts", currentWeek.toISOString()],
  });

  const getShiftsForDay = (dayIndex: number) => {
    if (!shifts) return [];
    
    const targetDate = weekDates[dayIndex];
    return shifts.filter((shift: any) => {
      const shiftDate = new Date(shift.startTime);
      return shiftDate.toDateString() === targetDate.toDateString();
    });
  };

  const getShiftTypeColor = (type: string) => {
    switch (type) {
      case "morning":
        return "bg-blue-50 border-l-blue-500 text-blue-700";
      case "afternoon":
        return "bg-purple-50 border-l-purple-500 text-purple-700";
      case "evening":
        return "bg-orange-50 border-l-orange-500 text-orange-700";
      case "night":
        return "bg-gray-50 border-l-gray-500 text-gray-700";
      default:
        return "bg-blue-50 border-l-blue-500 text-blue-700";
    }
  };

  const getRoleBadgeColor = (role: string) => {
    switch (role.toLowerCase()) {
      case "manager":
        return "bg-primary text-white";
      case "staff":
        return "bg-purple-500 text-white";
      case "night":
        return "bg-gray-500 text-white";
      default:
        return "bg-secondary text-white";
    }
  };

  const formatTime = (timeString: string) => {
    const date = new Date(timeString);
    return date.toLocaleTimeString("en-AU", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "Australia/Sydney",
    });
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        {[...Array(7)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-4">
              <div className="h-4 bg-muted rounded mb-2"></div>
              <div className="space-y-2">
                <div className="h-12 bg-muted rounded"></div>
                <div className="h-12 bg-muted rounded"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {weekDates.map((date, dayIndex) => {
        const dayShifts = getShiftsForDay(dayIndex);
        
        return (
          <Card key={dayIndex} className="mobile-schedule-card">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="font-semibold text-foreground">
                  {formatMobileDayHeader(date)}
                </h4>
                <p className="text-sm text-muted-foreground">
                  {dayShifts.length} shifts scheduled
                </p>
              </div>
              <Button size="sm" variant="ghost" className="text-primary">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
            
            {dayShifts.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Clock className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p className="text-sm">No shifts scheduled</p>
              </div>
            ) : (
              <div className="space-y-3">
                {dayShifts.map((shift: any) => (
                  <div
                    key={shift.id}
                    className={`flex items-center justify-between p-3 rounded-lg border-l-4 ${getShiftTypeColor(shift.shiftType)}`}
                  >
                    <div>
                      <p className="font-medium">
                        {shift.employee 
                          ? `${shift.employee.firstName} ${shift.employee.lastName}`
                          : `Employee ${shift.employeeId}`
                        }
                      </p>
                      <p className="text-sm opacity-75">
                        {formatTime(shift.startTime)} - {formatTime(shift.endTime)}
                      </p>
                    </div>
                    <Badge 
                      className={`text-xs ${getRoleBadgeColor(shift.shiftType)}`}
                    >
                      {shift.shiftType}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
