export interface User {
  id: number;
  workplaceId: number;
  email: string;
  firstName: string;
  lastName: string;
  role: 'super_admin' | 'workspace_admin' | 'manager' | 'employee';
  isActive: boolean;
}

export interface Employee {
  id: number;
  workplaceId: number;
  userId?: number;
  firstName: string;
  lastName: string;
  phone?: string;
  position: string;
  department?: string;
  employmentType: string;
  hourlyRate?: string;
  isActive: boolean;
  profilePhoto?: string;
  holidayAllowance?: number;
  sickAllowance?: number;
}

export interface Shift {
  id: number;
  workplaceId: number;
  employeeId: number;
  locationId?: number;
  startTime: string;
  endTime: string;
  breakMinutes: number;
  status: string;
  notes?: string;
  employee?: Employee;
  shiftType?: {
    id: number;
    name: string;
    color: string;
  };
}

export interface TimeEntry {
  id: number;
  workplaceId: number;
  employeeId: number;
  shiftId?: number;
  clockIn: string;
  clockOut?: string;
  breakStart?: string;
  breakEnd?: string;
  breakMinutes: number;
  status: string;
  isApproved: boolean;
  approvedBy?: number;
  approvedAt?: string;
  clockInLatitude?: number;
  clockInLongitude?: number;
  clockOutLatitude?: number;
  clockOutLongitude?: number;
  clockInMethod?: string;
  clockOutMethod?: string;
  employee?: Employee;
}

export interface LeaveRequest {
  id: number;
  workplaceId: number;
  employeeId: number;
  startDate: string;
  endDate: string;
  leaveType: string;
  status: 'pending' | 'approved' | 'rejected';
  reason?: string;
  approvedBy?: number;
  approvedAt?: string;
  createdAt: string;
  employee?: Employee;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}
