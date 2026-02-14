import { useEffect, useState } from "react";
import Sidebar from "@/components/layout/sidebar";
import Header from "@/components/layout/header";
import MobileNav from "@/components/layout/mobile-nav";
import StatsCards from "@/components/dashboard/stats-cards";
import ScheduleGrid from "@/components/schedule/schedule-grid";
import MobileSchedule from "@/components/schedule/mobile-schedule";
import EmployeeList from "@/components/employees/employee-list";
import TimeClock from "@/components/dashboard/time-clock";
import ComplianceAlerts from "@/components/dashboard/compliance-alerts";
import RecentActivity from "@/components/dashboard/recent-activity";
import { Button } from "@/components/ui/button";
import { Plus, Download } from "lucide-react";
import { usePlan } from "@/contexts/plan-context";

export default function Dashboard() {
   const {refetchPlan } = usePlan();
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [selectedView, setSelectedView] = useState<"week" | "day" | "month">("week");

  const handlePreviousWeek = () => {
    const newDate = new Date(currentWeek);
    newDate.setDate(newDate.getDate() - 7);
    setCurrentWeek(newDate);
  };

  const handleNextWeek = () => {
    const newDate = new Date(currentWeek);
    newDate.setDate(newDate.getDate() + 7);
    setCurrentWeek(newDate);
  };

  const handleToday = () => {
    setCurrentWeek(new Date());
  }; 

    useEffect(() => {
      refetchPlan();
    }, []);

  return (
    <div className="min-h-screen flex bg-background">
      {/* Desktop Sidebar */}
      {/* <Sidebar /> */}
      
      {/* Main Content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <Header 
          currentWeek={currentWeek}
          selectedView={selectedView}
          onSelectedViewChange={setSelectedView}
          onPreviousWeek={handlePreviousWeek}
          onNextWeek={handleNextWeek}
          onToday={handleToday}
        />
        
        {/* Main Dashboard Content */}
        <main className="flex-1 overflow-auto p-6">
          {/* Quick Stats */}
          <StatsCards />
          
          {/* Desktop Schedule Grid */}
          <div className="hidden md:block mb-6">
            <ScheduleGrid currentWeek={currentWeek} />
          </div>
          
          {/* Mobile Schedule View */}
          <div className="md:hidden mb-6">
            <MobileSchedule currentWeek={currentWeek} />
          </div>
          
          {/* Side Panel with Employee Info and Quick Actions */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Employee List */}
            <div className="lg:col-span-2">
              <EmployeeList />
            </div>
            
            {/* Quick Actions */}
            <div className="space-y-6">
              <TimeClock />
              <RecentActivity />
              <ComplianceAlerts />
            </div>
          </div>
        </main>
      </div>
      
      {/* Mobile Bottom Navigation */}
      <MobileNav />
    </div>
  );
}
