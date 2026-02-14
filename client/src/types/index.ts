export interface User {
  id: number;
  username: string;
  email: string;
  role: "admin" | "manager" | "employee";
  createdAt: string;
  updatedAt: string;
}

export interface Employee {
  id: number;
  userId?: number;
  firstName: string;
  lastName: string;
  phone?: string;
  address?: string;
  emergencyContact?: string;
  employmentType: "full-time" | "part-time" | "casual" | "contract";
  hourlyRate?: number;
  weeklyHours?: number;
  position: string;
  department?: string;
  startDate: string;
  isActive: boolean;
  availabilityData?: any;
  locationId?: number;
  user?: User;
}

export interface Location {
  id: number;
  name: string;
  address: string;
  phone?: string;
  managerIds?: string[];
  isActive: boolean;
}

export interface Department {
  id: number;
  workplaceId: number;
  name: string;
  description?: string;
  isActive: boolean;
}

export interface Shift {
  id: number;
  employeeId: number;
  locationId?: number;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  shiftType: "morning" | "afternoon" | "evening" | "night";
  status: "scheduled" | "published" | "completed" | "cancelled";
  notes?: string;
  hourlyRate?: number;
  createdAt: string;
  updatedAt: string;
  employee?: Employee;
  location?: Location;
}

export interface TimeEntry {
  id: number;
  employeeId: number;
  shiftId?: number;
  clockIn?: string;
  clockOut?: string;
  breakStart?: string;
  breakEnd?: string;
  location?: string;
  totalHours?: number;
  overtimeHours?: number;
  status: "active" | "completed" | "pending_approval";
  createdAt: string;
  employee?: Employee;
  shift?: Shift;
}

export interface LeaveRequest {
  id: number;
  employeeId: number;
  startDate: string;
  endDate: string;
  leaveType: "annual" | "sick" | "personal" | "unpaid";
  reason?: string;
  status: "pending" | "approved" | "rejected";
  approvedBy?: number;
  requestedAt: string;
  respondedAt?: string;
  employee?: Employee;
  approver?: User;
}

export interface DashboardStats {
  totalStaff: number;
  scheduledHours: number;
  openShifts: number;
  labourCost: number;
}
