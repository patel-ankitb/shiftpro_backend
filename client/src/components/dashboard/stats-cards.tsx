import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Users, Clock, AlertTriangle, DollarSign } from "lucide-react";

interface StatsCardsProps {
  period?: string;
  location?: string;
}

export default function StatsCards({ period = 'week', location = 'all' }: StatsCardsProps) {
  const { data: stats, isLoading } = useQuery({
    queryKey: ["/api/dashboard/stats", period, location],
  });

  const statsData = stats || {
    totalStaff: 24,
    scheduledHours: 186,
    openShifts: 7,
    labourCost: 4750
  };

  const cards = [
    {
      title: "Total Staff",
      value: statsData.totalStaff.toString(),
      icon: Users,
      bgColor: "bg-primary/10",
      iconColor: "text-primary",
    },
    {
      title: "Scheduled Hours",
      value: statsData.scheduledHours.toString(),
      icon: Clock,
      bgColor: "bg-secondary/10",
      iconColor: "text-secondary",
    },
    {
      title: "Open Shifts",
      value: statsData.openShifts.toString(),
      icon: AlertTriangle,
      bgColor: "bg-warning/10",
      iconColor: "text-warning",
    },
    {
      title: "Labour Cost",
      value: `$${statsData.labourCost.toLocaleString()}`,
      icon: DollarSign,
      bgColor: "bg-info/10",
      iconColor: "text-info",
    },
  ];

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        {[...Array(4)].map((_, i) => (
          <Card key={i}>
            <CardContent className="p-6 animate-pulse">
              <div className="flex items-center justify-between">
                <div className="space-y-2">
                  <div className="h-4 bg-muted rounded w-20"></div>
                  <div className="h-8 bg-muted rounded w-16"></div>
                </div>
                <div className="w-12 h-12 bg-muted rounded-lg"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
      {cards.map((card) => (
        <Card key={card.title}>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-muted-foreground text-sm">{card.title}</p>
                <p className="text-2xl font-bold text-foreground">{card.value}</p>
              </div>
              <div className={`w-12 h-12 ${card.bgColor} rounded-lg flex items-center justify-center`}>
                <card.icon className={`h-6 w-6 ${card.iconColor}`} />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
