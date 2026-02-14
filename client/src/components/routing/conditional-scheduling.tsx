import { useAuth } from "@/hooks/use-auth";
import Scheduling from "@/pages/scheduling";
import EmployeeScheduling from "@/pages/employee-scheduling";

export default function ConditionalScheduling() {
  const { user } = useAuth();
  
  console.log("ConditionalScheduling - User role:", user?.role);
  console.log("ConditionalScheduling - Full user:", user);
  
  // Show employee-specific scheduling for employee users
  if (user?.role === 'employee') {
    console.log("ConditionalScheduling - Rendering EmployeeScheduling");
    return <EmployeeScheduling />;
  }
  
  console.log("ConditionalScheduling - Rendering admin Scheduling");
  // Show full scheduling for managers and admins
  return <Scheduling />;
}