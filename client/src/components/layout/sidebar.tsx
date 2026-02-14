import { Calendar, Users, Clock, FileText, BarChart, Settings, HelpCircle, LogOut, User, Home, Layout, ChevronDown, ChevronRight, MapPin, Building2, Plane, DollarSign, Shield, FileSpreadsheet, CalendarDays, Calculator, CreditCard, TrendingUp, Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { usePermissions } from "@/hooks/use-permissions";
import { Link, useLocation } from "wouter";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { UserAvatar } from "@/components/ui/user-avatar";
import { useQuery } from "@tanstack/react-query";
import { Logo } from "@/components/ui/logo";
import { Tabs, TabsList, TabsTrigger } from "../ui/tabs";

const navigationItems = [
  { icon: Home, label: "Dashboard", href: "/", key: "dashboard" },
  { icon: Calendar, label: "Roster", href: "/roster", key: "roster" },
  { icon: Users, label: "Employees", href: "/employees", key: "employees" },
  { icon: Clock, label: "Time Tracking", href: "/time-tracking", key: "time-tracking" },
  { icon: FileSpreadsheet, label: "Timesheets", href: "/timesheets", key: "timesheets" },
  { icon: Plane, label: "Leave Management", href: "/leave-management", key: "leave-management" },
  { icon: DollarSign, label: "Payroll", href: "/payroll", key: "payroll" },
  { icon: Calculator, label: "Pay Rate Exceptions", href: "/pay-rate-exceptions", key: "pay-rate-exceptions" },
  { icon: TrendingUp, label: "Reports", href: "/reports", key: "reports" },
  { icon: CreditCard, label: "Billing", href: "/billing", key: "billing" },
  { icon: Layout, label: "Templates", href: "/templates", key: "templates" },
  { icon: CalendarDays, label: "Public Holidays", href: "/public-holidays", key: "public-holidays" },
  { icon: Settings, label: "Settings", href: "/settings", key: "settings" },
  { icon: MapPin, label: "Locations", href: "/locations", key: "locations" },
  { icon: Building2, label: "Departments", href: "/departments", key: "departments" },
  { icon: Clock, label: "Shift Type", href: "/shift-type", key: "shift-type" },
];
// Special navigation items that should be rendered separately below
const specialNavKeys = ['role-management', 'super-admin'];

export function Sidebar({isLoading}:any) {
  const { user, logout } = useAuth();
  const { canAccessNavItem } = usePermissions();
  const [location, navigate] = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
 const [isDesktopExpanded, setIsDesktopExpanded] = useState(() => {
  const saved = localStorage.getItem("isSidebarExpanded");
  return saved ? JSON.parse(saved) : true;
});

  // Fetch user's full profile data including profile picture
  const { data: userProfile } = useQuery({
    queryKey: [`/api/users/${user?.id}`],
    enabled: !!user?.id,
  });

  // Fetch employee details to get employee profile photo
  const { data: employeeDetails } = useQuery({
    queryKey: [`/api/employees`],
    select: (data: any[]) => data.find((emp: any) => emp.userId === user?.id),
    enabled: !!user?.id,
  });

  const visibleNavItems = navigationItems.filter(
    (item) => canAccessNavItem(item.key) && !specialNavKeys.includes(item.key)
  );

  useEffect(() => setIsMobileMenuOpen(false), [location]);
  useEffect(() => localStorage.setItem("isSidebarExpanded", JSON.stringify(isDesktopExpanded)), [isDesktopExpanded]);
  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? "hidden" : "unset";
    return () => (document.body.style.overflow = "unset");
  }, [isMobileMenuOpen]);

  return (
    <>
      {/* Mobile menu toggle */}
      <Button
        variant="ghost"
        size="sm"
        className="md:hidden fixed top-4 left-4 z-50"
        onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
      >
        {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
      </Button>

      {/* Desktop Sidebar */}
      <div
        className={cn(
          "hidden md:flex bg-card shadow-sm border-r border-border flex-col transition-all duration-300",
          isDesktopExpanded ? "w-64" : "w-20"
        )}
      >
        <SidebarContent
          isExpanded={isDesktopExpanded}
          visibleNavItems={visibleNavItems}
          location={location}
          navigate={navigate}
          canAccessNavItem={canAccessNavItem}
          isDesktopExpanded={isDesktopExpanded}
          setIsDesktopExpanded={setIsDesktopExpanded}
          user={user}
          userProfile={userProfile}
          employeeDetails={employeeDetails}
          logout={logout}
          isLoading={isLoading}
        />
      </div>

      {/* Mobile Drawer */}
      {isMobileMenuOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/50 z-40 transition-opacity"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
      <div
        className={cn(
          "md:hidden fixed top-0 left-0 h-full w-64 bg-card shadow-xl border-r border-border flex flex-col z-50 transition-transform duration-300 ease-in-out",
          isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <SidebarContent
          isExpanded={true}
          visibleNavItems={visibleNavItems}
          location={location}
          navigate={navigate}
          canAccessNavItem={canAccessNavItem}
          isDesktopExpanded={isDesktopExpanded}
          setIsDesktopExpanded={setIsDesktopExpanded}
          user={user}
          userProfile={userProfile}
          employeeDetails={employeeDetails}
          logout={logout}
          isLoading={isLoading}
        />
      </div>
    </>
  );
}


export default Sidebar;





// ✅ 1️⃣ Move this outside of Sidebar
function SidebarContent({
  isExpanded,
  visibleNavItems,
  location,
  navigate,
  canAccessNavItem,
  isDesktopExpanded,
  setIsDesktopExpanded,
  user,
  userProfile,
  employeeDetails,
  logout,
  isLoading = false
}: any) {
  return (
    <>
      {/* Logo Section */}
      <div className={cn("pt-3 pb-2 border-b border-border flex items-center justify-center flex-shrink-0", !isExpanded && "px-6 py-6")}>
        {isExpanded ? (
          <Logo showTagline={true} size="md" />
        ) : (
          <Logo showTagline={false} size="sm" />
        )}
      </div>
      
      {/* Navigation */}
 <div className="flex-1 overflow-y-auto min-h-0">
  {isLoading ? (
    // Loading state
    <div className="p-4 space-y-2">
      {[...Array(9)].map((_, i) => (
        <div
          key={i}
          className={cn(
            "w-full h-10 rounded-md animate-pulse bg-muted",
            isExpanded ? "px-4" : "px-2 "
          )}
        />
      ))}
    </div>
  ) : (
    <>
        <Tabs value={location} >
          <TabsList className="flex flex-col w-full space-y-2 bg-transparent p-4 h-auto" >
            {visibleNavItems.map((item) => (
              <TabsTrigger
                key={item.label}
                value={item.href}
                onClick={() => navigate(item.href)}
                className={cn(
                  "w-full transition-all flex items-center data-[state=active]:bg-primary data-[state=active]:text-white data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:bg-muted",
                  isExpanded ? "justify-start space-x-3 px-4" : "justify-center px-2"
                )}
                title={!isExpanded ? item.label : undefined}
              >
                <item.icon className="h-5 w-5 flex-shrink-0" />
                {isExpanded && <span className="font-medium">{item.label}</span>}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>

{/* Role Management, Super Admin & Help Section */}
<Tabs value={location}>
  <TabsList className="flex flex-col w-full space-y-2 bg-transparent p-4 h-auto border-t border-border mt-1 pt-4">
    {canAccessNavItem("role-management") && (
      <TabsTrigger
        value="/role-management"
        onClick={() => navigate("/role-management")}
        className={cn(
          "w-full transition-all flex items-center data-[state=active]:bg-primary data-[state=active]:text-white data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:bg-muted",
          isExpanded ? "justify-start space-x-3 px-4" : "justify-center px-2"
        )}
        title={!isExpanded ? "Role Management" : undefined}
      >
        <Shield className="h-5 w-5 flex-shrink-0" />
        {isExpanded && <span className="font-medium">Role Management</span>}
      </TabsTrigger>
    )}

    {canAccessNavItem("super-admin") && (
      <TabsTrigger
        value="/super-admin"
        onClick={() => navigate("/super-admin")}
        className={cn(
          "w-full transition-all flex items-center data-[state=active]:bg-primary data-[state=active]:text-white data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:bg-muted",
          isExpanded ? "justify-start space-x-3 px-4" : "justify-center px-2"
        )}
        title={!isExpanded ? "Super Admin" : undefined}
      >
        <Shield className="h-5 w-5 flex-shrink-0" />
        {isExpanded && <span className="font-medium">Super Admin</span>}
      </TabsTrigger>
    )}

    {
      canAccessNavItem("user-management") && ( 
    <TabsTrigger
        
      value="/user-management"
      onClick={() => navigate("/user-management")}
      className={cn(
        "w-full transition-all flex items-center data-[state=active]:bg-primary data-[state=active]:text-white data-[state=inactive]:text-muted-foreground data-[state=inactive]:hover:bg-muted",
        isExpanded ? "justify-start space-x-3 px-4" : "justify-center px-2"
      )}
      title={!isExpanded ? "User Management" : undefined}
    >
      <User className="h-5 w-5 flex-shrink-0" />
      {isExpanded && <span className="font-medium">User Management</span>}
    </TabsTrigger>
      )
    }

    <TabsTrigger
      value="help"
      onClick={() => console.log("Help clicked")}
      className={cn(
        "w-full transition-all flex items-center text-muted-foreground hover:bg-muted data-[state=active]:bg-primary data-[state=active]:text-white",
        isExpanded ? "justify-start space-x-3 px-4" : "justify-center px-2"
      )}
      title={!isExpanded ? "Help & Support" : undefined}
    >
      <HelpCircle className="h-5 w-5 flex-shrink-0" />
      {isExpanded && <span className="font-medium">Help & Support</span>}
    </TabsTrigger>
  </TabsList>
</Tabs>
  </>
  )}
      </div>

      {/* Toggle Button at Bottom */}
      <div className="px-4 py-2 border-t border-border flex-shrink-0">
        <Button
          variant="ghost"
          size="sm"
          className={cn(
            "w-full transition-all flex items-center",
            isExpanded ? "justify-start space-x-3" : "justify-center px-2"
          )}
          onClick={() => setIsDesktopExpanded(!isDesktopExpanded)}
          title={isExpanded ? "Collapse sidebar" : "Expand sidebar"}
        >
          {isExpanded ? (
            <>
              <ChevronRight className="h-4 w-4 rotate-180 flex-shrink-0" />
              <span className="text-sm">Collapse</span>
            </>
          ) : (
            <ChevronRight className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* User Profile */}
      <div className="p-4 border-t border-border flex-shrink-0">
        {isExpanded ? (
          <div className="flex items-center space-x-3">
            <Link href="/profile" className="flex items-center space-x-3 flex-1 rounded-lg p-2 hover:bg-muted transition-colors overflow-hidden">
              <UserAvatar 
                user={{
                  firstName: userProfile?.firstName || employeeDetails?.firstName,
                  lastName: userProfile?.lastName || employeeDetails?.lastName,
                  username: user?.username,
                  profilePicture: employeeDetails?.profilePhoto || userProfile?.profilePicture
                }}
                size="lg"
              />
              <div className="flex-1 overflow-hidden">
                <p className="font-medium text-foreground truncate">
                  {(userProfile?.firstName || employeeDetails?.firstName) && (userProfile?.lastName || employeeDetails?.lastName)
                    ? `${userProfile?.firstName || employeeDetails?.firstName} ${userProfile?.lastName || employeeDetails?.lastName}`
                    : user?.username || "User"}
                </p>
                <p className="text-sm text-muted-foreground truncate">
                  {user?.role === "super_admin" ? "Super Admin" : 
                   user?.role === "workspace_admin" ? "Workspace Admin" :
                   user?.role === "manager" ? "Manager" : "Employee"}
                </p>
              </div>
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={logout}
              className="text-muted-foreground hover:text-error flex-shrink-0"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        ) : (
          <div className="flex flex-col items-center space-y-2">
            <Link href="/profile">
              <UserAvatar 
                user={{
                  firstName: userProfile?.firstName || employeeDetails?.firstName,
                  lastName: userProfile?.lastName || employeeDetails?.lastName,
                  username: user?.username,
                  profilePicture: employeeDetails?.profilePhoto || userProfile?.profilePicture
                }}
                size="lg"
              />
            </Link>
            <Button
              variant="ghost"
              size="sm"
              onClick={logout}
              className="text-muted-foreground hover:text-error"
              title="Logout"
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        )}
      </div>
    </>
  );

  
}


