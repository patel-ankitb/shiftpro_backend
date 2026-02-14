import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { LogIn, LogOut } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function TimeClock() {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [todayHours, setTodayHours] = useState({ hours: 5, minutes: 23 });
  const { user } = useAuth();
  const { toast } = useToast();

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 60000); // Update every minute

    return () => clearInterval(timer);
  }, []);

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString("en-AU", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "Australia/Sydney",
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString("en-AU", {
      weekday: "long",
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "Australia/Sydney",
    });
  };

  const handleClockIn = async () => {
    try {
      await apiRequest("/api/time-entries/clock-in", "POST", {
        employeeId: user?.id,
        location: "Main Location",
      });
      
      setIsClockedIn(true);
      toast({
        title: "Clocked In",
        description: `Successfully clocked in at ${formatTime(new Date())}`,
      });
    } catch (error) {
      toast({
        title: "Clock In Failed",
        description: error.message || "Failed to clock in",
        variant: "destructive",
      });
    }
  };

  const handleClockOut = async () => {
    try {
      // In a real app, you'd track the active time entry ID
      // For now, we'll just simulate the clock out
      setIsClockedIn(false);
      toast({
        title: "Clocked Out",
        description: `Successfully clocked out at ${formatTime(new Date())}`,
      });
    } catch (error) {
      toast({
        title: "Clock Out Failed",
        description: error.message || "Failed to clock out",
        variant: "destructive",
      });
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Time Clock</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-center mb-6">
          <div className="text-3xl font-bold text-foreground mb-2">
            {formatTime(currentTime)}
          </div>
          <div className="text-sm text-muted-foreground">
            AEDT • {formatDate(currentTime)}
          </div>
        </div>
        
        <div className="space-y-3">
          {!isClockedIn ? (
            <Button 
              onClick={handleClockIn}
              className="w-full py-3 bg-success hover:bg-success/90 text-white font-medium"
            >
              <LogIn className="h-4 w-4 mr-2" />
              Clock In
            </Button>
          ) : (
            <Button 
              onClick={handleClockOut}
              variant="outline"
              className="w-full py-3 font-medium"
            >
              <LogOut className="h-4 w-4 mr-2" />
              Clock Out
            </Button>
          )}
        </div>
        
        <div className="mt-4 p-3 bg-muted rounded-lg">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">Today's Hours:</span>
            <span className="font-medium">
              {todayHours.hours}h {todayHours.minutes}m
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
