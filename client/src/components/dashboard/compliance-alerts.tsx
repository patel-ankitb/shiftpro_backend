import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, Clock, CheckCircle } from "lucide-react";

export default function ComplianceAlerts() {
  const alerts = [
    {
      type: "error",
      title: "Rest Period Violation",
      description: "2 employees affected",
      icon: AlertTriangle,
      bgColor: "bg-destructive/10",
      borderColor: "border-destructive/20",
      textColor: "text-destructive",
    },
    {
      type: "warning",
      title: "Overtime Alert",
      description: "3 staff approaching limits",
      icon: Clock,
      bgColor: "bg-warning/10",
      borderColor: "border-warning/20",
      textColor: "text-warning",
    },
    {
      type: "success",
      title: "Award Rates Compliant",
      description: "All rates up to date",
      icon: CheckCircle,
      bgColor: "bg-success/10",
      borderColor: "border-success/20",
      textColor: "text-success",
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Fair Work Compliance</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {alerts.map((alert, index) => (
            <Alert 
              key={index}
              className={`${alert.bgColor} ${alert.borderColor}`}
            >
              <alert.icon className={`h-4 w-4 ${alert.textColor}`} />
              <AlertDescription>
                <div>
                  <p className={`text-sm font-medium ${alert.textColor}`}>
                    {alert.title}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {alert.description}
                  </p>
                </div>
              </AlertDescription>
            </Alert>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
