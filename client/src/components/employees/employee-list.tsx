import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MoreVertical, User } from "lucide-react";

export default function EmployeeList() {
  const { data: employees, isLoading } = useQuery({
    queryKey: ["/api/employees"],
  });

  const getStatusColor = (status?: string) => {
    if (!status) return "bg-muted/10 text-muted-foreground border-muted/20";
    
    switch (status.toLowerCase()) {
      case "available":
        return "bg-success/10 text-success border-success/20";
      case "leave request":
        return "bg-warning/10 text-warning border-warning/20";
      case "unavailable":
        return "bg-destructive/10 text-destructive border-destructive/20";
      default:
        return "bg-muted/10 text-muted-foreground border-muted/20";
    }
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName?.charAt(0) || ''}${lastName?.charAt(0) || ''}`.toUpperCase();
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center space-x-4 p-4 border rounded-lg">
                <div className="w-10 h-10 bg-muted rounded-full"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-muted rounded w-1/3"></div>
                  <div className="h-3 bg-muted rounded w-1/2"></div>
                </div>
                <div className="w-16 h-6 bg-muted rounded"></div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  // Mock employee data if API doesn't return any
  const employeeData = employees || [
    {
      id: 1,
      firstName: "Sarah",
      lastName: "Chen",
      position: "Store Manager",
      weeklyHours: 38,
      employmentType: "full-time",
      status: "Available"
    },
    {
      id: 2,
      firstName: "Mike",
      lastName: "Johnson",
      position: "Sales Assistant",
      weeklyHours: 30,
      employmentType: "part-time",
      status: "Leave Request"
    },
    {
      id: 3,
      firstName: "Lisa",
      lastName: "Wong",
      position: "Casual Staff",
      weeklyHours: 20,
      employmentType: "casual",
      status: "Available"
    }
  ];

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg font-semibold">Staff Availability</CardTitle>
          <Button variant="ghost" size="sm" className="text-primary hover:text-primary/80">
            Manage All
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {employeeData.map((employee: any) => (
            <div
              key={employee.id}
              className="flex items-center justify-between p-4 border border-border rounded-lg hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center space-x-4">
                <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                  <span className="font-medium text-primary text-sm">
                    {getInitials(employee.firstName, employee.lastName)}
                  </span>
                </div>
                <div>
                  <p className="font-medium text-foreground">
                    {employee.firstName} {employee.lastName}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {employee.position} • {employee.weeklyHours} hrs/week
                  </p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Badge className={getStatusColor(employee.isActive ? "available" : "unavailable")}>
                  {employee.isActive ? "Available" : "Unavailable"}
                </Badge>
                <Button variant="ghost" size="sm">
                  <MoreVertical className="h-4 w-4 text-muted-foreground" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
