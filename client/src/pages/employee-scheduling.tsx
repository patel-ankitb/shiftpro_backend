import Sidebar from "@/components/layout/sidebar";
import MobileNav from "@/components/layout/mobile-nav";
import EmployeeScheduleView from "@/components/scheduling/employee-schedule-view";

export default function EmployeeScheduling() {
  return (
    <div className="flex h-screen bg-background">
      {/* <Sidebar /> */}
      <MobileNav />
      <div className="flex-1 flex flex-col overflow-hidden">
      
          <EmployeeScheduleView />
 
      </div>
    </div>
  );
}
