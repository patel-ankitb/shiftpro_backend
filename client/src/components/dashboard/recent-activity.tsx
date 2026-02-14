import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function RecentActivity() {
  const activities = [
    {
      type: "clock-in",
      message: "Mike Johnson clocked in",
      time: "2 minutes ago",
      color: "bg-success",
    },
    {
      type: "leave-request",
      message: "Leave request submitted",
      time: "15 minutes ago",
      color: "bg-warning",
    },
    {
      type: "schedule-update",
      message: "Schedule updated",
      time: "1 hour ago",
      color: "bg-primary",
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Recent Activity</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {activities.map((activity, index) => (
            <div key={index} className="flex items-start space-x-3">
              <div className={`w-2 h-2 ${activity.color} rounded-full mt-2`}></div>
              <div>
                <p className="text-sm text-foreground">{activity.message}</p>
                <p className="text-xs text-muted-foreground">{activity.time}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
