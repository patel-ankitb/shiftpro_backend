import { Calendar, Users, Clock, BarChart, Settings, Home, Plane, DollarSign, Smartphone, CreditCard } from "lucide-react";
import { useLocation, Link } from "wouter";
import { usePermissions } from "@/hooks/use-permissions";

const navItems = [
  { icon: Home, label: "Dashboard", href: "/", key: "dashboard" },
  { icon: Calendar, label: "Schedule", href: "/roster", key: "scheduling" },
  { icon: Users, label: "Staff", href: "/employees", key: "employees" },
  { icon: Clock, label: "Time", href: "/time-tracking", key: "time-tracking" },
  { icon: CreditCard, label: "Billing", href: "/billing", key: "billing" },
  { icon: Smartphone, label: "Kiosk", href: "/mobile-kiosk-demo", key: "mobile-kiosk" },
  { icon: Settings, label: "Settings", href: "/settings", key: "settings" },
];

export function MobileNav() {
  const [location] = useLocation();
  const { canAccessNavItem } = usePermissions();
  
  // Filter navigation items based on user permissions
  const visibleNavItems = navItems.filter(item => canAccessNavItem(item.key));

  return (
    <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border md:hidden z-50">
      <div className="flex items-center justify-around py-2">
        {visibleNavItems.map((item) => {
          const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
          
          return (
            <Link key={item.label} href={item.href}>
              <button
                className={`flex flex-col items-center space-y-1 p-2 ${
                  isActive ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <item.icon className="h-5 w-5" />
                <span className="text-xs">{item.label}</span>
              </button>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export default MobileNav;
