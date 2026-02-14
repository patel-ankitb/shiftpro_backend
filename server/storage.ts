import {
  workplaces,
  users,
  employees,
  shifts,
  timeEntries,
  leaveRequests,
  locations,
  departments,
  shiftTemplates,
  payrollPeriods,
  payrollRecords,
  settings,
  rolePermissions,
  notifications,
  shiftTypes,
  publicHolidays,
  payRateExceptions,
  subscriptions,
  invoices,
  billingPlans,
  passwordResetTokens,
  type Workplace,
  type InsertWorkplace,
  type User,
  type InsertUser,
  type Employee,
  type InsertEmployee,
  type Shift,
  type InsertShift,
  type TimeEntry,
  type InsertTimeEntry,
  type LeaveRequest,
  type InsertLeaveRequest,
  type Location,
  type InsertLocation,
  type Department,
  type InsertDepartment,
  type ShiftTemplate,
  type InsertShiftTemplate,
  type PayrollPeriod,
  type InsertPayrollPeriod,
  type PayrollRecord,
  type InsertPayrollRecord,
  type Setting,
  type InsertSetting,
  type RolePermission,
  type InsertRolePermission,
  type ShiftType,
  type InsertShiftType,
  type PublicHoliday,
  type InsertPublicHoliday,
  type PayRateException,
  type InsertPayRateException,
  type Subscription,
  type InsertSubscription,
  type Invoice,
  type InsertInvoice,
  type BillingPlan,
  type InsertBillingPlan,
  type PasswordResetToken,
  type InsertPasswordResetToken,
  payrollExceptionBreakdown,
} from "@shared/schema";
import { db } from "./db";
import {
  eq,
  and,
  gte,
  lte,
  desc,
  sql,
  isNotNull,
  isNull,
  exists,
  or,
  count,
  inArray,
  ne,
  SQL,
} from "drizzle-orm";
import moment from "moment-timezone";
import { getTimezone } from "./routes.js";
import { chargebeeService } from "./services/chargebeeService.js";
import { PayrollService } from "./services/payroll-service.js";

export interface IStorage {
  // Workplace methods
  createWorkplace(insertWorkplace: InsertWorkplace): Promise<Workplace>;
  getWorkplace(id: number): Promise<Workplace | undefined>;
  getAllWorkplaces(): Promise<Workplace[]>;
  updateWorkplaceSettings(id: number, settings: any): Promise<Workplace>;

  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByGoogleId(googleId: string): Promise<User | undefined>;
  createUser(insertUser: InsertUser): Promise<User>;
  getUsersByWorkplace(workplaceId: number): Promise<User[]>;
  authenticateUser(
    username: string,
    password: string,
  ): Promise<User | undefined>;
  updateUserPassword(userId: number, newPassword: string): Promise<void>;

  // Password reset methods
  createPasswordResetToken(
    userId: number,
    token: string,
    expiresAt: Date,
  ): Promise<PasswordResetToken>;
  getPasswordResetToken(token: string): Promise<PasswordResetToken | undefined>;
  markPasswordResetTokenAsUsed(tokenId: number): Promise<void>;
  deleteExpiredPasswordResetTokens(): Promise<void>;

  // Employee methods
  getEmployees(workplaceId: number): Promise<Employee[]>;
  getEmployeesByWorkplace(workplaceId: number): Promise<Employee[]>;
  getEmployee(id: number): Promise<Employee | undefined>;
  getEmployeeByUserId(userId: number): Promise<Employee | undefined>;
  createEmployee(insertEmployee: InsertEmployee): Promise<Employee>;
  createEmployeeWithUser(
    insertEmployee: InsertEmployee,
    createUserAccount?: boolean,
    userAccountData?: { email: string; username: string; password: string },
  ): Promise<Employee>;
  updateEmployee(
    id: number,
    updateData: Partial<InsertEmployee>,
    workplaceId: string,
  ): Promise<Employee | undefined>;
  deleteEmployee(id: number): Promise<void>;
  getEmployeeWithUser(
    id: number,
  ): Promise<(Employee & { user?: User }) | undefined>;
  createEmployeeUserAccount(employeeId: number): Promise<User>;
  resetEmployeePassword(employeeId: number): Promise<string>;
  toggleEmployeeWebAccess(employeeId: number, isActive: boolean): Promise<void>;
  createUserAccountsForAllEmployees(
    workplaceId: number,
  ): Promise<{ created: number; skipped: number }>;

  // Pay rate exception methods
  getPayRateExceptions(employeeId: number): Promise<PayRateException[]>;
  createPayRateException(
    insertPayRateException: InsertPayRateException,
  ): Promise<PayRateException>;
  updatePayRateException(
    id: number,
    updateData: Partial<InsertPayRateException>,
  ): Promise<PayRateException | undefined>;
  deletePayRateException(id: number): Promise<void>;

  // Shift methods
  getShifts(params: {
    workplaceId: number;
    startDate?: Date;
    endDate?: Date;
    employeeId?: number;
  }): Promise<Shift[]>;
  createShift(insertShift: InsertShift): Promise<Shift>;
  updateShift(
    id: number,
    updateData: Partial<InsertShift>,
  ): Promise<Shift | undefined>;
  deleteShift(id: number): Promise<void>;
  getShift(id: number): Promise<Shift | undefined>;

  // Bulk shift operations
  copyWeekShifts(
    workplaceId: number,
    sourceWeekStart: Date,
    targetWeekStart: Date,
  ): Promise<number>;
  createBulkShifts(shifts: InsertShift[]): Promise<Shift[]>;
  updateBulkShifts(
    shiftUpdates: Array<{ id: number; updateData: Partial<InsertShift> }>,
  ): Promise<Shift[]>;
  deleteBulkShifts(shiftIds: number[]): Promise<void>;

  // Time entry methods
  createTimeEntry(insertTimeEntry: InsertTimeEntry): Promise<TimeEntry>;
  updateTimeEntry(
    id: number,
    updateData: Partial<InsertTimeEntry>,
  ): Promise<TimeEntry | undefined>;
  deleteTimeEntry(id: number): Promise<void>;
  getTimeEntry(id: number): Promise<TimeEntry | undefined>;
  getTimeEntries(params: {
    workplaceId?: number;
    employeeId?: number;
    date?: Date;
  }): Promise<TimeEntry[]>;
  getTimeEntriesForPeriod(
    workplaceId: number,
    startDate: Date,
    endDate: Date,
  ): Promise<TimeEntry[]>;
  getCurrentTimeEntry(
    workplaceId: number,
    employeeId: number,
  ): Promise<TimeEntry | undefined>;
  getCurrentTimeEntryForEmployee(
    employeeId: number,
  ): Promise<TimeEntry | undefined>;

  // Leave request methods
  getLeaveRequests(params: {
    workplaceId: number;
    employeeId?: number;
    status?: string;
  }): Promise<LeaveRequest[]>;
  createLeaveRequest(
    insertLeaveRequest: InsertLeaveRequest,
  ): Promise<LeaveRequest>;
  updateLeaveRequest(
    id: number,
    updateData: any,
  ): Promise<LeaveRequest | undefined>;

  // Dashboard methods
  getDashboardStats(workplaceId: number): Promise<{
    totalStaff: number;
    scheduledHours: number;
    openShifts: number;
    labourCost: number;
  }>;
  getEnhancedDashboardStats(
    workplaceId: number,
    period?: string,
    location?: string,
  ): Promise<any>;
  getEmployeeStatus(workplaceId: number): Promise<{
    onDuty: number;
    onBreak: number;
    offDuty: number;
    lateCheckIns: number;
  }>;
  getRecentActivity(workplaceId: number): Promise<any[]>;
  getStationActivityLog(workplaceId: number, limit?: number): Promise<any[]>;
  getSystemAlerts(workplaceId: number): Promise<any[]>;

  // Location methods
  getLocations(workplaceId: number): Promise<Location[]>;
  createLocation(insertLocation: InsertLocation): Promise<Location>;
  updateLocation(
    id: number,
    updateData: Partial<InsertLocation>,
  ): Promise<Location | undefined>;
  deleteLocation(id: number): Promise<void>;

  // Department methods
  getDepartments(workplaceId: number): Promise<Department[]>;
  createDepartment(insertDepartment: InsertDepartment): Promise<Department>;
  updateDepartment(
    id: number,
    updateData: Partial<InsertDepartment>,
  ): Promise<Department | undefined>;
  deleteDepartment(id: number): Promise<void>;

  // Template methods
  getTemplates(workplaceId: number): Promise<ShiftTemplate[]>;
  getTemplate(id: number): Promise<ShiftTemplate | undefined>;
  createTemplate(insertTemplate: InsertShiftTemplate): Promise<ShiftTemplate>;
  updateTemplate(
    id: number,
    updateData: Partial<InsertShiftTemplate>,
  ): Promise<ShiftTemplate | undefined>;
  deleteTemplate(id: number): Promise<void>;

  // Payroll methods
  getPayrollPeriods(workplaceId: number): Promise<PayrollPeriod[]>;
  getPayrollPeriod(id: number): Promise<PayrollPeriod | undefined>;
  createPayrollPeriod(
    insertPeriod: InsertPayrollPeriod,
  ): Promise<PayrollPeriod>;
  updatePayrollPeriod(
    id: number,
    updateData: Partial<PayrollPeriod>,
  ): Promise<PayrollPeriod | undefined>;
  deletePayrollPeriod(id: number): Promise<void>;
  getPayrollRecords(periodId: number): Promise<PayrollRecord[]>;
  createPayrollRecord(
    insertRecord: InsertPayrollRecord,
  ): Promise<PayrollRecord>;
  calculatePayroll(periodId: number, workplaceTz: string): Promise<void>;
  getPayrollAnalytics(workplaceId: number): Promise<any>;

  // Settings methods
  getSettings(workplaceId: number, category?: string): Promise<Setting[]>;
  getSetting(
    workplaceId: number,
    category: string,
    key: string,
  ): Promise<Setting | undefined>;
  createSetting(
    workplaceId: number,
    insertSetting: InsertSetting,
  ): Promise<Setting>;
  updateSetting(
    workplaceId: number,
    category: string,
    key: string,
    value: any,
  ): Promise<Setting | undefined>;
  deleteSetting(
    workplaceId: number,
    category: string,
    key: string,
  ): Promise<void>;

  // Role management methods
  updateUserRole(userId: number, newRole: string): Promise<User | undefined>;
  getAllUsers(workplaceId?: number): Promise<User[]>;
  getUsersWithRoles(workplaceId?: number): Promise<User[]>;
  deactivateUser(userId: number): Promise<User | undefined>;
  activateUser(userId: number): Promise<User | undefined>;
  getRolePermissions(role: string): Promise<RolePermission[]>;
  createRolePermission(
    insertPermission: InsertRolePermission,
  ): Promise<RolePermission>;
  updateRolePermission(
    id: number,
    updateData: Partial<InsertRolePermission>,
  ): Promise<RolePermission | undefined>;
  deleteRolePermission(id: number): Promise<void>;

  // Notification methods
  createNotification(notificationData: any): Promise<any>;
  getNotifications(workplaceId: number, userId?: number): Promise<any[]>;
  markNotificationAsRead(notificationId: number): Promise<void>;

  // Location helper method
  getLocation(locationId: number): Promise<Location | undefined>;

  // Shift type methods
  getShiftTypes(workplaceId: number): Promise<ShiftType[]>;
  getShiftType(id: number): Promise<ShiftType | undefined>;
  createShiftType(insertShiftType: InsertShiftType): Promise<ShiftType>;
  updateShiftType(
    id: number,
    updateData: Partial<InsertShiftType>,
  ): Promise<ShiftType | undefined>;
  deleteShiftType(id: number): Promise<void>;

  // Public holiday methods
  getPublicHolidays(
    workplaceId: number,
    year?: number,
  ): Promise<PublicHoliday[]>;
  getPublicHoliday(id: number): Promise<PublicHoliday | undefined>;
  createPublicHoliday(
    insertPublicHoliday: InsertPublicHoliday,
  ): Promise<PublicHoliday>;
  updatePublicHoliday(
    id: number,
    updateData: Partial<InsertPublicHoliday>,
  ): Promise<PublicHoliday | undefined>;
  deletePublicHoliday(id: number): Promise<void>;
  getPublicHolidaysForDateRange(
    workplaceId: number,
    startDate: Date,
    endDate: Date,
  ): Promise<PublicHoliday[]>;
  bulkCreatePublicHolidays(
    holidays: InsertPublicHoliday[],
  ): Promise<PublicHoliday[]>;

  // Super admin methods
  getSuperAdminStats(): Promise<{
    totalWorkplaces: number;
    activeWorkplaces: number;
    totalUsers: number;
    activeUsers: number;
    newWorkplacesThisMonth: number;
    newUsersThisMonth: number;
    totalRevenue: number;
    revenueGrowth: number;
  }>;
  getSuperAdminWorkplaces(): Promise<any[]>;
  getSuperAdminUsers(): Promise<any[]>;
  getSuperAdminAnalytics(): Promise<any>;
  getSuperAdminSystemLogs(): Promise<any[]>;
  deleteWorkplace(workplaceId: number): Promise<void>;

  // Billing and subscription methods
  getBillingPlans(): Promise<BillingPlan[]>;
  getSubscriptionByWorkplaceId(
    workplaceId: number,
  ): Promise<Subscription | undefined>;
  getSubscriptionByChargebeeId(
    chargebeeId: string,
  ): Promise<Subscription | undefined>;
  createSubscription(
    insertSubscription: InsertSubscription,
  ): Promise<Subscription>;
  updateSubscription(
    id: number,
    updateData: Partial<InsertSubscription>,
  ): Promise<Subscription | undefined>;

  // Invoice methods
  getInvoicesBySubscriptionId(subscriptionId: number): Promise<Invoice[]>;
  getInvoiceByChargebeeId(chargebeeId: string): Promise<Invoice | undefined>;
  createInvoice(insertInvoice: InsertInvoice): Promise<Invoice>;
  updateInvoice(
    id: number,
    updateData: Partial<InsertInvoice>,
  ): Promise<Invoice | undefined>;

  // Reports methods
  getPayrollSummaryReport(filters: any): Promise<any[]>;
  getDetailedPayrollReport(filters: any): Promise<any[]>;
  getAttendanceSummaryReport(filters: any): Promise<any[]>;
  getTimesheetReport(filters: any): Promise<any[]>;
  getOvertimeReport(filters: any): Promise<any[]>;
  getLeaveSummaryReport(filters: any): Promise<any[]>;
  getLeaveBalanceReport(filters: any): Promise<any[]>;
  getProductivityReport(filters: any): Promise<any[]>;
  getLaborCostReport(filters: any): Promise<any[]>;
  getComplianceAuditReport(filters: any): Promise<any[]>;
  getFairWorkComplianceReport(filters: any): Promise<any[]>;
  getSchedulingUtilizationReport(filters: any): Promise<any[]>;
  getEmployeeDetailedReport(filters: any, timeZone: string): Promise<any>;
  exportReport(
    workplaceId: number,
    reportType: string,
    filters: any,
  ): Promise<string>;
}

export class DatabaseStorage implements IStorage {
  // Workplace methods
  async createWorkplace(insertWorkplace: InsertWorkplace): Promise<Workplace> {
    const [workplace] = await db
      .insert(workplaces)
      .values(insertWorkplace)
      .returning();
    return workplace;
  }

  async getWorkplace(id: number): Promise<Workplace | undefined> {
    const [workplace] = await db
      .select()
      .from(workplaces)
      .where(eq(workplaces.id, id));
    return workplace;
  }

  async getAllWorkplaces(): Promise<Workplace[]> {
    return await db.select().from(workplaces);
  }

  async updateWorkplaceSettings(id: number, settings: any): Promise<Workplace> {
    const [workplace] = await db
      .update(workplaces)
      .set({ settings, updatedAt: new Date() })
      .where(eq(workplaces.id, id))
      .returning();
    return workplace;
  }

  // User methods
  async getUser(id: number): Promise<User | undefined> {
    console.log("Storage.getUser called with id:", id, "type:", typeof id);
    if (isNaN(id)) {
      console.error("Storage.getUser received NaN as id");
      throw new Error("Invalid user ID: NaN");
    }
    const [user] = await db.select().from(users).where(eq(users.id, id));
    console.log("Storage.getUser result:", user || "not found");
    return user || undefined;
  }

  async getUserByUsername(
    username: string,
  ): Promise<(User & { employeeId?: number }) | undefined> {
    // fetch the user
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.username, username));

    if (!user) return undefined;

    // fetch the employee linked to this user
    const [employee] = await db
      .select({ id: employees.id }) // only select id
      .from(employees)
      .where(eq(employees.userId, user.id));

    return {
      ...user,
      employeeId: employee ? employee.id : null,
    };
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async getUserByGoogleId(googleId: string): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.googleId, googleId));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async getUsersByWorkplace(workplaceId: number): Promise<User[]> {
    return await db
      .select()
      .from(users)
      .where(eq(users.workplaceId, workplaceId));
  }

  async getEmployees(workplaceId: number): Promise<Employee[]> {
    const result = await db
      .select({
        id: employees.id,
        workplaceId: employees.workplaceId,
        userId: employees.userId,
        firstName: employees.firstName,
        lastName: employees.lastName,
        phone: employees.phone,
        address: employees.address,
        emergencyContact: employees.emergencyContact,
        employmentType: employees.employmentType,
        hourlyRate: employees.hourlyRate,
        dayRate: employees.dayRate,
        salary: employees.salary,
        payRateType: employees.payRateType,
        taxRate: employees.taxRate,
        chargeOutRate: employees.chargeOutRate,
        holidayAllowance: employees.holidayAllowance,
        sickAllowance: employees.sickAllowance,
        weeklyHours: employees.weeklyHours,
        profilePhoto: employees.profilePhoto,
        clockInPin: employees.clockInPin,
        position: employees.position,
        department: employees.department,
        locationId: employees.locationId,
        startDate: employees.startDate,
        isActive: employees.isActive,
        availabilityData: employees.availabilityData,
        overtimeRate: employees.overtimeRate,
        holidayRate: employees.holidayRate,
        user: users.id
          ? {
            id: users.id,
            email: users.email,
            isActive: users.isActive,
            role: users.role,
            lastLoginAt: users.lastLoginAt,
          }
          : undefined,
      })
      .from(employees)
      .leftJoin(users, eq(employees.userId, users.id))
      .where(
        and(
          eq(employees.workplaceId, workplaceId),
          eq(employees.isActive, true),
        ),
      );

    return result;
  }

  async getEmployee(id: number): Promise<Employee | undefined> {
    const [employee] = await db
      .select()
      .from(employees)
      .where(eq(employees.id, id));
    return employee || undefined;
  }

  // Alias method for station app compatibility
  async getEmployeesByWorkplace(workplaceId: number): Promise<Employee[]> {
    return this.getEmployees(workplaceId);
  }

  async getEmployeeByUserId(userId: number): Promise<Employee | undefined> {
    const [employee] = await db
      .select()
      .from(employees)
      .where(eq(employees.userId, userId));
    return employee || undefined;
  }

  async createEmployee(insertEmployee: InsertEmployee): Promise<Employee> {
    const [employee] = await db
      .insert(employees)
      .values([insertEmployee])
      .returning();
    return employee;
  }

  async createEmployeeWithUser(
    insertEmployee: InsertEmployee,
    createUserAccount: boolean = true,
    userAccountData?: { email: string; username: string; password: string },
  ): Promise<Employee> {
    return await db.transaction(async (tx) => {
      let userId: number | null = null;
      let emailCredentials: {
        email: string;
        username: string;
        password: string;
      } | null = null;

      if (createUserAccount) {
        let email: string;
        let username: string;
        let password: string;

        if (userAccountData) {
          // Use provided user account data
          email = userAccountData.email;
          username = userAccountData.username;
          password = userAccountData.password;
        } else {
          // Generate email from first name and last name if not provided
          email = `${insertEmployee.firstName.toLowerCase()}.${insertEmployee.lastName.toLowerCase()}@company.local`;
          username = `${insertEmployee.firstName.toLowerCase()}${insertEmployee.lastName.toLowerCase()}`;
          // Generate temporary password
          password = `temp${Math.random().toString(36).slice(2, 8)}`;
        }

        // Store credentials for email
        emailCredentials = { email, username, password };

        // Create user account
        const [user] = await tx
          .insert(users)
          .values({
            workplaceId: insertEmployee.workplaceId,
            email,
            username,
            password,
            firstName: insertEmployee.firstName,
            lastName: insertEmployee.lastName,
            role: "employee",
            authProvider: "local",
            isActive: true,
          })
          .returning();

        userId = user.id;
      }

      // Create employee with user reference
      const [employee] = await tx
        .insert(employees)
        .values({
          ...insertEmployee,
          userId,
        })
        .returning();

      // Send welcome email if user account was created
      if (createUserAccount && emailCredentials) {
        const { EmailService } = await import("./services/email-service");
        const loginUrl = process.env.DOMAIN
          ? `https://${process.env.DOMAIN}/`
          : "https://shiftpro.com.au/";

        // Send email asynchronously (don't wait for it to complete)
        EmailService.sendUserAccountCreatedEmail(
          emailCredentials.email,
          `${insertEmployee.firstName} ${insertEmployee.lastName}`,
          {
            username: emailCredentials.username,
            password: emailCredentials.password,
            loginUrl,
          },
        ).catch((error) => {
          console.error("Failed to send welcome email:", error);
        });
      }

      return employee;
    });
  }

  async updateEmployee(
    id: number,
    updateData: Partial<InsertEmployee>,
    workplaceId: number,
  ): Promise<Employee | undefined> {
    // If updateData has clockInPin, check uniqueness
    if (updateData.clockInPin) {
      const existing = await db
        .select()
        .from(employees)
        .where(
          and(
            eq(employees.clockInPin, updateData.clockInPin),
            eq(employees.workplaceId, workplaceId), // ✅ check only inside same workplace
            ne(employees.id, id), // ignore current employee
          ),
        );

      if (existing.length > 0) {
        throw new Error("Clock-in PIN must be unique");
      }
    }

    const [employee] = await db
      .update(employees)
      .set(updateData)
      .where(eq(employees.id, id))
      .returning();
    return employee || undefined;
  }

  async deleteEmployee(id: number): Promise<void> {
    await db.delete(employees).where(eq(employees.id, id));
  }

  async getEmployeeWithUser(
    id: number,
  ): Promise<(Employee & { user?: User }) | undefined> {
    const result = await db
      .select({
        id: employees.id,
        workplaceId: employees.workplaceId,
        userId: employees.userId,
        firstName: employees.firstName,
        lastName: employees.lastName,
        phone: employees.phone,
        address: employees.address,
        emergencyContact: employees.emergencyContact,
        employmentType: employees.employmentType,
        hourlyRate: employees.hourlyRate,
        dayRate: employees.dayRate,
        salary: employees.salary,
        payRateType: employees.payRateType,
        taxRate: employees.taxRate,
        chargeOutRate: employees.chargeOutRate,
        holidayAllowance: employees.holidayAllowance,
        sickAllowance: employees.sickAllowance,
        weeklyHours: employees.weeklyHours,
        profilePhoto: employees.profilePhoto,
        clockInPin: employees.clockInPin,
        position: employees.position,
        department: employees.department,
        locationId: employees.locationId,
        startDate: employees.startDate,
        isActive: employees.isActive,
        availabilityData: employees.availabilityData,
        user: users.id
          ? {
            id: users.id,
            email: users.email,
            isActive: users.isActive,
            role: users.role,
            lastLoginAt: users.lastLoginAt,
          }
          : undefined,
      })
      .from(employees)
      .leftJoin(users, eq(employees.userId, users.id))
      .where(eq(employees.id, id));

    return result[0] || undefined;
  }

  async createEmployeeUserAccount(data: any): Promise<User> {
    const employee = await this.getEmployee(data.id);
    if (!employee) {
      throw new Error("Employee not found");
    }

    if (employee.userId) {
      throw new Error("Employee already has a user account");
    }

    // Generate email from first name and last name
    // const email = `${employee.firstName.toLowerCase()}.${employee.lastName.toLowerCase()}@company.local`;
    // const username = `${employee.firstName.toLowerCase()}${employee.lastName.toLowerCase()}`;
    const email = data.email;
    const username = data.username;
    // Generate temporary password
    const tempPassword = data.password;

    return await db.transaction(async (tx) => {
      // Create user account
      const [user] = await tx
        .insert(users)
        .values({
          workplaceId: employee.workplaceId,
          email,
          username,
          password: tempPassword,
          firstName: employee.firstName,
          lastName: employee.lastName,
          role: "employee",
          authProvider: "local",
          isActive: true,
        })
        .returning();

      // Update employee with user reference
      await tx
        .update(employees)
        .set({ userId: user.id })
        .where(eq(employees.id, data.id));

      // Send welcome email
      const { EmailService } = await import("./services/email-service");
      const loginUrl = process.env.DOMAIN
        ? `https://${process.env.DOMAIN}/`
        : "https://shiftpro.com.au/";

      // Send email asynchronously (don't wait for it to complete)
      EmailService.sendUserAccountCreatedEmail(
        email,
        `${employee.firstName} ${employee.lastName}`,
        {
          username,
          password: tempPassword,
          loginUrl,
        },
      ).catch((error) => {
        console.error("Failed to send welcome email:", error);
      });

      return user;
    });
  }

  async resetEmployeePassword(employeeId: number): Promise<string> {
    const employee = await this.getEmployee(employeeId);
    if (!employee || !employee.userId) {
      throw new Error("Employee not found or has no user account");
    }

    // Generate new temporary password
    const newPassword = `temp${Math.random().toString(36).slice(2, 8)}`;

    // Get user details for email
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, employee.userId));

    if (!user) {
      throw new Error("User account not found");
    }

    if (!user.email) {
      throw new Error("User email not found - cannot send reset email");
    }

    await db
      .update(users)
      .set({ password: newPassword })
      .where(eq(users.id, employee.userId));

    // Send password reset email
    const { EmailService } = await import("./services/email-service");
    const loginUrl = process.env.DOMAIN
      ? `https://${process.env.DOMAIN}/`
      : "https://shiftpro.com.au/";

    // Send email asynchronously (don't wait for it to complete)
    EmailService.sendPasswordResetEmail(
      user.email,
      `${employee.firstName} ${employee.lastName}`,
      {
        username: user.username || user.email,
        newPassword,
        loginUrl,
      },
    )
      .then((success) => {
        if (success) {
          console.log(
            `Password reset email sent successfully to ${user.email}`,
          );
        } else {
          console.error(
            "Failed to send password reset email - email service returned false",
          );
        }
      })
      .catch((error) => {
        console.error("Failed to send password reset email:", error);
      });

    return newPassword;
  }

  async toggleEmployeeWebAccess(
    employeeId: number,
    isActive: boolean,
  ): Promise<void> {
    const employee = await this.getEmployee(employeeId);
    if (!employee || !employee.userId) {
      throw new Error("Employee not found or has no user account");
    }

    await db
      .update(users)
      .set({ isActive })
      .where(eq(users.id, employee.userId));
  }

  async createUserAccountsForAllEmployees(
    workplaceId: number,
  ): Promise<{ created: number; skipped: number }> {
    const employees = await this.getEmployees(workplaceId);
    const employeesWithoutAccounts = employees.filter((emp) => !emp.userId);

    let created = 0;
    let skipped = 0;

    for (const employee of employeesWithoutAccounts) {
      try {
        await this.createEmployeeUserAccount(employee.id);
        created++;
      } catch (error) {
        console.error(
          `Failed to create account for employee ${employee.id}:`,
          error,
        );
        skipped++;
      }
    }

    return { created, skipped };
  }

  // Pay rate exception methods
  async getPayRateExceptions(
    workplaceId?: number,
    employeeId?: number,
  ): Promise<PayRateException[]> {
    let conditions = [eq(payRateExceptions.isActive, true)];

    if (workplaceId) {
      conditions.push(eq(payRateExceptions.workplaceId, workplaceId));
    }

    if (employeeId) {
      conditions.push(eq(payRateExceptions.employeeId, employeeId));
    }

    return await db
      .select()
      .from(payRateExceptions)
      .where(and(...conditions))
      .orderBy(payRateExceptions.priority, payRateExceptions.startDate);
  }

  async getPayRateExceptionsByWorkplace(
    workplaceId: number,
  ): Promise<PayRateException[]> {
    return this.getPayRateExceptions(workplaceId);
  }

  async createPayRateException(
    insertPayRateException: InsertPayRateException,
  ): Promise<PayRateException> {
    // Ensure workplaceId is provided
    if (!insertPayRateException.workplaceId) {
      throw new Error("workplaceId is required for pay rate exception");
    }

    const [exception] = await db
      .insert(payRateExceptions)
      .values(insertPayRateException)
      .returning();
    return exception;
  }

  async updatePayRateException(
    id: number,
    updateData: Partial<InsertPayRateException>,
  ): Promise<PayRateException | undefined> {
    const [exception] = await db
      .update(payRateExceptions)
      .set(updateData)
      .where(eq(payRateExceptions.id, id))
      .returning();
    return exception || undefined;
  }

  async deletePayRateException(id: number): Promise<void> {
    // Soft delete: Set isDeleted=true AND nullify the FK to avoid constraint errors
    await db
      .update(payrollExceptionBreakdown)
      .set({
        isDeleted: true,
        exceptionId: null  // Nullify FK to allow exception deletion
      })
      .where(eq(payrollExceptionBreakdown.exceptionId, id));

    // Then delete the exception itself (hard delete)
    await db.delete(payRateExceptions).where(eq(payRateExceptions.id, id));
  }

  // Reminder eligible shifts
  async getReminderEligibleShifts(params: {
    workplaceId: number;
    windowStart: Date;
    windowEnd: Date;
  }): Promise<Shift[]> {

    if (isNaN(params.workplaceId)) {
      throw new Error("Invalid workplaceId");
    }

    if (params.windowStart > params.windowEnd) {
      throw new Error("windowStart cannot be after windowEnd");
    }

    try {
      return await db
        .select({
          id: shifts.id,
          workplaceId: shifts.workplaceId,
          employeeId: shifts.employeeId,
          locationId: shifts.locationId,
          startTime: shifts.startTime,
          endTime: shifts.endTime,
          breakMinutes: shifts.breakMinutes,
          shiftTypeId: shifts.shiftTypeId,
          shiftType: {
            id: shiftTypes.id,
            name: shiftTypes.name,
            label: shiftTypes.label,
            color: shiftTypes.color,
          },
          employee: {
            id: employees.id,
            firstName: employees.firstName,
            lastName: employees.lastName,
            position: employees.position,
          },
          location: {
            id: locations.id,
            name: locations.name,
          },
          status: shifts.status,
          notes: shifts.notes,
          hourlyRate: shifts.hourlyRate,
          createdAt: shifts.createdAt,
          updatedAt: shifts.updatedAt,
          reminderSentAt: shifts.reminderSentAt,
        })
        .from(shifts)
        .leftJoin(shiftTypes, eq(shifts.shiftTypeId, shiftTypes.id))
        .leftJoin(employees, eq(shifts.employeeId, employees.id))
        .leftJoin(locations, eq(shifts.locationId, locations.id))
        .where(
          and(
            eq(shifts.workplaceId, params.workplaceId),
            gte(shifts.startTime, params.windowStart),
            lte(shifts.startTime, params.windowEnd),
            isNull(shifts.reminderSentAt),
            eq(shifts.status, "confirmed")
          )
        )
        .orderBy(shifts.startTime);
    } catch (error) {
      console.error("❌ getReminderEligibleShifts failed", {
        workplaceId: params.workplaceId,
        windowStart: params.windowStart.toISOString(),
        windowEnd: params.windowEnd.toISOString(),
        error,
      });
      throw error;
    }
  }

  async getShifts(params: {
    workplaceId: number;
    startDate?: Date;
    endDate?: Date;
    employeeId?: number;
  }): Promise<Shift[]> {
    // -----------------------------
    // Validation
    // -----------------------------
    if (isNaN(params.workplaceId)) {
      throw new Error("Invalid workplaceId");
    }

    if (
      params.startDate &&
      params.endDate &&
      params.startDate > params.endDate
    ) {
      throw new Error("startDate cannot be after endDate");
    }

    // -----------------------------
    // Base query
    // -----------------------------
    const conditions: SQL[] = [
      eq(shifts.workplaceId, params.workplaceId),
    ];

    if (params.employeeId !== undefined) {
      conditions.push(eq(shifts.employeeId, params.employeeId));
    }

    // Correct overlap logic
    if (params.startDate && params.endDate) {
      const overlapCondition = and(
        lte(shifts.startTime, params.endDate),
        gte(shifts.endTime, params.startDate)
      );

      if (overlapCondition) {
        conditions.push(overlapCondition);
      }
    }

    // -----------------------------
    // Build query ONCE
    // -----------------------------
    try {
      const result = await db
        .select({
          id: shifts.id,
          workplaceId: shifts.workplaceId,
          employeeId: shifts.employeeId,
          locationId: shifts.locationId,
          startTime: shifts.startTime,
          endTime: shifts.endTime,
          breakMinutes: shifts.breakMinutes,
          shiftTypeId: shifts.shiftTypeId,
          shiftType: {
            id: shiftTypes.id,
            name: shiftTypes.name,
            label: shiftTypes.label,
            color: shiftTypes.color,
          },
          employee: {
            id: employees.id,
            firstName: employees.firstName,
            lastName: employees.lastName,
            position: employees.position,
          },
          location: {
            id: locations.id,
            name: locations.name,
          },
          status: shifts.status,
          notes: shifts.notes,
          hourlyRate: shifts.hourlyRate,
          createdAt: shifts.createdAt,
          updatedAt: shifts.updatedAt,
        })
        .from(shifts)
        .leftJoin(shiftTypes, eq(shifts.shiftTypeId, shiftTypes.id))
        .leftJoin(employees, eq(shifts.employeeId, employees.id))
        .leftJoin(locations, eq(shifts.locationId, locations.id))
        .where(and(...conditions))
        .orderBy(shifts.startTime);

      return result;
    } catch (error) {
      console.error("❌ getShifts failed", error);
      throw error;
    }
  }

  async createShift(insertShift: InsertShift): Promise<Shift> {
    const timezone =
      (await getTimezone(insertShift?.workplaceId)) || "Australia/Melbourne";
    // Check for approved leave requests that conflict with this shift
    if (insertShift.employeeId) {
      const shiftMoment = moment.tz(insertShift.startTime, timezone);

      // Start and end of day in that timezone
      const startOfDay = shiftMoment.clone().startOf("day").toDate();
      const endOfDay = shiftMoment.clone().endOf("day").toDate();

      console.log("🚀 ~ DatabaseStorage ~ createShift ~ startOfDay:", {
        startOfDay,
        endOfDay,
      });
      const conflictingLeave = await db
        .select()
        .from(leaveRequests)
        .where(
          and(
            eq(leaveRequests.employeeId, insertShift.employeeId),
            eq(leaveRequests.status, "approved"),
            lte(leaveRequests.startDate, endOfDay),
            gte(leaveRequests.endDate, startOfDay),
          ),
        )
        .limit(1);

      if (conflictingLeave.length > 0) {
        // Get employee name for error message
        const employee = await this.getEmployee(insertShift.employeeId);
        const employeeName = employee
          ? `${employee.firstName} ${employee.lastName}`
          : `Employee ${insertShift.employeeId}`;
        throw new Error(
          `Cannot schedule shift for ${employeeName} on ${shiftDate.toDateString()} - employee has approved leave for this date`,
        );
      }
    }

    const [shift] = await db.insert(shifts).values([insertShift]).returning();
    return shift;
  }

  async updateShift(
    id: number,
    updateData: Partial<InsertShift>,
  ): Promise<Shift | undefined> {
    const timezone =
      (await getTimezone(updateData?.workplaceId)) || "Australia/Melbourne";
    // Check for approved leave requests that conflict with this shift if we're updating employee or time
    if (updateData.employeeId || updateData.startTime) {
      // Get the current shift data first
      const currentShift = await db
        .select()
        .from(shifts)
        .where(eq(shifts.id, id))
        .limit(1);

      if (currentShift.length > 0) {
        const employeeId = updateData.employeeId || currentShift[0].employeeId;
        const startTime = updateData.startTime || currentShift[0].startTime;

        if (employeeId) {
          const shiftMoment = moment.tz(startTime, timezone);

          // Start and end of the day in that timezone
          const startOfDay = shiftMoment.clone().startOf("day").toDate();
          const endOfDay = shiftMoment.clone().endOf("day").toDate();

          const conflictingLeave = await db
            .select()
            .from(leaveRequests)
            .where(
              and(
                eq(leaveRequests.employeeId, employeeId),
                eq(leaveRequests.status, "approved"),
                lte(leaveRequests.startDate, endOfDay),
                gte(leaveRequests.endDate, startOfDay),
              ),
            )
            .limit(1);

          if (conflictingLeave.length > 0) {
            // Get employee name for error message
            const employee = await this.getEmployee(employeeId);
            const employeeName = employee
              ? `${employee.firstName} ${employee.lastName}`
              : `Employee ${employeeId}`;
            throw new Error(
              `Cannot schedule shift for ${employeeName} on ${shiftDate.toDateString()} - employee has approved leave for this date`,
            );
          }
        }
      }
    }

    const [shift] = await db
      .update(shifts)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(shifts.id, id))
      .returning();
    return shift || undefined;
  }

  async deleteShift(id: number): Promise<void> {
    await db.delete(shifts).where(eq(shifts.id, id));
  }

  async getShift(id: number): Promise<Shift | undefined> {
    const [shift] = await db.select().from(shifts).where(eq(shifts.id, id));
    return shift || undefined;
  }

  async copyWeekShifts(
    workplaceId: number,
    sourceWeekStart: Date,
    targetWeekStart: Date,
  ): Promise<number> {
    // ✅ Get timezone from settings
    const settings = await storage.getSettings(workplaceId);
    const settingsObj: any = {};
    settings.forEach((setting) => {
      try {
        settingsObj[setting.settingKey] = JSON.parse(setting.settingValue);
      } catch {
        settingsObj[setting.settingKey] = setting.settingValue;
      }
    });
    const timeZone = settingsObj.timezone || "Australia/Melbourne";

    // ✅ Normalize week boundaries in timezone
    const sourceWeekStartTz = moment
      .utc(sourceWeekStart)
      .tz(timeZone)
      .startOf("day");
    const sourceWeekEndTz = sourceWeekStartTz
      .clone()
      .add(6, "days")
      .endOf("day");

    const targetWeekStartTz = moment
      .utc(targetWeekStart)
      .tz(timeZone)
      .startOf("day");
    const targetWeekEndTz = targetWeekStartTz
      .clone()
      .add(6, "days")
      .endOf("day");

    // ✅ Get all source shifts in the source week (timezone-aware)
    const sourceShifts = await db
      .select()
      .from(shifts)
      .where(
        and(
          eq(shifts.workplaceId, workplaceId),
          gte(shifts.startTime, sourceWeekStartTz.toDate()),
          lte(shifts.startTime, sourceWeekEndTz.toDate()),
        ),
      );

    if (sourceShifts.length === 0) {
      return 0;
    }

    // ✅ Calculate day difference between source and target weeks
    const dayDiff = targetWeekStartTz.diff(sourceWeekStartTz, "days");

    // ✅ Shift all source shifts into target week
    const newShifts = sourceShifts.map((shift) => {
      const newStartTime = moment(shift.startTime)
        .add(dayDiff, "days")
        .toDate();
      const newEndTime = moment(shift.endTime).add(dayDiff, "days").toDate();

      return {
        workplaceId: shift.workplaceId,
        employeeId: shift.employeeId,
        locationId: shift.locationId,
        startTime: newStartTime,
        endTime: newEndTime,
        breakMinutes: shift.breakMinutes,
        shiftTypeId: shift.shiftTypeId,
        status: "scheduled" as const,
        notes: shift.notes,
        hourlyRate: shift.hourlyRate,
      };
    });

    // --- 🚨 Avoid duplicates ---
    const existingTargetShifts = await db
      .select()
      .from(shifts)
      .where(
        and(
          eq(shifts.workplaceId, workplaceId),
          gte(shifts.startTime, targetWeekStartTz.toDate()),
          lte(shifts.startTime, targetWeekEndTz.toDate()),
        ),
      );

    const existingKeys = new Set(
      existingTargetShifts.map(
        (s) =>
          `${s.employeeId}-${s.locationId}-${new Date(s.startTime).getTime()}-${new Date(
            s.endTime,
          ).getTime()}-${s.shiftTypeId}`,
      ),
    );

    const uniqueNewShifts = newShifts.filter((s) => {
      const key = `${s.employeeId}-${s.locationId}-${s.startTime.getTime()}-${s.endTime.getTime()}-${s.shiftTypeId}`;
      if (existingKeys.has(key)) {
        return false;
      }
      existingKeys.add(key);
      return true;
    });

    if (uniqueNewShifts.length > 0) {
      await db.insert(shifts).values(uniqueNewShifts);
    }

    return uniqueNewShifts.length;
  }

  async createBulkShifts(shiftsData: InsertShift[]): Promise<Shift[]> {
    if (shiftsData.length === 0) {
      return [];
    }

    const createdShifts = await db
      .insert(shifts)
      .values(shiftsData)
      .returning();

    return createdShifts;
  }

  async updateBulkShifts(
    shiftUpdates: Array<{ id: number; updateData: Partial<InsertShift> }>,
  ): Promise<Shift[]> {
    if (shiftUpdates.length === 0) {
      return [];
    }

    const updatedShifts: Shift[] = [];

    // Process updates in batches to avoid overwhelming the database
    for (const update of shiftUpdates) {
      const [updatedShift] = await db
        .update(shifts)
        .set({ ...update.updateData, updatedAt: new Date() })
        .where(eq(shifts.id, update.id))
        .returning();

      if (updatedShift) {
        updatedShifts.push(updatedShift);
      }
    }

    return updatedShifts;
  }

  async deleteBulkShifts(shiftIds: number[]): Promise<void> {
    if (shiftIds.length === 0) {
      return;
    }

    // Ensure all IDs are numbers and valid
    const validIds = shiftIds.filter(
      (id) => typeof id === "number" && !isNaN(id) && id > 0,
    );

    if (validIds.length === 0) {
      throw new Error("No valid shift IDs provided");
    }

    // Use simple individual delete operations to avoid any SQL complexity
    for (const id of validIds) {
      try {
        await db.delete(shifts).where(eq(shifts.id, id));
      } catch (error) {
        // Continue with other deletes even if one fails
        console.error(`Failed to delete shift ${id}:`, error);
      }
    }
  }

  async createTimeEntry(insertTimeEntry: InsertTimeEntry): Promise<TimeEntry> {
    const [timeEntry] = await db
      .insert(timeEntries)
      .values(insertTimeEntry)
      .returning();
    return timeEntry;
  }

  async updateTimeEntry(
    id: number,
    updateData: Partial<InsertTimeEntry>,
  ): Promise<TimeEntry | undefined> {
    const [timeEntry] = await db
      .update(timeEntries)
      .set(updateData)
      .where(eq(timeEntries.id, id))
      .returning();
    return timeEntry || undefined;
  }

  async deleteTimeEntry(id: number): Promise<void> {
    await db.delete(timeEntries).where(eq(timeEntries.id, id));
  }

  async getTimeEntry(id: number): Promise<TimeEntry | undefined> {
    const [timeEntry] = await db
      .select()
      .from(timeEntries)
      .where(eq(timeEntries.id, id));
    return timeEntry || undefined;
  }

  async getTimeEntries(params: {
    workplaceId?: number;
    employeeId?: number;
    date?: Date;
  }): Promise<TimeEntry[]> {
    let query = db.select().from(timeEntries);

    const conditions = [];
    if (params.workplaceId) {
      conditions.push(eq(timeEntries.workplaceId, params.workplaceId));
    }
    if (params.employeeId) {
      conditions.push(eq(timeEntries.employeeId, params.employeeId));
    }
    if (params.date) {
      const startOfDay = new Date(params.date);
      startOfDay.setHours(0, 0, 0, 0);
      const endOfDay = new Date(params.date);
      endOfDay.setHours(23, 59, 59, 999);

      conditions.push(gte(timeEntries.clockIn, startOfDay));
      conditions.push(lte(timeEntries.clockIn, endOfDay));
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }

    return await query.orderBy(desc(timeEntries.clockIn));
  }

  async getTimeEntriesForPeriod(
    workplaceId: number,
    startDate: Date,
    endDate: Date,
  ): Promise<TimeEntry[]> {
    const query = db
      .select({
        id: timeEntries.id,
        workplaceId: timeEntries.workplaceId,
        employeeId: timeEntries.employeeId,
        shiftId: timeEntries.shiftId,
        clockIn: timeEntries.clockIn,
        clockOut: timeEntries.clockOut,
        breakStart: timeEntries.breakStart,
        breakEnd: timeEntries.breakEnd,
        breakMinutes: timeEntries.breakMinutes,
        location: timeEntries.location,
        notes: timeEntries.notes,
        status: timeEntries.status,
        clockInMethod: timeEntries.clockInMethod,
        clockOutMethod: timeEntries.clockOutMethod,
        deviceId: timeEntries.deviceId,
        locationId: timeEntries.locationId,
        isApproved: timeEntries.isApproved,
        approvedBy: timeEntries.approvedBy,
        approvedAt: timeEntries.approvedAt,
        approvalNotes: timeEntries.approvalNotes,
        approvedClockIn: timeEntries.approvedClockIn,
        approvedClockOut: timeEntries.approvedClockOut,
        approvedBreakMinutes: timeEntries.approvedBreakMinutes,
        clockInLatitude: timeEntries.clockInLatitude,
        clockInLongitude: timeEntries.clockInLongitude,
        clockOutLatitude: timeEntries.clockOutLatitude,
        clockOutLongitude: timeEntries.clockOutLongitude,
        createdAt: timeEntries.createdAt,
        employee: {
          id: sql<number>`COALESCE(${employees.id}, 0)`,
          firstName: sql<string>`COALESCE(${employees.firstName}, 'Unknown')`,
          lastName: sql<string>`COALESCE(${employees.lastName}, 'Employee')`,
          hourlyRate: sql<string>`COALESCE(${employees.hourlyRate}, '0')`,
        },
      })
      .from(timeEntries)
      .leftJoin(employees, eq(timeEntries.employeeId, employees.id))
      .where(
        and(
          eq(timeEntries.workplaceId, workplaceId),
          gte(timeEntries.clockIn, startDate),
          lte(timeEntries.clockIn, endDate),
        ),
      )
      .orderBy(desc(timeEntries.clockIn));

    return await query;
  }

  async getLeaveRequests(params: {
    workplaceId: number;
    employeeId?: number;
    status?: string;
  }): Promise<LeaveRequest[]> {
    let query = db
      .select({
        id: leaveRequests.id,
        workplaceId: leaveRequests.workplaceId,
        employeeId: leaveRequests.employeeId,
        startDate: leaveRequests.startDate,
        endDate: leaveRequests.endDate,
        leaveType: leaveRequests.leaveType,
        status: leaveRequests.status,
        reason: leaveRequests.reason,
        approvedBy: leaveRequests.approvedBy,
        approvedAt: leaveRequests.approvedAt,
        createdAt: leaveRequests.createdAt,
        employee: {
          firstName: employees.firstName,
          lastName: employees.lastName,
          profilePhoto: employees.profilePhoto,
        },
      })
      .from(leaveRequests)
      .leftJoin(employees, eq(leaveRequests.employeeId, employees.id));

    const conditions = [eq(leaveRequests.workplaceId, params.workplaceId)];
    if (params.employeeId) {
      conditions.push(eq(leaveRequests.employeeId, params.employeeId));
    }
    if (params.status) {
      conditions.push(eq(leaveRequests.status, params.status));
    }

    query = query.where(and(...conditions)) as any;

    return await query.orderBy(desc(leaveRequests.createdAt));
  }

  async createLeaveRequest(
    insertLeaveRequest: InsertLeaveRequest,
  ): Promise<LeaveRequest> {
    // Ensure workplaceId is provided
    if (!insertLeaveRequest.workplaceId) {
      throw new Error("workplaceId is required for leave request");
    }

    const [leaveRequest] = await db
      .insert(leaveRequests)
      .values(insertLeaveRequest)
      .returning();
    return leaveRequest;
  }

  async updateLeaveRequest(
    id: number,
    updateData: any,
  ): Promise<LeaveRequest | undefined> {
    const [leaveRequest] = await db
      .update(leaveRequests)
      .set({ ...updateData, approvedAt: new Date() })
      .where(eq(leaveRequests.id, id))
      .returning();
    return leaveRequest || undefined;
  }

  // get all the leave count
  async getLeaveSummaryForYear(filters: any): Promise<any[]> {
    try {
      // Start of current year in given timezone
      const startOfYear = moment
        .tz(
          `${new Date().getFullYear()}-01-01 00:00:00`,
          filters.timezone || "UTC",
        )
        .toDate();

      // Get employees + allowances
      let query = db
        .select({
          employeeId: employees.id,
          employeeName: sql<string>`CONCAT(${employees.firstName}, ' ', ${employees.lastName})`,
          department: employees.department,
          locationName: locations.name,
          holidayAllowance: employees.holidayAllowance,
          sickAllowance: employees.sickAllowance,
        })
        .from(employees)
        .leftJoin(locations, eq(employees.locationId, locations.id))
        .where(
          and(
            eq(employees.workplaceId, filters.workplaceId),
            eq(employees.isActive, true),
          ),
        );

      if (filters.employeeId) {
        query = query.where(
          and(
            eq(employees.workplaceId, filters.workplaceId),
            eq(employees.id, filters.employeeId),
          ),
        );
      }

      const employeesData = await query.orderBy(employees.lastName);

      const results: any[] = [];

      for (const employee of employeesData) {
        const summary = await db
          .select({
            sickLeave: sql<number>`
            COALESCE(SUM(CASE 
              WHEN ${leaveRequests.leaveType} = 'sick' 
              AND ${leaveRequests.status} = 'approved'
              THEN DATE_PART('day', ${leaveRequests.endDate} - ${leaveRequests.startDate}) + 1 
              ELSE 0 END), 0)
          `,
            numberOfAnnualLeave: sql<number>`
            COALESCE(SUM(CASE 
              WHEN ${leaveRequests.leaveType} = 'annual' 
              AND ${leaveRequests.status} = 'approved'
              THEN DATE_PART('day', ${leaveRequests.endDate} - ${leaveRequests.startDate}) + 1 
              ELSE 0 END), 0)
          `,
          })
          .from(leaveRequests)
          .where(
            and(
              eq(leaveRequests.employeeId, employee.employeeId),
              gte(leaveRequests.startDate, startOfYear),
            ),
          );

        results.push({
          ...employee,
          sickLeave: summary[0]?.sickLeave || 0,
          numberOfAnnualLeave: summary[0]?.numberOfAnnualLeave || 0,
          totalSickAllowance: employee.sickAllowance,
          totalAnnualAllowance: employee.holidayAllowance,
        });
      }

      return results;
    } catch (error) {
      console.error("Error fetching leave summary for year:", error);
      return [];
    }
  }

  async getDashboardStats(workplaceId: number): Promise<{
    totalStaff: number;
    scheduledHours: number;
    openShifts: number;
    labourCost: number;
  }> {
    // Get actual workplace-specific data
    const employeeCount = await db
      .select()
      .from(employees)
      .where(
        and(
          eq(employees.workplaceId, workplaceId),
          eq(employees.isActive, true),
        ),
      );

    // Calculate stats for current week
    const today = new Date();
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay());
    weekStart.setHours(0, 0, 0, 0);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    const weeklyShifts = await db
      .select()
      .from(shifts)
      .where(
        and(
          eq(shifts.workplaceId, workplaceId),
          gte(shifts.startTime, weekStart),
          lte(shifts.endTime, weekEnd),
        ),
      );

    const scheduledHours = weeklyShifts.reduce((total, shift) => {
      const duration =
        (new Date(shift.endTime).getTime() -
          new Date(shift.startTime).getTime()) /
        (1000 * 60 * 60);
      return total + duration;
    }, 0);

    const openShifts = weeklyShifts.filter((shift) => !shift.employeeId).length;

    // Calculate estimated labor cost (assuming average $25/hour)
    const labourCost = Math.round(scheduledHours * 25);

    return {
      totalStaff: employeeCount.length,
      scheduledHours: Math.round(scheduledHours),
      openShifts,
      labourCost,
    };
  }

  async getEmployeeStatus(
    workplaceId: number,
    timeZone: string = "Australia/Melbourne"
  ): Promise<
    {
      key: string;
      count: number;
      employees: { id: number; firstName: string; lastName: string }[];
    }[]
  > {

    /* ---------------- TIME ---------------- */
    const now = moment.tz(timeZone);
    const todayStart = now.clone().startOf("day");
    const todayEnd = now.clone().endOf("day");

    /* ---------------- EMPLOYEES ---------------- */
    const allEmployees = await db
      .select({
        id: employees.id,
        firstName: employees.firstName,
        lastName: employees.lastName,
        profileUrl: employees.profilePhoto,
      })
      .from(employees)
      .where(
        and(
          eq(employees.workplaceId, workplaceId),
          eq(employees.isActive, true)
        )
      );

    /* ---------------- TIME ENTRIES ---------------- */
    // Only fetch entries from TODAY for status calculation
    const timeEntriesData = await db
      .select({
        employeeId: timeEntries.employeeId,
        clockIn: timeEntries.clockIn,
        clockOut: timeEntries.clockOut,
        breakStart: timeEntries.breakStart,
        breakEnd: timeEntries.breakEnd,
        status: timeEntries.status,
      })
      .from(timeEntries)
      .where(
        and(
          eq(timeEntries.workplaceId, workplaceId),
          gte(timeEntries.clockIn, todayStart.toDate()),
          lte(timeEntries.clockIn, todayEnd.toDate())
        )
      );

    /* ---------------- SHIFTS ---------------- */
    const shiftsData = await db
      .select({
        employeeId: shifts.employeeId,
        startTime: shifts.startTime,
        endTime: shifts.endTime,
      })
      .from(shifts)
      .where(
        and(
          eq(shifts.workplaceId, workplaceId),
          isNotNull(shifts.employeeId),
          lte(shifts.startTime, todayEnd.toDate()),
          gte(shifts.endTime, todayStart.toDate())
        )
      );

    /* ---------------- LEAVES ---------------- */
    const leavesData = await db
      .select({
        employeeId: leaveRequests.employeeId,
        startDate: leaveRequests.startDate,
        endDate: leaveRequests.endDate,
        status: leaveRequests.status,
      })
      .from(leaveRequests)
      .where(
        and(
          eq(leaveRequests.workplaceId, workplaceId),
          eq(leaveRequests.status, "approved"),
          lte(leaveRequests.startDate, todayEnd.toDate()),
          gte(leaveRequests.endDate, todayStart.toDate())
        )
      );

    /* ---------------- RESULT BUCKETS ---------------- */
    const buckets = {
      onDuty: [] as any[],
      onBreak: [] as any[],
      absent: [] as any[],
      onLeave: [] as any[],
      lateCheckIns: [] as any[],
    };

    /* ---------------- STATUS CALCULATION ---------------- */
    for (const emp of allEmployees) {
      const empEntries = timeEntriesData.filter(te => te.employeeId === emp.id);
      const empShifts = shiftsData.filter(s => s.employeeId === emp.id);
      const empLeaves = leavesData.filter(l => l.employeeId === emp.id);

      // Calculate total worked hours for today
      let workedHours = 0;
      for (const entry of empEntries) {
        if (entry.clockOut) {
          // Completed entry
          const clockInMoment = moment(entry.clockIn);
          const clockOutMoment = moment(entry.clockOut);
          workedHours += clockOutMoment.diff(clockInMoment, 'hours', true);
        } else {
          // Active entry (currently working)
          const clockInMoment = moment(entry.clockIn);
          workedHours += now.diff(clockInMoment, 'hours', true);
        }
      }

      const empWithHours = { ...emp, workedHours: Math.round(workedHours * 10) / 10 };

      /* -------- ON LEAVE -------- */
      if (empLeaves.length) {
        buckets.onLeave.push(empWithHours);
        continue;
      }

      /* -------- ACTIVE ENTRY -------- */
      const activeEntry = empEntries
        .filter(te => !te.clockOut)
        .sort((a, b) => moment(b.clockIn).valueOf() - moment(a.clockIn).valueOf())[0];

      if (activeEntry) {
        const isOnBreak =
          activeEntry.status === "on_break" ||
          (activeEntry.breakStart && !activeEntry.breakEnd);

        if (isOnBreak) {
          buckets.onBreak.push(empWithHours);
        } else {
          buckets.onDuty.push(empWithHours);
        }

        /* -------- LATE CHECK-IN -------- */
        const shift = empShifts.find(s =>
          moment(activeEntry.clockIn).isSameOrAfter(
            moment.tz(s.startTime, timeZone)
          )
        );

        if (shift) {
          const shiftStart = moment.tz(shift.startTime, timeZone);
          // Add 5 minutes grace period
          if (moment(activeEntry.clockIn).isAfter(shiftStart.add(5, 'minutes'))) {
            buckets.lateCheckIns.push(empWithHours);
          }
        }

        continue;
      }

      /* -------- ABSENT -------- */
      const isInShiftNow = empShifts.some(s =>
        now.isBetween(
          moment.tz(s.startTime, timeZone),
          moment.tz(s.endTime, timeZone),
          undefined,
          "[]"
        )
      );

      if (isInShiftNow) {
        buckets.absent.push(empWithHours);
      }
    }

    /* ---------------- FINAL FORMAT ---------------- */
    return [
      { key: "onDuty", count: buckets.onDuty.length, employees: buckets.onDuty },
      { key: "onBreak", count: buckets.onBreak.length, employees: buckets.onBreak },
      { key: "absent", count: buckets.absent.length, employees: buckets.absent },
      { key: "onLeave", count: buckets.onLeave.length, employees: buckets.onLeave },
      {
        key: "lateCheckIns",
        count: buckets.lateCheckIns.length,
        employees: buckets.lateCheckIns,
      },
    ];
  }
  async getEnhancedDashboardStats(
    workplaceId: number,
    period: string = "week",
    location: string = "all",
    timeZone: string = "Australia/Melbourne",
  ): Promise<any> {

    /* ----------------------------------
       1. DATE RANGE
    ----------------------------------- */
    const now = moment.tz(timeZone);

    let startDate: Date;
    let endDate: Date;

    switch (period) {
      case "today":
        startDate = now.clone().startOf("day").toDate();
        endDate = now.clone().endOf("day").toDate();
        break;
      case "month":
        startDate = now.clone().startOf("month").toDate();
        endDate = now.clone().endOf("month").toDate();
        break;
      case "quarter":
        startDate = now.clone().startOf("quarter").toDate();
        endDate = now.clone().endOf("quarter").toDate();
        break;
      case "week":
      default:
        startDate = now.clone().startOf("isoWeek").toDate();
        endDate = now.clone().endOf("isoWeek").toDate();
        break;
    }

    /* ----------------------------------
       3. LOCATION FILTER
    ----------------------------------- */
    let locationFilter: any = eq(shifts.workplaceId, workplaceId);
    let employeeLocationFilter: any = eq(employees.workplaceId, workplaceId);

    if (location !== "all") {
      const locationId = Number(location);
      if (!isNaN(locationId)) {
        locationFilter = and(locationFilter, eq(shifts.locationId, locationId));
        employeeLocationFilter = and(employeeLocationFilter, eq(employees.locationId, locationId));
      }
    }

    /* ----------------------------------
       2. EMPLOYEES (Filtered)
    ----------------------------------- */
    const employeesList = await db
      .select()
      .from(employees)
      .where(
        and(
          employeeLocationFilter,
          eq(employees.isActive, true),
        ),
      );

    const totalStaff = employeesList.length;

    /* ----------------------------------
       4. SCHEDULED SHIFTS (FOR HOURS + ATTENDANCE)
    ----------------------------------- */
    const periodShifts = await db
      .select()
      .from(shifts)
      .where(
        and(
          locationFilter,
          gte(shifts.startTime, startDate),
          lte(shifts.endTime, endDate),
        ),
      );

    /* ----------------------------------
       5. TIME ENTRIES (FOR ATTENDANCE)
    ----------------------------------- */
    const allTimeEntries = await db
      .select()
      .from(timeEntries)
      .where(
        and(
          eq(timeEntries.workplaceId, workplaceId),
          // Filter out rejected entries, keep everything else (pending, approved, active) for real-time stats
          ne(timeEntries.status, "rejected"),
          gte(timeEntries.clockIn, startDate),
          lte(timeEntries.clockIn, endDate),
        ),
      );

    /* ----------------------------------
       6. CONVERT TIME ENTRIES → PAYABLE SHIFTS
       (what payroll engine expects)
    ----------------------------------- */
    /* ----------------------------------
       6. SCHEDULED SHIFTS -> PAYABLE SHIFTS
       (Estimate Labour Cost based on Schedule)
    ----------------------------------- */
    // We use scheduled shifts to project the labour cost for the period.
    // This gives the user an idea of "Budget vs Actual" - here we show Budget/Projected.
    // To show Actual, we would need approved time entries, which might be incomplete for the current week.

    const projectedPayableShiftsByEmployee = new Map<number, any[]>();

    for (const shift of periodShifts) {
      if (!shift.employeeId) continue;

      const payableShift = {
        employeeId: shift.employeeId,
        startTime: shift.startTime,
        endTime: shift.endTime,
        workplaceId,
        locationId: shift.locationId,
        breakMinutes: shift.breakMinutes || 0,
      };

      if (!projectedPayableShiftsByEmployee.has(shift.employeeId)) {
        projectedPayableShiftsByEmployee.set(shift.employeeId, []);
      }

      projectedPayableShiftsByEmployee.get(shift.employeeId)!.push(payableShift);
    }

    /* ----------------------------------
       7. LABOUR COST (PROJECTED)
    ----------------------------------- */
    let labourCost = 0;

    // Dynamically import PayrollService to avoid circular dependencies or missing imports
    const { PayrollService } = await import("./services/payroll-service");

    for (const employee of employeesList) {
      const empProjectedShifts =
        projectedPayableShiftsByEmployee.get(employee.id) || [];

      if (!empProjectedShifts.length) continue;

      try {
        const payroll = await PayrollService.calculatePay(
          empProjectedShifts,
          employee,
          { start: startDate, end: endDate },
          timeZone,
        );
        labourCost += payroll.totalPay;
      } catch (err) {
        console.error(`Error calculating projected pay for employee ${employee.id}:`, err);
      }
    }

    /* ----------------------------------
       8. SCHEDULED HOURS
    ----------------------------------- */
    let scheduledHours = 0;

    for (const shift of periodShifts) {
      scheduledHours += moment(shift.endTime).diff(
        moment(shift.startTime),
        "hours",
        true,
      );
    }

    /* ----------------------------------
       9. ATTENDANCE (OVERLAP-BASED)
    ----------------------------------- */
    let workedOverlapHours = 0;

    for (const shift of periodShifts) {
      if (!shift.employeeId) continue;

      const shiftStart = moment(shift.startTime);
      const shiftEnd = moment(shift.endTime);

      const entries = allTimeEntries.filter(
        (e) => e.employeeId === shift.employeeId && e.clockOut,
      );

      for (const entry of entries) {
        const entryStart = moment(entry.clockIn);
        const entryEnd = moment(entry.clockOut);

        const overlapStart = moment.max(shiftStart, entryStart);
        const overlapEnd = moment.min(shiftEnd, entryEnd);

        if (overlapStart.isBefore(overlapEnd)) {
          workedOverlapHours += overlapEnd.diff(
            overlapStart,
            "hours",
            true,
          );
        }
      }
    }

    const attendanceRate =
      scheduledHours > 0
        ? Math.min(
          Math.round((workedOverlapHours / scheduledHours) * 100 * 10) / 10,
          100,
        )
        : 0;

    /* ----------------------------------
       10. OPEN SHIFTS
    ----------------------------------- */
    const openShifts = await db
      .select()
      .from(shifts)
      .where(
        and(
          locationFilter,
          gte(shifts.startTime, startDate),
          lte(shifts.endTime, endDate),
          isNull(shifts.employeeId),
        ),
      );

    /* ----------------------------------
       11. FINAL RESPONSE
    ----------------------------------- */
    return {
      totalStaff,
      scheduledHours: Math.round(scheduledHours),
      openShifts: openShifts.length,
      labourCost: Math.round(labourCost), // ✅ TRUE PAYROLL COST
      attendanceRate,
    };
  }




  async getRecentActivity(
    workplaceId: number,
    timeZone: string = "Australia/Melbourne"
  ): Promise<any[]> {

    // ⏱️ Time window: last 7 days (timezone-aware) to show more context
    const now = moment.tz(timeZone);
    const last7Days = now.clone().subtract(7, "days").toDate();

    // 🗓️ Recent shifts created
    const recentShifts = await db
      .select({
        id: shifts.id,
        createdAt: shifts.createdAt,
        employeeId: shifts.employeeId,
      })
      .from(shifts)
      .where(
        and(
          eq(shifts.workplaceId, workplaceId),
          gte(shifts.createdAt, last7Days),
        ),
      )
      .orderBy(desc(shifts.createdAt))
      .limit(20);

    // ⏱️ Recent clock-ins / clock-outs
    const recentTimeEntries = await db
      .select({
        id: timeEntries.id,
        clockIn: timeEntries.clockIn,
        clockOut: timeEntries.clockOut,
        employeeId: timeEntries.employeeId,
        createdAt: timeEntries.createdAt,
      })
      .from(timeEntries)
      .where(
        and(
          eq(timeEntries.workplaceId, workplaceId),
          gte(timeEntries.createdAt, last7Days),
        ),
      )
      .orderBy(desc(timeEntries.createdAt))
      .limit(20);
    console.log("🚀 ~ DatabaseStorage ~ getRecentActivity ~ recentTimeEntries:", recentTimeEntries)

    // 🌴 Recent leave requests & approvals
    const recentLeaves = await db
      .select({
        id: leaveRequests.id,
        employeeId: leaveRequests.employeeId,
        status: leaveRequests.status,
        createdAt: leaveRequests.createdAt,
        updatedAt: leaveRequests.approvedAt,
      })
      .from(leaveRequests)
      .where(
        and(
          eq(leaveRequests.workplaceId, workplaceId),
          or(
            or(
              gte(leaveRequests.createdAt, last7Days),
              gte(leaveRequests.approvedAt, last7Days),
            ),
          ),
        ),
      )
      .orderBy(desc(leaveRequests.approvedAt))

    // 👥 Employees map for display names
    const allEmployees = await db
      .select({
        id: employees.id,
        firstName: employees.firstName,
        lastName: employees.lastName,
      })
      .from(employees)
      .where(eq(employees.workplaceId, workplaceId));

    const employeeMap = new Map(
      allEmployees.map((emp) => [emp.id, `${emp.firstName} ${emp.lastName}`]),
    );

    // 🧾 Build activity list
    const activities = [
      // Shift creation
      ...recentShifts.map((shift) => ({
        id: `shift_${shift.id}`,
        type: "shift_created",
        description: `New shift created${shift.employeeId
          ? ` for ${employeeMap.get(shift.employeeId)}`
          : " (unassigned)"
          }`,
        timestamp: shift.createdAt,
        user: "Manager",
      })),

      // Clock in / out
      ...recentTimeEntries.map((entry) => ({
        id: `time_${entry.id}`,
        type: "time_entry",
        description: `${employeeMap.get(entry.employeeId!) || "Employee"
          } ${entry.clockOut ? "clocked out" : "clocked in"}`,
        timestamp: entry.clockOut || entry.clockIn,
        user: employeeMap.get(entry.employeeId!) || "Employee",
      })),

      // Leave requests & approvals
      ...recentLeaves.map((leave) => {
        const employeeName =
          employeeMap.get(leave.employeeId!) || "Employee";

        if (leave.status === "pending") {
          return {
            id: `leave_${leave.id}`,
            type: "leave_requested",
            description: `${employeeName} requested leave`,
            timestamp: leave.createdAt,
            user: employeeName,
          };
        }

        if (leave.status === "approved") {
          return {
            id: `leave_${leave.id}`,
            type: "leave_approved",
            description: `Leave approved for ${employeeName}`,
            timestamp: leave.updatedAt,
            user: "Manager",
          };
        }

        return null;
      }).filter(Boolean),
    ];

    // 🔽 Sort & limit final feed
    return activities
      .sort(
        (a, b) =>
          moment(b.timestamp).valueOf() - moment(a.timestamp).valueOf(),
      )
      .slice(0, 10);
  }

  async getStationActivityLog(workplaceId: number, limit: number = 20): Promise<any[]> {
    // Get time entries from the last 48 hours to ensure we catch recent activity
    const recentEntries = await db
      .select({
        id: timeEntries.id,
        clockIn: timeEntries.clockIn,
        clockOut: timeEntries.clockOut,
        breakStart: timeEntries.breakStart,
        breakEnd: timeEntries.breakEnd,
        employeeId: timeEntries.employeeId,
        status: timeEntries.status,
      })
      .from(timeEntries)
      .where(
        and(
          eq(timeEntries.workplaceId, workplaceId),
          gte(timeEntries.clockIn, new Date(Date.now() - 48 * 60 * 60 * 1000)),
        ),
      );

    // Get employee names
    const allEmployees = await db
      .select({
        id: employees.id,
        firstName: employees.firstName,
        lastName: employees.lastName,
      })
      .from(employees)
      .where(eq(employees.workplaceId, workplaceId));

    const employeeMap = new Map(
      allEmployees.map((emp) => [emp.id, `${emp.firstName} ${emp.lastName}`]),
    );

    // Flatten into events
    const events: any[] = [];

    for (const entry of recentEntries) {
      const employeeName = employeeMap.get(entry.employeeId) || "Unknown Employee";

      // Clock In Event
      if (entry.clockIn) {
        events.push({
          id: `in_${entry.id}`,
          type: "clock_in",
          employeeName,
          timestamp: entry.clockIn,
          description: `${employeeName} clocked in`,
        });
      }

      // Break Start Event
      if (entry.breakStart) {
        events.push({
          id: `b_in_${entry.id}`,
          type: "break_start",
          employeeName,
          timestamp: entry.breakStart,
          description: `${employeeName} started break`,
        });
      }

      // Break End Event
      if (entry.breakEnd) {
        events.push({
          id: `b_out_${entry.id}`,
          type: "break_end",
          employeeName,
          timestamp: entry.breakEnd,
          description: `${employeeName} ended break`,
        });
      }

      // Clock Out Event
      if (entry.clockOut) {
        events.push({
          id: `out_${entry.id}`,
          type: "clock_out",
          employeeName,
          timestamp: entry.clockOut,
          description: `${employeeName} clocked out`,
        });
      }
    }

    // Sort by timestamp descending
    return events
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, limit);
  }

  async getSystemAlerts(workplaceId: number): Promise<any[]> {
    const alerts = [];

    // Check for employees approaching overtime
    const today = new Date();
    const weekStart = new Date(today);
    weekStart.setDate(today.getDate() - today.getDay());
    weekStart.setHours(0, 0, 0, 0);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    // Get all shifts for current week
    const weeklyShifts = await db
      .select()
      .from(shifts)
      .where(
        and(
          eq(shifts.workplaceId, workplaceId),
          gte(shifts.startTime, weekStart),
          lte(shifts.endTime, weekEnd),
          isNotNull(shifts.employeeId),
        ),
      );

    // Calculate hours per employee
    const employeeHours = new Map<number, number>();
    weeklyShifts.forEach((shift) => {
      if (shift.employeeId) {
        const hours =
          (new Date(shift.endTime).getTime() -
            new Date(shift.startTime).getTime()) /
          (1000 * 60 * 60);
        employeeHours.set(
          shift.employeeId,
          (employeeHours.get(shift.employeeId) || 0) + hours,
        );
      }
    });

    // Count employees approaching overtime (35+ hours)
    const overtimeCount = Array.from(employeeHours.values()).filter(
      (hours) => hours >= 35,
    ).length;

    if (overtimeCount > 0) {
      alerts.push({
        id: 1,
        type: "warning",
        title: "Overtime Alert",
        message: `${overtimeCount} employees approaching overtime threshold this week`,
        timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
      });
    }

    // Check for open shifts
    const openShifts = weeklyShifts.filter((shift) => !shift.employeeId).length;

    if (openShifts > 0) {
      alerts.push({
        id: 2,
        type: "info",
        title: "Open Shifts",
        message: `${openShifts} shifts need to be assigned this week`,
        timestamp: new Date(Date.now() - 1 * 60 * 60 * 1000),
      });
    }

    return alerts;
  }

  async getLocations(workplaceId: number): Promise<Location[]> {
    return await db
      .select()
      .from(locations)
      .where(eq(locations.workplaceId, workplaceId));
  }

  async createLocation(insertLocation: InsertLocation): Promise<Location> {
    // Ensure workplaceId is provided
    if (!insertLocation.workplaceId) {
      throw new Error("workplaceId is required for location");
    }

    const result = await db
      .insert(locations)
      .values(insertLocation)
      .returning();
    return result[0];
  }

  async updateLocation(
    id: number,
    updateData: Partial<InsertLocation>,
  ): Promise<Location | undefined> {
    const result = await db
      .update(locations)
      .set(updateData)
      .where(eq(locations.id, id))
      .returning();
    return result[0];
  }

  async deleteLocation(id: number): Promise<void> {
    await db.delete(locations).where(eq(locations.id, id));
  }

  async getDepartments(workplaceId: number): Promise<Department[]> {
    return await db
      .select()
      .from(departments)
      .where(eq(departments.workplaceId, workplaceId));
  }

  async createDepartment(
    insertDepartment: InsertDepartment,
  ): Promise<Department> {
    // Ensure workplaceId is provided
    if (!insertDepartment.workplaceId) {
      throw new Error("workplaceId is required for department");
    }

    const result = await db
      .insert(departments)
      .values(insertDepartment)
      .returning();
    return result[0];
  }

  async updateDepartment(
    id: number,
    updateData: Partial<InsertDepartment>,
  ): Promise<Department | undefined> {
    const result = await db
      .update(departments)
      .set(updateData)
      .where(eq(departments.id, id))
      .returning();
    return result[0];
  }

  async deleteDepartment(id: number): Promise<void> {
    await db.delete(departments).where(eq(departments.id, id));
  }

  async getTemplates(workplaceId: number): Promise<ShiftTemplate[]> {
    return await db
      .select()
      .from(shiftTemplates)
      .where(eq(shiftTemplates.workplaceId, workplaceId))
      .orderBy(shiftTemplates.name);
  }

  async getTemplate(id: number): Promise<ShiftTemplate | undefined> {
    const [template] = await db
      .select()
      .from(shiftTemplates)
      .where(eq(shiftTemplates.id, id));
    return template || undefined;
  }

  async createTemplate(
    insertTemplate: InsertShiftTemplate,
  ): Promise<ShiftTemplate> {
    // Ensure workplaceId is provided
    if (!insertTemplate.workplaceId) {
      throw new Error("workplaceId is required for shift template");
    }

    const [template] = await db
      .insert(shiftTemplates)
      .values(insertTemplate)
      .returning();
    return template;
  }

  async updateTemplate(
    id: number,
    updateData: Partial<InsertShiftTemplate>,
  ): Promise<ShiftTemplate | undefined> {
    const [template] = await db
      .update(shiftTemplates)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(shiftTemplates.id, id))
      .returning();
    return template || undefined;
  }

  async deleteTemplate(id: number): Promise<void> {
    await db.delete(shiftTemplates).where(eq(shiftTemplates.id, id));
  }

  // Payroll methods implementation
  async getPayrollPeriods(workplaceId: number): Promise<PayrollPeriod[]> {
    return await db
      .select()
      .from(payrollPeriods)
      .where(eq(payrollPeriods.workplaceId, workplaceId))
      .orderBy(desc(payrollPeriods.createdAt));
  }

  async getPayrollPeriod(id: number): Promise<PayrollPeriod | undefined> {
    const [period] = await db
      .select()
      .from(payrollPeriods)
      .where(eq(payrollPeriods.id, id));
    return period || undefined;
  }

  async createPayrollPeriod(
    insertPeriod: InsertPayrollPeriod,
  ): Promise<PayrollPeriod> {
    // Ensure workplaceId is provided
    if (!insertPeriod.workplaceId) {
      throw new Error("workplaceId is required for payroll period");
    }

    const [period] = await db
      .insert(payrollPeriods)
      .values(insertPeriod)
      .returning();
    return period;
  }

  async updatePayrollPeriod(
    id: number,
    updateData: Partial<PayrollPeriod>,
  ): Promise<PayrollPeriod | undefined> {
    const [period] = await db
      .update(payrollPeriods)
      .set(updateData)
      .where(eq(payrollPeriods.id, id))
      .returning();
    return period || undefined;
  }

  async deletePayrollPeriod(id: number): Promise<void> {
    // Delete all payroll records for this period first
    await db.delete(payrollRecords).where(eq(payrollRecords.periodId, id));
    // Then delete the period itself
    await db.delete(payrollPeriods).where(eq(payrollPeriods.id, id));
  }

  async getPayrollRecords(periodId: number): Promise<PayrollRecord[]> {
    // 1️⃣ Fetch payroll records (NO exception join)
    const records = await db
      .select({
        id: payrollRecords.id,
        periodId: payrollRecords.periodId,
        employeeId: payrollRecords.employeeId,
        regularHours: payrollRecords.regularHours,
        overtimeHours: payrollRecords.overtimeHours,
        sickHours: payrollRecords.sickHours,
        holidayHours: payrollRecords.holidayHours,
        exceptionHours: payrollRecords.exceptionHours,
        grossPay: payrollRecords.grossPay,
        taxDeductions: payrollRecords.taxDeductions,
        netPay: payrollRecords.netPay,
        status: payrollRecords.status,
        createdAt: payrollRecords.createdAt,
        employee: {
          firstName: employees.firstName,
          lastName: employees.lastName,
          hourlyRate: employees.hourlyRate,
          payrateType: employees.payRateType,
          salaryRate: employees.salary,
          dailyRate: employees.dayRate,
          weeklyHours: employees.weeklyHours,
          holidayRate: employees.holidayRate,
          overtimeRate: employees.overtimeRate,
        },
      })
      .from(payrollRecords)
      .leftJoin(employees, eq(payrollRecords.employeeId, employees.id))
      .where(eq(payrollRecords.periodId, periodId));

    if (!records.length) return [];

    // 2️⃣ Fetch all exceptions for these payroll records
    const exceptions = await db
      .select()
      .from(payrollExceptionBreakdown)
      .where(
        inArray(
          payrollExceptionBreakdown.payrollRecordId,
          records.map(r => r.id)
        )
      );

    // 3️⃣ Group exceptions by payrollRecordId
    const exceptionMap = exceptions.reduce((acc, ex) => {
      (acc[ex.payrollRecordId] ??= []).push(ex);
      return acc;
    }, {} as Record<number, typeof exceptions>);

    // 4️⃣ Attach exceptions to payroll records
    return records.map(record => ({
      ...record,
      exceptions: exceptionMap[record.id] || [],
    }));
  }


  async createPayrollRecord(
    insertRecord: InsertPayrollRecord,
  ): Promise<PayrollRecord> {
    const [record] = await db
      .insert(payrollRecords)
      .values(insertRecord)
      .returning();
    return record;
  }

  async calculatePayroll(periodId: number, workplaceTz: string): Promise<void> {
    // Get period details
    const period = await this.getPayrollPeriod(periodId);
    if (!period) throw new Error("Payroll period not found");

    // Get all employees for the period's workplace
    const allEmployees = await this.getEmployees(period.workplaceId);

    // Get time entries for the period - this is the actual worked hours data
    const timeEntriesData = await db
      .select({
        id: timeEntries.id,
        employeeId: timeEntries.employeeId,
        shiftId: timeEntries.shiftId,
        clockIn: timeEntries.clockIn,
        clockOut: timeEntries.clockOut,
        breakMinutes: timeEntries.breakMinutes,
        status: timeEntries.status,
      })
      .from(timeEntries)
      .where(
        and(
          eq(timeEntries.workplaceId, period.workplaceId),
          gte(timeEntries.clockIn, new Date(period.startDate)),
          lte(timeEntries.clockIn, new Date(period.endDate)),
          isNotNull(timeEntries.clockOut), // Only include completed entries
          inArray(timeEntries.status, ["completed", "approved"]),
        ),
      );

    // Also get scheduled shifts for the period to use with PayrollService
    const shiftsData = await db
      .select({
        id: shifts.id,
        employeeId: shifts.employeeId,
        locationId: shifts.locationId,
        startTime: shifts.startTime,
        endTime: shifts.endTime,
        breakMinutes: shifts.breakMinutes,
        status: shifts.status,
      })
      .from(shifts)
      .where(
        and(
          eq(shifts.workplaceId, period.workplaceId),
          gte(shifts.startTime, new Date(period.startDate)),
          lte(shifts.startTime, new Date(period.endDate)),
        ),
      );

    // Calculate totals
    let totalEmployees = 0;
    let totalRegularHours = 0;
    let totalOvertimeHours = 0;
    let totalHolidayHours = 0;
    let totalExceptionHours = 0;
    let totalGrossPay = 0;

    // Process each employee
    for (const employee of allEmployees) {
      const employeeTimeEntries = timeEntriesData.filter(
        (te) => te.employeeId === employee.id,
      );
      const employeeShifts = shiftsData.filter(
        (s) => s.employeeId === employee.id,
      );

      if (employeeTimeEntries.length === 0 && employeeShifts.length === 0)
        continue;

      // Create synthetic shifts from time entries for employees who clocked in without scheduled shifts
      const syntheticShifts = employeeTimeEntries
        .filter((te) => !te.shiftId) // Only time entries without associated shifts
        .map((te) => ({
          id: `te_${te.id}`,
          employeeId: te.employeeId,
          locationId: null,
          startTime: te.clockIn,
          endTime: te.clockOut,
          breakMinutes: te.breakMinutes || 0,
          status: "completed",
        }));

      // Combine scheduled shifts and synthetic shifts from time entries
      const allShifts = [...syntheticShifts];

      if (allShifts.length === 0) continue;

      // Use the enhanced PayrollService to calculate pay
      const { PayrollService } = await import("./services/payroll-service.js");
      const payrollCalculation = await PayrollService.calculatePay(
        allShifts,
        employee,
        { start: new Date(period.startDate), end: new Date(period.endDate) },
        workplaceTz,
      );

      const grossPay = payrollCalculation.totalPay;

      // Delete existing payroll record for this employee and period if it exists
      await db
        .delete(payrollRecords)
        .where(
          and(
            eq(payrollRecords.periodId, periodId),
            eq(payrollRecords.employeeId, employee.id),
          ),
        );

      // Calculate tax and net pay
      const taxSettings = await this.getSetting(
        period.workplaceId,
        "payroll",
        "custom_tax_settings"
      );
      // Default to true if setting is missing, or respect the boolean value
      const isTaxEnabled = taxSettings ? taxSettings.settingValue === true : true;

      let taxDeductions = 0;
      if (isTaxEnabled) {
        const taxRate = (parseFloat(employee.taxRate as string) || 0) / 100;
        // taxDeductions = payrollCalculation.totalPay * taxRate; // Use totalPay instead of grossPay if grossPay isn't defined
        // Wait, usually it's grossPay. payrollCalculation.totalPay is what we have.
        taxDeductions = payrollCalculation.totalPay * taxRate;
      }

      const netPay = payrollCalculation.totalPay - taxDeductions;

      const payrollRecord = await this.createPayrollRecord({
        periodId: period.id,
        employeeId: employee.id,
        regularHours: Math.round(payrollCalculation.regularHours * 100) / 100,
        overtimeHours: Math.round(payrollCalculation.overtimeHours * 100) / 100,
        holidayHours: Math.round(payrollCalculation.holidayHours * 100) / 100,
        exceptionHours: Math.round(payrollCalculation.exceptionHours * 100) / 100,
        sickHours: 0, // These would be calculated based on leave requests
        grossPay: Math.round(payrollCalculation.totalPay * 100) / 100,
        taxDeductions: Math.round(taxDeductions * 100) / 100,
        netPay: Math.round(netPay * 100) / 100,
        status: "calculated",
      });
      await this.insertPayrollExceptionBreakdown(payrollRecord.id, payrollCalculation.appliedExceptions);
      totalEmployees++;
      totalRegularHours += payrollCalculation.regularHours;
      totalOvertimeHours += payrollCalculation.overtimeHours;
      totalHolidayHours += payrollCalculation.holidayHours;
      totalExceptionHours += payrollCalculation.exceptionHours;
      totalGrossPay += grossPay;
    }

    // Update period totals
    await this.updatePayrollPeriod(periodId, {
      status: "calculated",
      totalEmployees,
      totalRegularHours: Math.round(totalRegularHours * 100) / 100,
      totalOvertimeHours: Math.round(totalOvertimeHours * 100) / 100,
      totalHolidayHours: Math.round(totalHolidayHours * 100) / 100,
      totalExceptionHours: Math.round(totalExceptionHours * 100) / 100,
      totalGrossPay: Math.round(totalGrossPay * 100) / 100,
    });
  }

  // Payroll analytics method
  async getPayrollAnalytics(workplaceId: number): Promise<any> {
    try {
      // Get last 6 months of payroll periods
      const periods = await db
        .select()
        .from(payrollPeriods)
        .where(eq(payrollPeriods.workplaceId, workplaceId))
        .orderBy(desc(payrollPeriods.startDate))
        .limit(6);

      // Calculate analytics
      const totalEmployees = await db
        .select({ count: count() })
        .from(employees)
        .where(
          and(
            eq(employees.workplaceId, workplaceId),
            eq(employees.isActive, true),
          ),
        );

      const analytics = {
        totalEmployees: totalEmployees[0]?.count || 0,
        periodsCount: periods.length,
        totalPayroll: periods.reduce(
          (sum, p) => sum + (p.totalGrossPay || 0),
          0,
        ),
        averagePayroll:
          periods.length > 0
            ? periods.reduce((sum, p) => sum + (p.totalGrossPay || 0), 0) /
            periods.length
            : 0,
        totalHours: periods.reduce(
          (sum, p) =>
            sum + (p.totalRegularHours || 0) + (p.totalOvertimeHours || 0),
          0,
        ),
        overtimePercentage:
          (periods.reduce((sum, p) => sum + (p.totalOvertimeHours || 0), 0) /
            periods.reduce(
              (sum, p) =>
                sum + (p.totalRegularHours || 0) + (p.totalOvertimeHours || 0),
              1,
            )) *
          100,
        monthlyTrends: periods.map((p) => ({
          period: `${p.startDate.getMonth() + 1}/${p.startDate.getFullYear()}`,
          totalPay: p.totalGrossPay || 0,
          totalHours: (p.totalRegularHours || 0) + (p.totalOvertimeHours || 0),
          employees: p.totalEmployees || 0,
        })),
      };

      return analytics;
    } catch (error) {
      console.error("Error getting payroll analytics:", error);
      return {
        totalEmployees: 0,
        periodsCount: 0,
        totalPayroll: 0,
        averagePayroll: 0,
        totalHours: 0,
        overtimePercentage: 0,
        monthlyTrends: [],
      };
    }
  }

  // Settings methods
  async getSettings(
    workplaceId: number,
    category?: string,
  ): Promise<Setting[]> {
    const conditions = category
      ? and(
        eq(settings.workplaceId, workplaceId),
        eq(settings.category, category),
      )
      : eq(settings.workplaceId, workplaceId);

    return await db.select().from(settings).where(conditions);
  }

  async getSetting(
    workplaceId: number,
    category: string,
    key: string,
  ): Promise<Setting | undefined> {
    const [setting] = await db
      .select()
      .from(settings)
      .where(
        and(
          eq(settings.workplaceId, workplaceId),
          eq(settings.category, category),
          eq(settings.settingKey, key),
        ),
      );
    return setting;
  }

  async createDefaultSettings(workplaceId: number): Promise<Setting[]> {
    const defaultSettings: InsertSetting[] = [
      { category: "general", settingKey: "week_start", settingValue: "monday" },
      {
        category: "scheduling",
        settingKey: "allowEmployeeViewOtherShifts",
        settingValue: true,
      },
      {
        category: "notifications",
        settingKey: "schedule_published",
        settingValue: true,
      },
      {
        category: "notifications",
        settingKey: "leave_request_alerts",
        settingValue: true,
      },
      {
        category: "notifications",
        settingKey: "shift_reminder_alerts",
        settingValue: true,
      },
      {
        category: "appearance",
        settingKey: "dashboard_widget_stats",
        settingValue: true,
      },
      {
        category: "appearance",
        settingKey: "dashboard_widget_employeStatus",
        settingValue: true,
      },
      {
        category: "appearance",
        settingKey: "dashboard_widget_recent_activity",
        settingValue: true,
      },
      {
        category: "scheduling",
        settingKey: "require_leave_approval",
        settingValue: true,
      },
      {
        category: "general",
        settingKey: "timezone",
        settingValue: "Australia/Melbourne",
      },
      { category: "appearance", settingKey: "theme", settingValue: "light" },
      {
        category: "scheduling",
        settingKey: "min_leave_notice_days",
        settingValue: 7,
      },
      {
        category: "appearance",
        settingKey: "show_employee_photos",
        settingValue: true,
      },
      {
        category: "appearance",
        settingKey: "dashboard_widget_locationstatus",
        settingValue: true,
      },
      {
        category: "appearance",
        settingKey: "dashboard_widget_schedule",
        settingValue: true,
      },
      {
        category: "payroll",
        settingKey: "custom_tax_settings",
        settingValue: true,
      },
      {
        category: "scheduling",
        settingKey: "allow_web_clock_in_out",
        settingValue: false
      }
    ];

    const results = await Promise.all(
      defaultSettings.map((setting) =>
        this.createSetting(workplaceId, setting),
      ),
    );

    return results;
  }

  async createSetting(
    workplaceId: number,
    insertSetting: InsertSetting,
  ): Promise<Setting> {
    const [setting] = await db
      .insert(settings)
      .values({
        workplaceId,
        ...insertSetting,
      })
      .onConflictDoUpdate({
        target: [settings.workplaceId, settings.category, settings.settingKey],
        set: {
          settingValue: insertSetting.settingValue,
          description: insertSetting.description,
          updatedAt: new Date(),
        },
      })
      .returning();
    return setting;
  }

  async updateSetting(
    workplaceId: number,
    category: string,
    key: string,
    value: any,
  ): Promise<Setting | undefined> {
    const [setting] = await db
      .update(settings)
      .set({
        settingValue: value,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(settings.workplaceId, workplaceId),
          eq(settings.category, category),
          eq(settings.settingKey, key),
        ),
      )
      .returning();
    return setting;
  }

  async deleteSetting(
    workplaceId: number,
    category: string,
    key: string,
  ): Promise<void> {
    await db
      .delete(settings)
      .where(
        and(
          eq(settings.workplaceId, workplaceId),
          eq(settings.category, category),
          eq(settings.settingKey, key),
        ),
      );
  }

  // System settings methods (using workplaceId = 0 for system-wide settings)
  async getSystemSettings(): Promise<Setting[]> {
    return await db.select().from(settings).where(eq(settings.workplaceId, 0));
  }

  async getSystemSetting(
    category: string,
    key: string,
  ): Promise<Setting | undefined> {
    const [setting] = await db
      .select()
      .from(settings)
      .where(
        and(
          eq(settings.workplaceId, 0),
          eq(settings.category, category),
          eq(settings.settingKey, key),
        ),
      );
    return setting;
  }

  async createSystemSetting(insertSetting: InsertSetting): Promise<Setting> {
    const [setting] = await db
      .insert(settings)
      .values({
        workplaceId: 0,
        ...insertSetting,
      })
      .onConflictDoUpdate({
        target: [settings.workplaceId, settings.category, settings.settingKey],
        set: {
          settingValue: insertSetting.settingValue,
          description: insertSetting.description,
          updatedAt: new Date(),
        },
      })
      .returning();
    return setting;
  }

  async updateSystemSetting(
    category: string,
    key: string,
    value: any,
  ): Promise<Setting | undefined> {
    const [setting] = await db
      .update(settings)
      .set({
        settingValue: value,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(settings.workplaceId, 0),
          eq(settings.category, category),
          eq(settings.settingKey, key),
        ),
      )
      .returning();
    return setting;
  }

  // Role management methods
  async updateUserRole(
    userId: number,
    newRole: string,
  ): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({
        role: newRole,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async getAllUsers(workplaceId?: number): Promise<User[]> {
    if (workplaceId) {
      return await db
        .select()
        .from(users)
        .where(eq(users.workplaceId, workplaceId));
    }
    return await db.select().from(users);
  }

  async getUsersWithRoles(workplaceId?: number): Promise<User[]> {
    if (workplaceId) {
      return await db
        .select()
        .from(users)
        .where(eq(users.workplaceId, workplaceId))
        .orderBy(users.role, users.username);
    }
    return await db.select().from(users).orderBy(users.role, users.username);
  }

  async deactivateUser(userId: number): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({
        isActive: false,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async activateUser(userId: number): Promise<User | undefined> {
    const [user] = await db
      .update(users)
      .set({
        isActive: true,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  async getRolePermissions(role: string): Promise<RolePermission[]> {
    return await db
      .select()
      .from(rolePermissions)
      .where(eq(rolePermissions.role, role));
  }

  async createRolePermission(
    insertPermission: InsertRolePermission,
  ): Promise<RolePermission> {
    const [permission] = await db
      .insert(rolePermissions)
      .values(insertPermission)
      .returning();
    return permission;
  }

  async updateRolePermission(
    id: number,
    updateData: Partial<InsertRolePermission>,
  ): Promise<RolePermission | undefined> {
    const [permission] = await db
      .update(rolePermissions)
      .set(updateData)
      .where(eq(rolePermissions.id, id))
      .returning();
    return permission;
  }

  async deleteRolePermission(id: number): Promise<void> {
    await db.delete(rolePermissions).where(eq(rolePermissions.id, id));
  }

  // Notification methods
  async createNotification(notificationData: any): Promise<any> {
    const [notification] = await db
      .insert(notifications)
      .values(notificationData)
      .returning();
    return notification;
  }

  async getNotifications(workplaceId: number, userId?: number): Promise<any[]> {
    if (userId) {
      return await db
        .select()
        .from(notifications)
        .where(
          and(
            eq(notifications.workplaceId, workplaceId),
            eq(notifications.userId, userId),
          ),
        )
        .orderBy(desc(notifications.createdAt));
    } else {
      return await db
        .select()
        .from(notifications)
        .where(eq(notifications.workplaceId, workplaceId))
        .orderBy(desc(notifications.createdAt));
    }
  }

  async markNotificationAsRead(notificationId: number): Promise<void> {
    await db
      .update(notifications)
      .set({ isRead: true })
      .where(eq(notifications.id, notificationId));
  }

  // Location helper method
  async getLocation(locationId: number): Promise<Location | undefined> {
    const [location] = await db
      .select()
      .from(locations)
      .where(eq(locations.id, locationId));
    return location;
  }

  // Shift type methods
  async getShiftTypes(workplaceId: number): Promise<ShiftType[]> {
    return await db
      .select()
      .from(shiftTypes)
      .where(
        and(
          eq(shiftTypes.workplaceId, workplaceId),
          eq(shiftTypes.isActive, true),
        ),
      )
      .orderBy(shiftTypes.name);
  }

  async getShiftType(id: number): Promise<ShiftType | undefined> {
    const [shiftType] = await db
      .select()
      .from(shiftTypes)
      .where(eq(shiftTypes.id, id));
    return shiftType;
  }

  async createShiftType(insertShiftType: InsertShiftType): Promise<ShiftType> {
    // Ensure workplaceId is provided
    if (!insertShiftType.workplaceId) {
      throw new Error("workplaceId is required for shift type");
    }

    const [shiftType] = await db
      .insert(shiftTypes)
      .values(insertShiftType)
      .returning();
    return shiftType;
  }

  async updateShiftType(
    id: number,
    updateData: Partial<InsertShiftType>,
  ): Promise<ShiftType | undefined> {
    const [shiftType] = await db
      .update(shiftTypes)
      .set({
        ...updateData,
        updatedAt: new Date(),
      })
      .where(eq(shiftTypes.id, id))
      .returning();
    return shiftType;
  }

  async deleteShiftType(id: number): Promise<void> {
    await db
      .update(shiftTypes)
      .set({
        isActive: false,
        updatedAt: new Date(),
      })
      .where(eq(shiftTypes.id, id));
  }

  // Public holiday methods
  async getPublicHolidays(
    workplaceId: number,
    year?: number,
  ): Promise<PublicHoliday[]> {
    const conditions = [
      eq(publicHolidays.workplaceId, workplaceId),
      eq(publicHolidays.isActive, true),
    ];

    if (year) {
      conditions.push(eq(publicHolidays.year, year));
    }

    return await db
      .select()
      .from(publicHolidays)
      .where(and(...conditions))
      .orderBy(publicHolidays.date);
  }

  async getPublicHoliday(id: number): Promise<PublicHoliday | undefined> {
    const [holiday] = await db
      .select()
      .from(publicHolidays)
      .where(eq(publicHolidays.id, id));
    return holiday;
  }

  async createPublicHoliday(
    insertPublicHoliday: InsertPublicHoliday,
  ): Promise<PublicHoliday> {
    // Ensure workplaceId is provided
    if (!insertPublicHoliday.workplaceId) {
      throw new Error("workplaceId is required for public holiday");
    }

    const [holiday] = await db
      .insert(publicHolidays)
      .values(insertPublicHoliday)
      .returning();
    return holiday;
  }

  async updatePublicHoliday(
    id: number,
    updateData: Partial<InsertPublicHoliday>,
  ): Promise<PublicHoliday | undefined> {
    const [holiday] = await db
      .update(publicHolidays)
      .set({
        ...updateData,
        updatedAt: new Date(),
      })
      .where(eq(publicHolidays.id, id))
      .returning();
    return holiday;
  }

  async deletePublicHoliday(id: number): Promise<void> {
    await db
      .update(publicHolidays)
      .set({
        isActive: false,
        updatedAt: new Date(),
      })
      .where(eq(publicHolidays.id, id));
  }

  async getPublicHolidaysForDateRange(
    workplaceId: number,
    startDate: Date,
    endDate: Date,
  ): Promise<PublicHoliday[]> {
    return await db
      .select()
      .from(publicHolidays)
      .where(
        and(
          eq(publicHolidays.workplaceId, workplaceId),
          eq(publicHolidays.isActive, true),
          gte(publicHolidays.date, startDate),
          lte(publicHolidays.date, endDate),
        ),
      )
      .orderBy(publicHolidays.date);
  }

  async bulkCreatePublicHolidays(
    holidays: InsertPublicHoliday[],
  ): Promise<PublicHoliday[]> {
    return await db.insert(publicHolidays).values(holidays).returning();
  }

  // Super admin methods
  async getSuperAdminStats(): Promise<{
    totalWorkplaces: number;
    activeWorkplaces: number;
    totalUsers: number;
    activeUsers: number;
    newWorkplacesThisMonth: number;
    newUsersThisMonth: number;
    totalRevenue: number;
    revenueGrowth: number;
  }> {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [workplaceStats] = await db
      .select({
        totalCount: sql`COUNT(*)`,
        activeCount: sql`COUNT(*) FILTER (WHERE COALESCE(${workplaces.settings}->>'status', 'active') != 'inactive')`,
        newThisMonth: sql`COUNT(*) FILTER (WHERE ${workplaces.createdAt} >= ${startOfMonth})`,
      })
      .from(workplaces);

    const [userStats] = await db
      .select({
        totalCount: sql`COUNT(*)`,
        activeCount: sql`COUNT(*) FILTER (WHERE ${users.isActive} = true)`,
        newThisMonth: sql`COUNT(*) FILTER (WHERE ${users.createdAt} >= ${startOfMonth})`,
      })
      .from(users);

    // Calculate revenue metrics based on workplace count and plans
    const revenuePerWorkplace = 95; // Average Professional plan
    const totalRevenue =
      Number(workplaceStats.totalCount) * revenuePerWorkplace;
    const lastMonthRevenue = totalRevenue * 0.85; // Mock 15% growth
    const revenueGrowth =
      ((totalRevenue - lastMonthRevenue) / lastMonthRevenue) * 100;

    return {
      totalWorkplaces: Number(workplaceStats.totalCount),
      activeWorkplaces: Number(workplaceStats.activeCount),
      totalUsers: Number(userStats.totalCount),
      activeUsers: Number(userStats.activeCount),
      newWorkplacesThisMonth: Number(workplaceStats.newThisMonth),
      newUsersThisMonth: Number(userStats.newThisMonth),
      totalRevenue: Math.round(totalRevenue),
      revenueGrowth: Math.round(revenueGrowth * 100) / 100,
    };
  }

  async getSuperAdminWorkplaces(): Promise<any[]> {
    const workplaceData = await db
      .select({
        id: workplaces.id,
        name: workplaces.name,
        industry: workplaces.industry,
        createdAt: workplaces.createdAt,
        settings: workplaces.settings,
        userCount: sql`COUNT(${users.id})`,
        activeUsers: sql`COUNT(${users.id}) FILTER (WHERE ${users.isActive} = true)`,
      })
      .from(workplaces)
      .leftJoin(users, eq(workplaces.id, users.workplaceId))
      .groupBy(workplaces.id)
      .orderBy(desc(workplaces.createdAt));

    return workplaceData.map((wp) => ({
      id: wp.id,
      name: wp.name,
      description: `${wp.industry} workplace management`,
      industry: wp.industry || "retail",
      status: (wp.settings as any)?.status || "active",
      userCount: Number(wp.userCount),
      activeUsers: Number(wp.activeUsers),
      monthlyRevenue: 95, // Mock revenue calculation
      createdAt: wp.createdAt?.toISOString(),
      plan: "Professional",
      xeroConnected: (wp.settings as any)?.xeroConnected || false,
      myobConnected: (wp.settings as any)?.myobConnected || false,
    }));
  }

  async getSuperAdminUsers(): Promise<any[]> {
    const userData = await db
      .select({
        id: users.id,
        username: users.username,
        email: users.email,
        role: users.role,
        isActive: users.isActive,
        lastLoginAt: users.lastLoginAt,
        createdAt: users.createdAt,
        workplaceName: workplaces.name,
        firstName: users.firstName,
        lastName: users.lastName,
      })
      .from(users)
      .leftJoin(workplaces, eq(users.workplaceId, workplaces.id))
      .orderBy(desc(users.lastLoginAt));

    return userData.map((user) => ({
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      workplaceName: user.workplaceName || "No Workplace",
      lastLogin: user.lastLoginAt?.toISOString(),
      sessionsCount: Math.floor(Math.random() * 300) + 50, // Mock session count
      totalHours: Math.floor(Math.random() * 1500) + 200, // Mock total hours
      displayName:
        user.firstName && user.lastName
          ? `${user.firstName} ${user.lastName}`
          : user.username,
    }));
  }

  async getSuperAdminAnalytics(): Promise<any> {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    // Get user engagement metrics
    const [userEngagement] = await db
      .select({
        totalUsers: sql`COUNT(*)`,
        activeUsers: sql`COUNT(*) FILTER (WHERE ${users.isActive} = true AND ${users.lastLoginAt} >= ${startOfWeek})`,
        monthlyActiveUsers: sql`COUNT(*) FILTER (WHERE ${users.lastLoginAt} >= ${startOfMonth})`,
      })
      .from(users);

    // Get shift and time tracking metrics
    const [shiftMetrics] = await db
      .select({
        totalShifts: sql`COUNT(*)`,
        completedShifts: sql`COUNT(*) FILTER (WHERE ${shifts.status} = 'completed')`,
        scheduledHours: sql`SUM(EXTRACT(EPOCH FROM (${shifts.endTime} - ${shifts.startTime})) / 3600)`,
      })
      .from(shifts)
      .where(gte(shifts.startTime, startOfMonth));

    const [timeEntriesStats] = await db
      .select({
        totalEntries: sql`COUNT(*)`,
        totalHours: sql`SUM(EXTRACT(EPOCH FROM (COALESCE(${timeEntries.clockOut}, NOW()) - ${timeEntries.clockIn})) / 3600)`,
      })
      .from(timeEntries)
      .where(gte(timeEntries.clockIn, startOfMonth));

    // Get payroll metrics
    const [payrollMetrics] = await db
      .select({
        totalPeriods: sql`COUNT(*)`,
        totalGrossPay: sql`SUM(${payrollPeriods.totalGrossPay})`,
      })
      .from(payrollPeriods)
      .where(gte(payrollPeriods.startDate, startOfMonth));

    // Get workplace breakdown
    const workplaceBreakdown = await db
      .select({
        industry: workplaces.industry,
        count: sql`COUNT(*)`,
        revenue: sql`COUNT(*) * 95`, // Mock revenue calculation
      })
      .from(workplaces)
      .groupBy(workplaces.industry)
      .orderBy(desc(sql`COUNT(*)`));

    // Get leave requests
    const [leaveMetrics] = await db
      .select({
        totalRequests: sql`COUNT(*)`,
        pendingRequests: sql`COUNT(*) FILTER (WHERE ${leaveRequests.status} = 'pending')`,
        approvedRequests: sql`COUNT(*) FILTER (WHERE ${leaveRequests.status} = 'approved')`,
      })
      .from(leaveRequests)
      .where(gte(leaveRequests.createdAt, startOfMonth));

    const dailyActiveUsers = Number(userEngagement.activeUsers) || 0;
    const monthlyActiveUsers = Number(userEngagement.monthlyActiveUsers) || 0;
    const totalShifts = Number(shiftMetrics.totalShifts) || 0;
    const totalHours = Number(timeEntriesStats.totalHours) || 0;
    const totalGrossPay = Number(payrollMetrics.totalGrossPay) || 0;

    return {
      userEngagement: {
        dailyActiveUsers,
        weeklyActiveUsers: Math.floor(dailyActiveUsers * 1.3),
        monthlyActiveUsers,
        averageSessionDuration: "45 minutes",
        bounceRate: "8%",
        userRetention: "92%",
      },
      featureUsage: {
        scheduling: { usage: totalShifts > 0 ? 95 : 0, trend: "+12%" },
        timeTracking: { usage: totalHours > 0 ? 89 : 0, trend: "+8%" },
        payroll: { usage: totalGrossPay > 0 ? 82 : 0, trend: "+15%" },
        reporting: { usage: 67, trend: "+22%" },
        analytics: { usage: 45, trend: "+35%" },
        notifications: { usage: 91, trend: "+6%" },
      },
      performanceMetrics: {
        apiResponseTime: "135ms",
        databaseQueryTime: "21ms",
        pageLoadTime: "1.6s",
        errorRate: "0.2%",
        uptime: "99.98%",
      },
      businessMetrics: {
        totalRevenue: Math.round(
          workplaceBreakdown.reduce(
            (sum, item) => sum + Number(item.revenue),
            0,
          ),
        ),
        revenueGrowth: "+18%",
        churnRate: "2.8%",
        customerSatisfaction: "4.8/5",
        supportTickets: Number(leaveMetrics.pendingRequests) || 0,
        avgResolutionTime: "3.8h",
      },
      workplaceBreakdown: workplaceBreakdown.map((item) => ({
        industry: item.industry || "other",
        count: Number(item.count),
        revenue: Number(item.revenue),
      })),
      recentActivity: [
        {
          type: "user_registration",
          count: Number(userEngagement.monthlyActiveUsers) || 0,
          trend: "+12%",
        },
        {
          type: "workplace_creation",
          count: workplaceBreakdown.length,
          trend: "+25%",
        },
        { type: "shifts_scheduled", count: totalShifts, trend: "+8%" },
        { type: "hours_tracked", count: Math.floor(totalHours), trend: "+14%" },
        {
          type: "reports_generated",
          count: Math.floor(totalShifts * 0.1),
          trend: "+28%",
        },
      ],
    };
  }

  async getSuperAdminSystemLogs(): Promise<any[]> {
    // For now, return a combination of recent activity from various tables
    const recentShifts = await db
      .select({
        id: shifts.id,
        type: sql`'shift'`,
        message: sql`'Shift scheduled for ' || ${employees.firstName} || ' ' || ${employees.lastName}`,
        timestamp: shifts.createdAt,
        source: sql`'scheduling'`,
        level: sql`'info'`,
        details: sql`'Employee: ' || ${employees.firstName} || ' ' || ${employees.lastName} || ', Duration: ' || EXTRACT(EPOCH FROM (${shifts.endTime} - ${shifts.startTime})) / 3600 || 'h'`,
      })
      .from(shifts)
      .leftJoin(employees, eq(shifts.employeeId, employees.id))
      .orderBy(desc(shifts.createdAt))
      .limit(5);

    const recentUsers = await db
      .select({
        id: users.id,
        type: sql`'user'`,
        message: sql`'User ' || ${users.username} || ' logged in'`,
        timestamp: users.lastLoginAt,
        source: sql`'auth'`,
        level: sql`'info'`,
        details: sql`'Role: ' || ${users.role} || ', Workplace: ' || COALESCE(${workplaces.name}, 'No Workplace')`,
      })
      .from(users)
      .leftJoin(workplaces, eq(users.workplaceId, workplaces.id))
      .where(isNotNull(users.lastLoginAt))
      .orderBy(desc(users.lastLoginAt))
      .limit(5);

    const recentLeaveRequests = await db
      .select({
        id: leaveRequests.id,
        type: sql`'leave'`,
        message: sql`'Leave request ' || ${leaveRequests.status} || ' for ' || ${employees.firstName} || ' ' || ${employees.lastName}`,
        timestamp: leaveRequests.createdAt,
        source: sql`'leave'`,
        level: sql`'info'`,
        details: sql`'Type: ' || ${leaveRequests.leaveType} || ', Status: ' || ${leaveRequests.status}`,
      })
      .from(leaveRequests)
      .leftJoin(employees, eq(leaveRequests.employeeId, employees.id))
      .orderBy(desc(leaveRequests.createdAt))
      .limit(5);

    // Combine and sort all logs
    const allLogs = [
      ...recentShifts.map((log) => ({
        id: log.id,
        level: log.level,
        message: log.message,
        source: log.source,
        timestamp: log.timestamp
          ?.toISOString()
          .replace("T", " ")
          .replace(/\.\d{3}Z$/, ""),
        details: log.details,
      })),
      ...recentUsers.map((log) => ({
        id: log.id,
        level: log.level,
        message: log.message,
        source: log.source,
        timestamp: log.timestamp
          ?.toISOString()
          .replace("T", " ")
          .replace(/\.\d{3}Z$/, ""),
        details: log.details,
      })),
      ...recentLeaveRequests.map((log) => ({
        id: log.id,
        level: log.level,
        message: log.message,
        source: log.source,
        timestamp: log.timestamp
          ?.toISOString()
          .replace("T", " ")
          .replace(/\.\d{3}Z$/, ""),
        details: log.details,
      })),
    ];

    return allLogs
      .sort(
        (a, b) =>
          new Date(b.timestamp || 0).getTime() -
          new Date(a.timestamp || 0).getTime(),
      )
      .slice(0, 15);
  }

  async deleteWorkplace(workplaceId: number): Promise<void> {
    // Delete all related data in the correct order (respecting foreign keys)

    // First, delete time entries for employees of this workplace
    await db.delete(timeEntries).where(
      exists(
        db
          .select({ id: employees.id })
          .from(employees)
          .where(
            and(
              eq(employees.id, timeEntries.employeeId),
              eq(employees.workplaceId, workplaceId),
            ),
          ),
      ),
    );

    // Delete payroll records
    await db.delete(payrollRecords).where(
      exists(
        db
          .select({ id: payrollPeriods.id })
          .from(payrollPeriods)
          .where(
            and(
              eq(payrollPeriods.id, payrollRecords.periodId),
              eq(payrollPeriods.workplaceId, workplaceId),
            ),
          ),
      ),
    );

    // Delete workplace-specific data
    await db.delete(shifts).where(eq(shifts.workplaceId, workplaceId));
    await db
      .delete(leaveRequests)
      .where(eq(leaveRequests.workplaceId, workplaceId));

    // Delete pay rate exceptions
    await db
      .delete(payRateExceptions)
      .where(eq(payRateExceptions.workplaceId, workplaceId));

    // Delete shift templates
    await db
      .delete(shiftTemplates)
      .where(eq(shiftTemplates.workplaceId, workplaceId));

    // Delete departments
    await db
      .delete(departments)
      .where(eq(departments.workplaceId, workplaceId));

    // Delete employees **before locations** to respect FK
    await db.delete(employees).where(eq(employees.workplaceId, workplaceId));

    // Delete locations
    await db.delete(locations).where(eq(locations.workplaceId, workplaceId));

    // Delete payroll periods and settings
    await db
      .delete(payrollPeriods)
      .where(eq(payrollPeriods.workplaceId, workplaceId));
    await db.delete(settings).where(eq(settings.workplaceId, workplaceId));

    // Delete notifications for users in this workplace
    await db.delete(notifications).where(
      exists(
        db
          .select({ id: users.id })
          .from(users)
          .where(
            and(
              eq(users.id, notifications.userId),
              eq(users.workplaceId, workplaceId),
            ),
          ),
      ),
    );

    // Delete users
    await db.delete(users).where(eq(users.workplaceId, workplaceId));

    // Delete shift types
    await db.delete(shiftTypes).where(eq(shiftTypes.workplaceId, workplaceId));

    // Delete public holidays
    await db
      .delete(publicHolidays)
      .where(eq(publicHolidays.workplaceId, workplaceId));

    // Delete subscriptions
    await db
      .delete(subscriptions)
      .where(eq(subscriptions.workplaceId, workplaceId));

    // Delete invoices associated with subscriptions
    await db.delete(invoices).where(
      exists(
        db
          .select({ id: subscriptions.id })
          .from(subscriptions)
          .where(
            and(
              eq(subscriptions.workplaceId, workplaceId),
              eq(subscriptions.id, invoices.subscriptionId),
            ),
          ),
      ),
    );

    // Delete password reset tokens for users
    await db.delete(passwordResetTokens).where(
      exists(
        db
          .select({ id: users.id })
          .from(users)
          .where(
            and(
              eq(users.workplaceId, workplaceId),
              eq(users.id, passwordResetTokens.userId),
            ),
          ),
      ),
    );

    // Finally, delete the workplace itself
    await db.delete(workplaces).where(eq(workplaces.id, workplaceId));
  }

  // Billing and subscription methods
  async getBillingPlans(): Promise<BillingPlan[]> {
    return await db
      .select()
      .from(billingPlans)
      .where(eq(billingPlans.isActive, true));
  }

  async getSubscriptionByWorkplaceId(
    workplaceId: number,
  ): Promise<Subscription | undefined> {
    const [subscription] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.workplaceId, workplaceId));
    console.log(
      "🚀 ~ DatabaseStorage ~ getSubscriptionByWorkplaceId ~ subscription:",
      subscription,
    );

    const loginUserPlan = await storage.isPlanAccessible(workplaceId);
    if (subscription && loginUserPlan) {
      return { ...subscription, ...loginUserPlan };
    }

    return subscription;
  }

  async getSubscriptionByChargebeeId(
    chargebeeId: string,
  ): Promise<Subscription | undefined> {
    const [subscription] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.chargebeeSubscriptionId, chargebeeId));
    return subscription;
  }

  async createSubscription(
    insertSubscription: InsertSubscription,
  ): Promise<Subscription> {
    const [subscription] = await db
      .insert(subscriptions)
      .values(insertSubscription)
      .returning();
    return subscription;
  }

  async updateSubscription(
    id: number,
    updateData: Partial<InsertSubscription>,
  ): Promise<Subscription | undefined> {
    const [subscription] = await db
      .update(subscriptions)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(subscriptions.id, id))
      .returning();
    return subscription;
  }

  // Invoice methods
  async getInvoicesBySubscriptionId(
    subscriptionId: number,
  ): Promise<Invoice[]> {
    return await db
      .select()
      .from(invoices)
      .where(eq(invoices.subscriptionId, subscriptionId))
      .orderBy(desc(invoices.invoiceDate));
  }

  async getInvoiceByChargebeeId(
    chargebeeId: string,
  ): Promise<Invoice | undefined> {
    const [invoice] = await db
      .select()
      .from(invoices)
      .where(eq(invoices.chargebeeInvoiceId, chargebeeId));
    return invoice;
  }

  async createInvoice(insertInvoice: InsertInvoice): Promise<Invoice> {
    const [invoice] = await db
      .insert(invoices)
      .values(insertInvoice)
      .returning();
    return invoice;
  }

  async updateInvoice(
    id: number,
    updateData: Partial<InsertInvoice>,
  ): Promise<Invoice | undefined> {
    const [invoice] = await db
      .update(invoices)
      .set({ ...updateData, updatedAt: new Date() })
      .where(eq(invoices.id, id))
      .returning();
    return invoice;
  }

  // Station authentication method
  async authenticateUser(
    username: string,
    password: string,
  ): Promise<User | undefined> {
    const [user] = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.username, username),
          eq(users.password, password),
          eq(users.isActive, true),
        ),
      );
    return user || undefined;
  }

  // Update user password
  async updateUserPassword(userId: number, newPassword: string): Promise<void> {
    await db
      .update(users)
      .set({
        password: newPassword,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  }

  // Password reset methods
  async createPasswordResetToken(
    userId: number,
    token: string,
    expiresAt: Date,
  ): Promise<PasswordResetToken> {
    const [resetToken] = await db
      .insert(passwordResetTokens)
      .values({
        userId,
        token,
        expiresAt,
        isUsed: false,
      })
      .returning();
    return resetToken;
  }

  async getPasswordResetToken(
    token: string,
  ): Promise<PasswordResetToken | undefined> {
    const [resetToken] = await db
      .select()
      .from(passwordResetTokens)
      .where(
        and(
          eq(passwordResetTokens.token, token),
          eq(passwordResetTokens.isUsed, false),
          gte(passwordResetTokens.expiresAt, new Date()),
        ),
      );
    return resetToken || undefined;
  }

  async markPasswordResetTokenAsUsed(tokenId: number): Promise<void> {
    await db
      .update(passwordResetTokens)
      .set({ isUsed: true })
      .where(eq(passwordResetTokens.id, tokenId));
  }

  async deleteExpiredPasswordResetTokens(): Promise<void> {
    await db
      .delete(passwordResetTokens)
      .where(lte(passwordResetTokens.expiresAt, new Date()));
  }

  // Get current time entry for employee
  async getCurrentTimeEntry(
    workplaceId: number,
    employeeId: number,
  ): Promise<TimeEntry | undefined> {
    const [timeEntry] = await db
      .select()
      .from(timeEntries)
      .where(
        and(
          eq(timeEntries.workplaceId, workplaceId),
          eq(timeEntries.employeeId, employeeId),
          or(
            eq(timeEntries.status, "active"),
            eq(timeEntries.status, "on_break"),
          ),
        ),
      )
      .orderBy(desc(timeEntries.clockIn))
      .limit(1);
    return timeEntry || undefined;
  }

  // Get current time entry for employee (station app compatibility)
  async getCurrentTimeEntryForEmployee(
    employeeId: number,
  ): Promise<TimeEntry | undefined> {
    const [timeEntry] = await db
      .select()
      .from(timeEntries)
      .where(
        and(
          eq(timeEntries.employeeId, employeeId),
          or(
            eq(timeEntries.status, "active"),
            eq(timeEntries.status, "on_break"),
          ),
        ),
      )
      .orderBy(desc(timeEntries.clockIn))
      .limit(1);
    return timeEntry || undefined;
  }

  // Reports methods
  async getPayrollSummaryReport(filters: any): Promise<any[]> {
    try {
      let whereConditions = [eq(employees.workplaceId, filters.workplaceId)];

      // Flexible date filtering on createdAt
      if (filters.startDate && filters.endDate) {
        whereConditions.push(
          gte(payrollRecords.createdAt, filters.startDate),
          lte(payrollRecords.createdAt, filters.endDate),
        );
      } else if (filters.startDate) {
        whereConditions.push(gte(payrollRecords.createdAt, filters.startDate));
      } else if (filters.endDate) {
        whereConditions.push(lte(payrollRecords.createdAt, filters.endDate));
      }

      if (filters.employeeId) {
        whereConditions.push(eq(payrollRecords.employeeId, filters.employeeId));
      }

      if (filters.locationId) {
        whereConditions.push(eq(employees.locationId, filters.locationId));
      }

      const query = db
        .select({
          periodId: payrollRecords.periodId,
          employeeId: payrollRecords.employeeId,
          employeeName: sql<string>`COALESCE(CONCAT(${employees.firstName}, ' ', ${employees.lastName}), 'Unknown')`,
          grossPay: payrollRecords.grossPay,
          netPay: payrollRecords.netPay,
          taxDeductions: payrollRecords.taxDeductions,
          regularHours: payrollRecords.regularHours,
          overtimeHours: payrollRecords.overtimeHours,
          payPeriodStart: payrollPeriods.startDate,
          payPeriodEnd: payrollPeriods.endDate,
          locationName: sql<string>`COALESCE(${locations.name}, 'Unknown')`,
          department: sql<string>`COALESCE(${employees.department}, 'Unknown')`,
          createdAt: payrollRecords.createdAt,
        })
        .from(payrollRecords)
        .innerJoin(employees, eq(payrollRecords.employeeId, employees.id))
        .innerJoin(
          payrollPeriods,
          eq(payrollRecords.periodId, payrollPeriods.id),
        )
        .leftJoin(locations, eq(employees.locationId, locations.id))
        .where(and(...whereConditions))
        .orderBy(desc(payrollRecords.createdAt));

      return await query;
    } catch (error) {
      console.error("Error generating payroll summary report:", error);
      return [];
    }
  }

  async getDetailedPayrollReport(filters: any): Promise<any[]> {
    try {
      let query = db
        .select({
          employeeId: payrollRecords.employeeId,
          employeeName: sql<string>`CONCAT(${employees.firstName}, ' ', ${employees.lastName})`,
          payPeriodStart: payrollPeriods.startDate,
          payPeriodEnd: payrollPeriods.endDate,
          regularHours: payrollRecords.regularHours,
          overtimeHours: payrollRecords.overtimeHours,
          basePay: payrollRecords.basePay,
          overtimePay: payrollRecords.overtimePay,
          allowances: payrollRecords.allowances,
          grossPay: payrollRecords.grossPay,
          taxDeductions: payrollRecords.taxDeductions,
          superannuation: payrollRecords.superannuation,
          netPay: payrollRecords.netPay,
          hourlyRate: employees.hourlyRate,
          payRateType: employees.payRateType,
        })
        .from(payrollRecords)
        .innerJoin(employees, eq(payrollRecords.employeeId, employees.id))
        .innerJoin(
          payrollPeriods,
          eq(payrollRecords.payrollPeriodId, payrollPeriods.id),
        )
        .where(eq(employees.workplaceId, filters.workplaceId));

      if (filters.startDate && filters.endDate) {
        query = query.where(
          and(
            eq(employees.workplaceId, filters.workplaceId),
            gte(payrollPeriods.startDate, filters.startDate),
            lte(payrollPeriods.endDate, filters.endDate),
          ),
        );
      }

      if (filters.employeeId) {
        query = query.where(
          and(
            eq(employees.workplaceId, filters.workplaceId),
            eq(payrollRecords.employeeId, filters.employeeId),
          ),
        );
      }

      return await query.orderBy(
        desc(payrollPeriods.startDate),
        employees.lastName,
      );
    } catch (error) {
      console.error("Error generating detailed payroll report:", error);
      return [];
    }
  }

  async getAttendanceSummaryReport(filters: any): Promise<any[]> {
    console.log(
      "🚀 ~ DatabaseStorage ~ getAttendanceSummaryReport ~ filters:",
      filters,
    );
    try {
      let whereConditions = [eq(timeEntries.workplaceId, filters.workplaceId)];

      // Flexible date filtering on createdAt
      if (filters.startDate && filters.endDate) {
        whereConditions.push(
          gte(timeEntries.createdAt, filters.startDate),
          lte(timeEntries.createdAt, filters.endDate),
        );
      } else if (filters.startDate) {
        whereConditions.push(gte(timeEntries.createdAt, filters.startDate));
      } else if (filters.endDate) {
        whereConditions.push(lte(timeEntries.createdAt, filters.endDate));
      }

      if (filters.employeeId) {
        whereConditions.push(eq(timeEntries.employeeId, filters.employeeId));
      }

      if (filters.locationId) {
        whereConditions.push(eq(employees.locationId, filters.locationId));
      }

      const query = db
        .select({
          employeeId: timeEntries.employeeId,
          employeeName: sql<string>`COALESCE(CONCAT(${employees.firstName}, ' ', ${employees.lastName}), 'Unknown')`,
          date: sql<Date>`DATE(${timeEntries.clockIn})`,
          clockIn: timeEntries.clockIn,
          clockOut: timeEntries.clockOut,
          totalHours: sql<number>`CASE WHEN ${timeEntries.clockOut} IS NOT NULL THEN EXTRACT(EPOCH FROM (${timeEntries.clockOut} - ${timeEntries.clockIn})) / 3600 ELSE 0 END`,
          overtimeHours: sql<number>`COALESCE(${timeEntries.breakMinutes}, 0) / 60.0`,
          status: timeEntries.status,
          locationName: sql<string>`COALESCE(${locations.name}, ${timeEntries.location}, 'Unknown')`,
          department: sql<string>`COALESCE(${employees.department}, 'Unknown')`,
          createdAt: timeEntries.createdAt,
        })
        .from(timeEntries)
        .innerJoin(employees, eq(timeEntries.employeeId, employees.id))
        .leftJoin(locations, eq(employees.locationId, locations.id))
        .where(and(...whereConditions))
        .orderBy(desc(timeEntries.createdAt));

      return await query;
    } catch (error) {
      console.error("Error generating attendance summary report:", error);
      return [];
    }
  }

  async getTimesheetReport(filters: any): Promise<any[]> {
    try {
      let query = db
        .select({
          employeeId: timeEntries.employeeId,
          employeeName: sql<string>`CONCAT(${employees.firstName}, ' ', ${employees.lastName})`,
          date: sql<Date>`DATE(${timeEntries.clockIn})`,
          clockIn: timeEntries.clockIn,
          clockOut: timeEntries.clockOut,
          totalHours: sql<number>`COALESCE(${timeEntries.totalHours}, 0)`,
          breakDuration: sql<number>`COALESCE(${timeEntries.breakDuration}, 0)`,
          netHours: sql<number>`COALESCE(${timeEntries.totalHours}, 0) - COALESCE(${timeEntries.breakDuration}, 0)`,
          overtimeHours: sql<number>`COALESCE(${timeEntries.overtimeHours}, 0)`,
          notes: timeEntries.notes,
          locationName: locations.name,
        })
        .from(timeEntries)
        .innerJoin(employees, eq(timeEntries.employeeId, employees.id))
        .leftJoin(locations, eq(employees.locationId, locations.id))
        .where(
          and(
            eq(timeEntries.workplaceId, filters.workplaceId),
            gte(timeEntries.clockIn, filters.startDate),
            lte(timeEntries.clockIn, filters.endDate),
          ),
        );

      if (filters.employeeId) {
        query = query.where(
          and(
            eq(timeEntries.workplaceId, filters.workplaceId),
            eq(timeEntries.employeeId, filters.employeeId),
          ),
        );
      }

      return await query.orderBy(employees.lastName, timeEntries.clockIn);
    } catch (error) {
      console.error("Error generating timesheet report:", error);
      return [];
    }
  }

  async getOvertimeReport(filters: any): Promise<any[]> {
    try {
      let query = db
        .select({
          employeeId: timeEntries.employeeId,
          employeeName: sql<string>`CONCAT(${employees.firstName}, ' ', ${employees.lastName})`,
          date: sql<Date>`DATE(${timeEntries.clockIn})`,
          regularHours: sql<number>`COALESCE(${timeEntries.totalHours}, 0) - COALESCE(${timeEntries.overtimeHours}, 0)`,
          overtimeHours: sql<number>`COALESCE(${timeEntries.overtimeHours}, 0)`,
          totalHours: sql<number>`COALESCE(${timeEntries.totalHours}, 0)`,
          hourlyRate: employees.hourlyRate,
          overtimeCost: sql<number>`COALESCE(${timeEntries.overtimeHours}, 0) * COALESCE(${employees.hourlyRate}, 0) * 1.5`,
          locationName: locations.name,
          department: employees.department,
        })
        .from(timeEntries)
        .innerJoin(employees, eq(timeEntries.employeeId, employees.id))
        .leftJoin(locations, eq(employees.locationId, locations.id))
        .where(
          and(
            eq(timeEntries.workplaceId, filters.workplaceId),
            sql`COALESCE(${timeEntries.overtimeHours}, 0) > 0`,
          ),
        );

      if (filters.startDate && filters.endDate) {
        query = query.where(
          and(
            eq(timeEntries.workplaceId, filters.workplaceId),
            sql`COALESCE(${timeEntries.overtimeHours}, 0) > 0`,
            gte(timeEntries.clockIn, filters.startDate),
            lte(timeEntries.clockIn, filters.endDate),
          ),
        );
      }

      if (filters.employeeId) {
        query = query.where(
          and(
            eq(timeEntries.workplaceId, filters.workplaceId),
            sql`COALESCE(${timeEntries.overtimeHours}, 0) > 0`,
            eq(timeEntries.employeeId, filters.employeeId),
          ),
        );
      }

      if (filters.locationId) {
        query = query.where(
          and(
            eq(timeEntries.workplaceId, filters.workplaceId),
            sql`COALESCE(${timeEntries.overtimeHours}, 0) > 0`,
            eq(employees.locationId, filters.locationId),
          ),
        );
      }

      return await query.orderBy(desc(timeEntries.clockIn));
    } catch (error) {
      console.error("Error generating overtime report:", error);
      return [];
    }
  }

  async getLeaveSummaryReport(filters: any): Promise<any[]> {
    try {
      let whereConditions = [eq(employees.workplaceId, filters.workplaceId)];

      // Flexible date filtering
      if (filters.startDate && filters.endDate) {
        whereConditions.push(
          gte(leaveRequests.createdAt, filters.startDate),
          lte(leaveRequests.createdAt, filters.endDate),
        );
      } else if (filters.startDate) {
        whereConditions.push(gte(leaveRequests.createdAt, filters.startDate));
      } else if (filters.endDate) {
        whereConditions.push(lte(leaveRequests.createdAt, filters.endDate));
      }

      if (filters.employeeId) {
        whereConditions.push(eq(leaveRequests.employeeId, filters.employeeId));
      }

      if (filters.locationId) {
        whereConditions.push(eq(employees.locationId, filters.locationId));
      }

      const query = db
        .select({
          employeeId: leaveRequests.employeeId,
          employeeName: sql<string>`CONCAT(${employees.firstName}, ' ', ${employees.lastName})`,
          leaveType: leaveRequests.leaveType,
          startDate: leaveRequests.startDate,
          endDate: leaveRequests.endDate,
          totalDays: sql<number>`DATE_PART('day', ${leaveRequests.endDate} - ${leaveRequests.startDate}) + 1`,
          status: leaveRequests.status,
          reason: leaveRequests.reason,
          // appliedOn: leaveRequests.appliedOn,
          department: employees.department,
          locationName: sql<string>`COALESCE(${locations.name}, 'Unknown')`,
          createdAt: leaveRequests.createdAt,
        })
        .from(leaveRequests)
        .innerJoin(employees, eq(leaveRequests.employeeId, employees.id))
        .leftJoin(locations, eq(employees.locationId, locations.id))
        .leftJoin(users, eq(leaveRequests.approvedBy, users.id))
        .where(and(...whereConditions))
        .orderBy(desc(leaveRequests.createdAt));

      return await query;
    } catch (error) {
      console.error("Error generating leave summary report:", error);
      return [];
    }
  }

  async getLeaveBalanceReport(filters: any): Promise<any[]> {
    try {
      // Get all employees and their leave balances
      let query = db
        .select({
          employeeId: employees.id,
          employeeName: sql<string>`CONCAT(${employees.firstName}, ' ', ${employees.lastName})`,
          holidayAllowance: employees.holidayAllowance,
          sickAllowance: employees.sickAllowance,
          department: employees.department,
          locationName: locations.name,
          startDate: employees.startDate,
        })
        .from(employees)
        .leftJoin(locations, eq(employees.locationId, locations.id))
        .where(
          and(
            eq(employees.workplaceId, filters.workplaceId),
            eq(employees.isActive, true),
          ),
        );

      if (filters.employeeId) {
        query = query.where(
          and(
            eq(employees.workplaceId, filters.workplaceId),
            eq(employees.id, filters.employeeId),
          ),
        );
      }

      const employeesData = await query.orderBy(employees.lastName);

      // Calculate used leave for each employee
      const results = [];
      for (const employee of employeesData) {
        const usedLeave = await db
          .select({
            annualLeaveUsed: sql<number>`COALESCE(SUM(CASE WHEN ${leaveRequests.leaveType} = 'annual' AND ${leaveRequests.status} = 'approved' THEN DATE_PART('day', ${leaveRequests.endDate} - ${leaveRequests.startDate}) + 1 ELSE 0 END), 0)`,
            sickLeaveUsed: sql<number>`COALESCE(SUM(CASE WHEN ${leaveRequests.leaveType} = 'sick' AND ${leaveRequests.status} = 'approved' THEN DATE_PART('day', ${leaveRequests.endDate} - ${leaveRequests.startDate}) + 1 ELSE 0 END), 0)`,
          })
          .from(leaveRequests)
          .where(
            and(
              eq(leaveRequests.employeeId, employee.employeeId),
              gte(
                leaveRequests.startDate,
                new Date(new Date().getFullYear(), 0, 1),
              ), // Current year
            ),
          );

        results.push({
          ...employee,
          annualLeaveUsed: usedLeave[0]?.annualLeaveUsed || 0,
          sickLeaveUsed: usedLeave[0]?.sickLeaveUsed || 0,
          annualLeaveRemaining:
            (employee.holidayAllowance || 0) -
            (usedLeave[0]?.annualLeaveUsed || 0),
          sickLeaveRemaining:
            (employee.sickAllowance || 0) - (usedLeave[0]?.sickLeaveUsed || 0),
        });
      }

      return results;
    } catch (error) {
      console.error("Error generating leave balance report:", error);
      return [];
    }
  }

  async getProductivityReport(filters: any): Promise<any[]> {
    try {
      let query = db
        .select({
          employeeId: timeEntries.employeeId,
          employeeName: sql<string>`CONCAT(${employees.firstName}, ' ', ${employees.lastName})`,
          totalHours: sql<number>`COALESCE(SUM(${timeEntries.totalHours}), 0)`,
          scheduledHours: sql<number>`COALESCE(SUM(EXTRACT(EPOCH FROM (${shifts.endTime} - ${shifts.startTime})) / 3600), 0)`,
          attendanceRate: sql<number>`CASE WHEN COUNT(${shifts.id}) > 0 THEN COUNT(${timeEntries.id}) * 100.0 / COUNT(${shifts.id}) ELSE 0 END`,
          avgDailyHours: sql<number>`COALESCE(AVG(${timeEntries.totalHours}), 0)`,
          overtimeHours: sql<number>`COALESCE(SUM(${timeEntries.overtimeHours}), 0)`,
          lateArrivals: sql<number>`COUNT(CASE WHEN ${timeEntries.clockIn} > ${shifts.startTime} + INTERVAL '15 minutes' THEN 1 END)`,
          earlyDepartures: sql<number>`COUNT(CASE WHEN ${timeEntries.clockOut} < ${shifts.endTime} - INTERVAL '15 minutes' THEN 1 END)`,
          department: employees.department,
          locationName: locations.name,
        })
        .from(employees)
        .leftJoin(timeEntries, eq(employees.id, timeEntries.employeeId))
        .leftJoin(
          shifts,
          and(
            eq(employees.id, shifts.employeeId),
            sql`DATE(${timeEntries.clockIn}) = DATE(${shifts.startTime})`,
          ),
        )
        .leftJoin(locations, eq(employees.locationId, locations.id))
        .where(eq(employees.workplaceId, filters.workplaceId))
        .groupBy(
          timeEntries.employeeId,
          employees.id,
          employees.firstName,
          employees.lastName,
          employees.department,
          locations.name,
        );

      if (filters.startDate && filters.endDate) {
        query = query.where(
          and(
            eq(employees.workplaceId, filters.workplaceId),
            gte(timeEntries.clockIn, filters.startDate),
            lte(timeEntries.clockIn, filters.endDate),
          ),
        );
      }

      if (filters.employeeId) {
        query = query.where(
          and(
            eq(employees.workplaceId, filters.workplaceId),
            eq(employees.id, filters.employeeId),
          ),
        );
      }

      if (filters.locationId) {
        query = query.where(
          and(
            eq(employees.workplaceId, filters.workplaceId),
            eq(employees.locationId, filters.locationId),
          ),
        );
      }

      return await query.orderBy(employees.lastName);
    } catch (error) {
      console.error("Error generating productivity report:", error);
      return [];
    }
  }

  async getLaborCostReport(filters: any): Promise<any[]> {
    try {
      let query = db
        .select({
          locationName: sql<string>`COALESCE(${locations.name}, 'Unassigned')`,
          department: sql<string>`COALESCE(${employees.department}, 'Unassigned')`,
          totalEmployees: sql<number>`COUNT(DISTINCT ${employees.id})`,
          totalHours: sql<number>`COALESCE(SUM(${timeEntries.totalHours}), 0)`,
          regularHours: sql<number>`COALESCE(SUM(${timeEntries.totalHours}) - SUM(${timeEntries.overtimeHours}), 0)`,
          overtimeHours: sql<number>`COALESCE(SUM(${timeEntries.overtimeHours}), 0)`,
          regularCost: sql<number>`COALESCE(SUM((${timeEntries.totalHours} - COALESCE(${timeEntries.overtimeHours}, 0)) * ${employees.hourlyRate}), 0)`,
          overtimeCost: sql<number>`COALESCE(SUM(${timeEntries.overtimeHours} * ${employees.hourlyRate} * 1.5), 0)`,
          totalCost: sql<number>`COALESCE(SUM((${timeEntries.totalHours} - COALESCE(${timeEntries.overtimeHours}, 0)) * ${employees.hourlyRate}) + SUM(${timeEntries.overtimeHours} * ${employees.hourlyRate} * 1.5), 0)`,
          avgHourlyRate: sql<number>`COALESCE(AVG(${employees.hourlyRate}), 0)`,
        })
        .from(employees)
        .leftJoin(timeEntries, eq(employees.id, timeEntries.employeeId))
        .leftJoin(locations, eq(employees.locationId, locations.id))
        .where(eq(employees.workplaceId, filters.workplaceId))
        .groupBy(locations.name, employees.department);

      if (filters.startDate && filters.endDate) {
        query = query.where(
          and(
            eq(employees.workplaceId, filters.workplaceId),
            gte(timeEntries.clockIn, filters.startDate),
            lte(timeEntries.clockIn, filters.endDate),
          ),
        );
      }

      if (filters.locationId) {
        query = query.where(
          and(
            eq(employees.workplaceId, filters.workplaceId),
            eq(employees.locationId, filters.locationId),
          ),
        );
      }

      if (filters.departmentId) {
        query = query.where(
          and(
            eq(employees.workplaceId, filters.workplaceId),
            eq(employees.department, filters.departmentId),
          ),
        );
      }

      return await query.orderBy(locations.name, employees.department);
    } catch (error) {
      console.error("Error generating labor cost report:", error);
      return [];
    }
  }

  async getComplianceAuditReport(filters: any): Promise<any[]> {
    try {
      // Compliance audit tracks various workplace compliance metrics
      const auditData = await db
        .select({
          employeeId: employees.id,
          employeeName: sql<string>`CONCAT(${employees.firstName}, ' ', ${employees.lastName})`,
          department: employees.department,
          locationName: sql<string>`COALESCE(${locations.name}, 'Unassigned')`,
          totalHours: sql<number>`COALESCE(SUM(${timeEntries.totalHours}), 0)`,
          overtimeHours: sql<number>`COALESCE(SUM(${timeEntries.overtimeHours}), 0)`,
          workDays: sql<number>`COUNT(DISTINCT DATE(${timeEntries.clockIn}))`,
          // Break compliance (assuming 30 min break for 6+ hour shifts)
          longShifts: sql<number>`COUNT(CASE WHEN ${timeEntries.totalHours} >= 6 THEN 1 END)`,
          breaksRecorded: sql<number>`COUNT(CASE WHEN ${timeEntries.breakDuration} > 0 THEN 1 END)`,
          // Overtime compliance (over 38 hours per week)
          weeklyHours: sql<number>`COALESCE(SUM(${timeEntries.totalHours}), 0)`,
          maxDailyHours: sql<number>`COALESCE(MAX(${timeEntries.totalHours}), 0)`,
          // Leave entitlements
          holidayAllowance: employees.holidayAllowance,
          sickAllowance: employees.sickAllowance,
        })
        .from(employees)
        .leftJoin(timeEntries, eq(employees.id, timeEntries.employeeId))
        .leftJoin(locations, eq(employees.locationId, locations.id))
        .where(eq(employees.workplaceId, filters.workplaceId))
        .groupBy(
          employees.id,
          employees.firstName,
          employees.lastName,
          employees.department,
          locations.name,
          employees.holidayAllowance,
          employees.sickAllowance,
        );

      // Calculate compliance scores
      const results = auditData.map((employee) => ({
        ...employee,
        breakCompliance:
          employee.longShifts > 0
            ? Math.round((employee.breaksRecorded / employee.longShifts) * 100)
            : 100,
        overtimeCompliance:
          employee.weeklyHours <= 38
            ? 100
            : Math.max(
              0,
              100 - Math.round(((employee.weeklyHours - 38) / 38) * 100),
            ),
        maxHoursCompliance: employee.maxDailyHours <= 12 ? 100 : 50,
        overallCompliance: Math.round(
          ((employee.longShifts > 0
            ? (employee.breaksRecorded / employee.longShifts) * 100
            : 100) +
            (employee.weeklyHours <= 38
              ? 100
              : Math.max(0, 100 - ((employee.weeklyHours - 38) / 38) * 100)) +
            (employee.maxDailyHours <= 12 ? 100 : 50)) /
          3,
        ),
      }));

      return results.sort((a, b) => a.overallCompliance - b.overallCompliance);
    } catch (error) {
      console.error("Error generating compliance audit report:", error);
      return [];
    }
  }

  async getFairWorkComplianceReport(filters: any): Promise<any[]> {
    try {
      // Fair Work Act compliance specific checks
      let query = db
        .select({
          employeeId: employees.id,
          employeeName: sql<string>`CONCAT(${employees.firstName}, ' ', ${employees.lastName})`,
          employmentType: employees.employmentType,
          hourlyRate: employees.hourlyRate,
          weeklyHours: employees.weeklyHours,
          department: employees.department,
          locationName: sql<string>`COALESCE(${locations.name}, 'Unassigned')`,
          totalHours: sql<number>`COALESCE(SUM(${timeEntries.totalHours}), 0)`,
          overtimeHours: sql<number>`COALESCE(SUM(${timeEntries.overtimeHours}), 0)`,
          workDays: sql<number>`COUNT(DISTINCT DATE(${timeEntries.clockIn}))`,
          maxDailyHours: sql<number>`COALESCE(MAX(${timeEntries.totalHours}), 0)`,
          avgDailyHours: sql<number>`COALESCE(AVG(${timeEntries.totalHours}), 0)`,
          consecutiveWorkDays: sql<number>`1`, // Simplified - would need complex logic for actual consecutive days
          nightShifts: sql<number>`COUNT(CASE WHEN EXTRACT(HOUR FROM ${timeEntries.clockIn}) BETWEEN 22 AND 6 THEN 1 END)`,
          weekendWork: sql<number>`COUNT(CASE WHEN EXTRACT(DOW FROM ${timeEntries.clockIn}) IN (0, 6) THEN 1 END)`,
        })
        .from(employees)
        .leftJoin(timeEntries, eq(employees.id, timeEntries.employeeId))
        .leftJoin(locations, eq(employees.locationId, locations.id))
        .where(eq(employees.workplaceId, filters.workplaceId))
        .groupBy(
          employees.id,
          employees.firstName,
          employees.lastName,
          employees.employmentType,
          employees.hourlyRate,
          employees.weeklyHours,
          employees.department,
          locations.name,
        );

      if (filters.startDate && filters.endDate) {
        query = query.where(
          and(
            eq(employees.workplaceId, filters.workplaceId),
            gte(timeEntries.clockIn, filters.startDate),
            lte(timeEntries.clockIn, filters.endDate),
          ),
        );
      }

      if (filters.employeeId) {
        query = query.where(
          and(
            eq(employees.workplaceId, filters.workplaceId),
            eq(employees.id, filters.employeeId),
          ),
        );
      }

      const data = await query.orderBy(employees.lastName);

      // Calculate Fair Work compliance metrics
      const results = data.map((employee) => {
        const minimumWage = 23.23; // Current Australian minimum wage (example)
        const maxWeeklyHours = 38;
        const maxDailyHours = 12;

        return {
          ...employee,
          minimumWageCompliance: (employee.hourlyRate || 0) >= minimumWage,
          maxHoursCompliance: employee.maxDailyHours <= maxDailyHours,
          weeklyHoursCompliance: employee.totalHours <= maxWeeklyHours,
          overtimePayCompliance:
            employee.overtimeHours > 0
              ? (employee.hourlyRate || 0) * 1.5 >= minimumWage * 1.5
              : true,
          weekendPenaltyCompliance: employee.weekendWork > 0,
          nightPenaltyCompliance: employee.nightShifts > 0,
          overallFairWorkScore: Math.round(
            ((employee.hourlyRate || 0) >= minimumWage ? 20 : 0) +
            (employee.maxDailyHours <= maxDailyHours ? 20 : 0) +
            (employee.totalHours <= maxWeeklyHours ? 20 : 0) +
            (employee.overtimeHours > 0
              ? (employee.hourlyRate || 0) * 1.5 >= minimumWage * 1.5
                ? 20
                : 0
              : 20) +
            (employee.weekendWork === 0
              ? 20
              : employee.weekendWork > 0
                ? 10
                : 0),
          ),
        };
      });

      return results.sort(
        (a, b) => a.overallFairWorkScore - b.overallFairWorkScore,
      );
    } catch (error) {
      console.error("Error generating Fair Work compliance report:", error);
      return [];
    }
  }

  async getSchedulingUtilizationReport(filters: any): Promise<any[]> {
    try {
      let query = db
        .select({
          locationId: locations.id,
          locationName: locations.name,
          totalShifts: sql<number>`COUNT(${shifts.id})`,
          filledShifts: sql<number>`COUNT(CASE WHEN ${shifts.employeeId} IS NOT NULL THEN 1 END)`,
          emptyShifts: sql<number>`COUNT(CASE WHEN ${shifts.employeeId} IS NULL THEN 1 END)`,
          totalScheduledHours: sql<number>`COALESCE(SUM(EXTRACT(EPOCH FROM (${shifts.endTime} - ${shifts.startTime})) / 3600), 0)`,
          actualHours: sql<number>`COALESCE(SUM(${timeEntries.totalHours}), 0)`,
          utilizationRate: sql<number>`CASE WHEN SUM(EXTRACT(EPOCH FROM (${shifts.endTime} - ${shifts.startTime})) / 3600) > 0 THEN COALESCE(SUM(${timeEntries.totalHours}), 0) * 100.0 / SUM(EXTRACT(EPOCH FROM (${shifts.endTime} - ${shifts.startTime})) / 3600) ELSE 0 END`,
          avgShiftLength: sql<number>`COALESCE(AVG(EXTRACT(EPOCH FROM (${shifts.endTime} - ${shifts.startTime})) / 3600), 0)`,
          overtimeHours: sql<number>`COALESCE(SUM(${timeEntries.overtimeHours}), 0)`,
          totalEmployeesScheduled: sql<number>`COUNT(DISTINCT ${shifts.employeeId})`,
        })
        .from(locations)
        .leftJoin(employees, eq(locations.id, employees.locationId))
        .leftJoin(shifts, eq(employees.id, shifts.employeeId))
        .leftJoin(
          timeEntries,
          and(
            eq(shifts.employeeId, timeEntries.employeeId),
            sql`DATE(${shifts.startTime}) = DATE(${timeEntries.clockIn})`,
          ),
        )
        .where(eq(locations.workplaceId, filters.workplaceId))
        .groupBy(locations.id, locations.name);

      if (filters.startDate && filters.endDate) {
        query = query.where(
          and(
            eq(locations.workplaceId, filters.workplaceId),
            gte(shifts.startTime, filters.startDate),
            lte(shifts.startTime, filters.endDate),
          ),
        );
      }

      if (filters.locationId) {
        query = query.where(
          and(
            eq(locations.workplaceId, filters.workplaceId),
            eq(locations.id, filters.locationId),
          ),
        );
      }

      return await query.orderBy(locations.name);
    } catch (error) {
      console.error("Error generating scheduling utilization report:", error);
      return [];
    }
  }

  // async getTimeEntriesReport(filters: any, timeZone: string): Promise<any> {
  //   try {
  //     console.log("🔍 getTimeEntriesReport called with filters:", JSON.stringify(filters, null, 2));

  //     // Build base query for time entries
  //     let query = db
  //       .select({
  //         entryId: timeEntries.id,
  //         employeeId: timeEntries.employeeId,
  //         employeeFirstName: employees.firstName,
  //         employeeLastName: employees.lastName,
  //         clockIn: timeEntries.clockIn,
  //         clockOut: timeEntries.clockOut,
  //         breakMinutes: timeEntries.breakMinutes,
  //         locationName: locations.name,
  //         hourlyRate: employees.hourlyRate,
  //         dayRate: employees.dayRate,
  //         salary: employees.salary,
  //         weeklyHours: employees.weeklyHours,
  //         overtimeRate: employees.overtimeRate,
  //         holidayRate: employees.holidayRate,
  //         status: timeEntries.status,
  //         employeeDepartment: employees.department,
  //         employeePayRateType: employees.payRateType,
  //       })
  //       .from(timeEntries)
  //       .innerJoin(employees, eq(timeEntries.employeeId, employees.id))
  //       .leftJoin(locations, eq(timeEntries.locationId, locations.id));

  //     // Build all conditions in a single where call
  //     const conditions = [eq(timeEntries.workplaceId, filters.workplaceId)];

  //     // Handle timezone-aware date filtering
  //     if (filters.startDate) {
  //       // Convert start date to beginning of day in timezone, then to UTC for DB comparison
  //       const startOfDay = moment.tz(filters.startDate, timeZone).startOf('day').utc().toDate();
  //       conditions.push(gte(timeEntries.clockIn, startOfDay));
  //     }
  //     if (filters.endDate) {
  //       // Convert end date to end of day in timezone, then to UTC for DB comparison
  //       const endOfDay = moment.tz(filters.endDate, timeZone).endOf('day').utc().toDate();
  //       conditions.push(lte(timeEntries.clockIn, endOfDay));
  //     }
  //     if (filters.employeeId) {
  //       conditions.push(eq(timeEntries.employeeId, filters.employeeId));
  //     }
  //     if (filters.locationId) {
  //       conditions.push(eq(timeEntries.locationId, filters.locationId));
  //     }

  //     // Only include completed time entries
  //     conditions.push(eq(timeEntries.status, "approved"));

  //     console.log("🔍 Time entries query conditions:", conditions);

  //     // Execute query with all conditions
  //     const timeEntriesData = await query
  //       .where(and(...conditions))
  //       .orderBy(timeEntries.employeeId, timeEntries.clockIn);

  //     console.log("🔍 Time entries data found:", timeEntriesData.length, "entries");

  //     // Get additional data needed for payroll calculation
  //     const year = moment.tz(filters.startDate || new Date(), timeZone).year();
  //     const publicHolidays = await this.getPublicHolidays(filters.workplaceId, year);

  //     // Process time entries and group by employee
  //     const employeeMap = new Map();
  //     let grandTotal = { totalShifts: 0, totalHours: 0, totalCost: 0 };

  //     for (const entry of timeEntriesData) {
  //       console.log(`🔍 Processing time entry ${entry.entryId} for employee ${entry.employeeId}`,entry);
  //       const employeeName = `${entry.employeeFirstName || ''} ${entry.employeeLastName || ''}`.trim() || 'Unknown';

  //       // Create employee object for payroll calculation
  //       const employeeData = {
  //         id: entry.employeeId,
  //         firstName: entry.employeeFirstName,
  //         lastName: entry.employeeLastName,
  //         payRateType: entry.employeePayRateType,
  //         hourlyRate: entry.hourlyRate,
  //         dayRate: entry.dayRate,
  //         salary: entry.salary,
  //         weeklyHours: entry.weeklyHours || 40,
  //         overtimeRate: entry.overtimeRate || 0,
  //         holidayRate: entry.holidayRate || 0,
  //         workplaceId: filters.workplaceId
  //       };

  //       // Get pay rate exceptions for this employee
  //       const payRateExceptions = await this.getPayRateExceptions(filters.workplaceId, entry.employeeId);

  //       // Create a shift-like object for time entry
  //       const timeEntryAsShift = {
  //         id: entry.entryId,
  //         startTime: entry.clockIn,
  //         endTime: entry.clockOut,
  //         employeeId: entry.employeeId,
  //         breakMinutes: entry.breakMinutes
  //       };

  //       // Use PayrollService to calculate pay for this time entry
  //       const payrollCalculation = await PayrollService.calculatePay(
  //         [timeEntryAsShift],
  //         employeeData,
  //         {
  //           start: entry.clockIn,
  //           end: entry.clockOut || entry.clockIn
  //         },
  //         timeZone
  //       );

  //       // Get breakdown for this time entry
  //       const entryBreakdown = payrollCalculation.breakdown;

  //       // Calculate total hours and cost for this time entry
  //       const totalHours = entryBreakdown.reduce((sum, item) => sum + item.hours, 0);
  //       const totalCost = entryBreakdown.reduce((sum, item) => sum + item.amount, 0);

  //       // Determine primary rate type for display
  //       let displayRateType = entry.employeePayRateType === 'hourly' ? 'Hourly' : 
  //                            entry.employeePayRateType === 'daily' ? 'Daily' : 
  //                            entry.employeePayRateType === 'salary' ? 'Salary' : 'Hourly';

  //       // Check if there are special rates applied
  //       const hasSpecialRates = entryBreakdown.some(item => item.type !== 'regular');
  //       if (hasSpecialRates) {
  //         displayRateType += ' + Special';
  //       }

  //       // Format dates and times using moment.js
  //       const startMoment = moment.tz(entry.clockIn, timeZone);
  //       const endMoment = entry.clockOut ? moment.tz(entry.clockOut, timeZone) : startMoment;

  //       // Create shift object with UTC timestamps and breakdown details
  //       const shiftData = {
  //         id: entry.entryId.toString(),
  //         employeeId: entry.employeeId,
  //         employeeName,
  //         date: startMoment.format('YYYY-MM-DD'),
  //         day: startMoment.format('dddd'),
  //         startTime: entry.clockIn.toISOString(),
  //         finishTime: entry.clockOut ? entry.clockOut.toISOString() : entry.clockIn.toISOString(),
  //         breakDuration: entry.breakMinutes || 0,
  //         facility: entry.employeeDepartment || entry.locationName || 'Unknown',
  //         hourlyRate: parseFloat(entry.hourlyRate?.toString() || '0'),
  //         originalHourlyRate: entry.hourlyRate,
  //         dayRate: entry.dayRate,
  //         salary: entry.salary,
  //         overtimeRate: entry.overtimeRate,
  //         holidayRate: entry.holidayRate,
  //         rateType: displayRateType,
  //         hours: parseFloat(totalHours.toFixed(2)),
  //         cost: parseFloat(totalCost.toFixed(2)),
  //         breakdown: entryBreakdown.map(item => ({
  //           type: item.type,
  //           hours: parseFloat(item.hours.toFixed(2)),
  //           rate: parseFloat(item.rate.toFixed(2)),
  //           amount: parseFloat(item.amount.toFixed(2)),
  //           description: item.description || item.type
  //         }))
  //       };

  //       // Group by employee
  //       if (!employeeMap.has(entry.employeeId)) {
  //         employeeMap.set(entry.employeeId, {
  //           employeeId: entry.employeeId,
  //           employeeName,
  //           totalShifts: 0,
  //           totalHours: 0,
  //           totalCost: 0,
  //           shifts: []
  //         });
  //       }

  //       const employeeRecord = employeeMap.get(entry.employeeId);
  //       employeeRecord.shifts.push(shiftData);
  //       employeeRecord.totalShifts += 1;
  //       employeeRecord.totalHours += shiftData.hours;
  //       employeeRecord.totalCost += shiftData.cost;

  //       // Update grand totals
  //       grandTotal.totalShifts += 1;
  //       grandTotal.totalHours += shiftData.hours;
  //       grandTotal.totalCost += shiftData.cost;
  //     }

  //     // Convert map to array and sort
  //     const employeesList = Array.from(employeeMap.values()).sort((a, b) => 
  //       a.employeeName.localeCompare(b.employeeName)
  //     );

  //     console.log("🔍 Time entries report result:", {
  //       employeesCount: employeesList.length,
  //       grandTotal
  //     });

  //     return {
  //       employees: employeesList,
  //       grandTotal: {
  //         totalShifts: grandTotal.totalShifts,
  //         totalHours: grandTotal.totalHours,
  //         totalCost: grandTotal.totalCost,
  //       },
  //     };
  //   } catch (error) {
  //     console.error("❌ Error generating time entries report:", error);
  //     return {
  //       employees: [],
  //       grandTotal: { totalShifts: 0, totalHours: 0, totalCost: 0 },
  //     };
  //   }
  // }


  async getTimeEntriesReport(filters: any, timeZone: string): Promise<any> {
    try {
      let query = db
        .select({
          entryId: timeEntries.id,
          employeeId: timeEntries.employeeId,
          employeeFirstName: employees.firstName,
          employeeLastName: employees.lastName,
          clockIn: timeEntries.clockIn,
          clockOut: timeEntries.clockOut,
          breakMinutes: timeEntries.breakMinutes,
          locationName: locations.name,
          hourlyRate: employees.hourlyRate,
          dayRate: employees.dayRate,
          salary: employees.salary,
          weeklyHours: employees.weeklyHours,
          overtimeRate: employees.overtimeRate,
          holidayRate: employees.holidayRate,
          status: timeEntries.status,
          employeeDepartment: employees.department,
          employeePayRateType: employees.payRateType,
        })
        .from(timeEntries)
        .innerJoin(employees, eq(timeEntries.employeeId, employees.id))
        .leftJoin(locations, eq(timeEntries.locationId, locations.id));

      const conditions = [eq(timeEntries.workplaceId, filters.workplaceId)];

      if (filters.startDate) {
        conditions.push(
          gte(
            timeEntries.clockIn,
            moment.tz(filters.startDate, timeZone).startOf("day").utc().toDate()
          )
        );
      }

      if (filters.endDate) {
        conditions.push(
          lte(
            timeEntries.clockIn,
            moment.tz(filters.endDate, timeZone).endOf("day").utc().toDate()
          )
        );
      }

      if (filters.employeeId) {
        conditions.push(eq(timeEntries.employeeId, filters.employeeId));
      }

      if (filters.locationId) {
        conditions.push(eq(timeEntries.locationId, filters.locationId));
      }

      conditions.push(
        inArray(timeEntries.status, ["approved", "completed"])
      );

      const timeEntriesData = await query
        .where(and(...conditions))
        .orderBy(timeEntries.employeeId, timeEntries.clockIn);

      const employeeMap = new Map();
      const weeklyWorkedHoursMap = new Map<number, number>(); // REGULAR hours only
      let grandTotal = { totalShifts: 0, totalHours: 0, totalCost: 0 };

      for (const entry of timeEntriesData) {
        const employeeName =
          `${entry.employeeFirstName || ""} ${entry.employeeLastName || ""}`.trim() ||
          "Unknown";

        const employeeData = {
          id: entry.employeeId,
          firstName: entry.employeeFirstName,
          lastName: entry.employeeLastName,
          payRateType: entry.employeePayRateType,
          hourlyRate: entry.hourlyRate || 0,
          dayRate: entry.dayRate,
          salary: entry.salary,
          weeklyHours: entry.weeklyHours || 40,
          overtimeRate: entry.overtimeRate || 0,
          holidayRate: entry.holidayRate || 0,
          workplaceId: filters.workplaceId,
        };

        const timeEntryAsShift = {
          id: entry.entryId,
          startTime: entry.clockIn,
          endTime: entry.clockOut,
          employeeId: entry.employeeId,
          breakMinutes: entry.breakMinutes,
        };

        const payrollCalculation = await PayrollService.calculatePay(
          [timeEntryAsShift],
          employeeData,
          {
            start: entry.clockIn,
            end: entry.clockOut || entry.clockIn,
          },
          timeZone
        );

        const previousWeeklyRegularHours =
          weeklyWorkedHoursMap.get(entry.employeeId) || 0;

        let remainingRegularHours =
          employeeData.weeklyHours - previousWeeklyRegularHours;

        const adjustedBreakdown: any[] = [];

        for (const item of payrollCalculation.breakdown) {
          // Exception / special / holiday → DO NOT affect weekly overtime
          if (item.type !== "regular") {
            adjustedBreakdown.push(item);
            continue;
          }

          if (remainingRegularHours > 0) {
            const regularHours = Math.min(item.hours, remainingRegularHours);

            adjustedBreakdown.push({
              ...item,
              hours: regularHours,
              amount: regularHours * item.rate,
            });

            const overtimeHours = item.hours - regularHours;

            if (overtimeHours > 0) {
              // Use employeeData.overtimeRate if set and non-zero, otherwise fall back to regular rate
              const overtimeRateToUse = employeeData.overtimeRate && employeeData.overtimeRate > 0
                ? employeeData.overtimeRate
                : item.rate;

              adjustedBreakdown.push({
                type: "overtime",
                hours: overtimeHours,
                rate: overtimeRateToUse,
                amount: overtimeHours * overtimeRateToUse,
                description: "Overtime",
              });
            }

            remainingRegularHours -= regularHours;
          } else {
            // Use employeeData.overtimeRate if set and non-zero, otherwise fall back to regular rate
            const overtimeRateToUse = employeeData.overtimeRate && employeeData.overtimeRate > 0
              ? employeeData.overtimeRate
              : item.rate;

            adjustedBreakdown.push({
              type: "overtime",
              hours: item.hours,
              rate: overtimeRateToUse,
              amount: item.hours * overtimeRateToUse,
              description: "Overtime",
            });
          }
        }

        const totalHours = adjustedBreakdown.reduce(
          (s, b) => s + b.hours,
          0
        );

        const totalCost = adjustedBreakdown.reduce(
          (s, b) => s + b.amount,
          0
        );

        // ✅ ONLY REGULAR HOURS COUNT TOWARD WEEKLY LIMIT
        const regularHoursOnly = adjustedBreakdown
          .filter(b => b.type === "regular")
          .reduce((s, b) => s + b.hours, 0);

        weeklyWorkedHoursMap.set(
          entry.employeeId,
          previousWeeklyRegularHours + regularHoursOnly
        );

        let displayRateType = "Hourly";
        if (adjustedBreakdown.some(b => b.type !== "regular")) {
          displayRateType = "Hourly + Special";
        }

        const startMoment = moment.tz(entry.clockIn, timeZone);

        // ✅ FIXED RATE (NEVER 0)
        const displayRate =
          employeeData.hourlyRate ||
          employeeData.overtimeRate ||
          0;

        const shiftData = {
          id: entry.entryId.toString(),
          employeeId: entry.employeeId,
          employeeName,
          date: startMoment.format("YYYY-MM-DD"),
          day: startMoment.format("dddd"),
          startTime: entry.clockIn.toISOString(),
          finishTime: entry.clockOut
            ? entry.clockOut.toISOString()
            : entry.clockIn.toISOString(),
          breakDuration: entry.breakMinutes || 0,
          facility: entry.employeeDepartment || entry.locationName || "Unknown",

          // 🔥 RATE FIX
          hourlyRate: Number(displayRate),
          originalHourlyRate: entry.hourlyRate || 0,
          dayRate: entry.dayRate || 0,
          salary: entry.salary || 0,
          overtimeRate: entry.overtimeRate || 0,
          holidayRate: entry.holidayRate || 0,

          rateType: displayRateType,
          hours: Number(totalHours.toFixed(2)),
          cost: Number(totalCost.toFixed(2)),
          breakdown: adjustedBreakdown,
        };

        if (!employeeMap.has(entry.employeeId)) {
          employeeMap.set(entry.employeeId, {
            employeeId: entry.employeeId,
            employeeName,
            payRateType: entry.employeePayRateType,
            totalShifts: 0,
            totalHours: 0,
            totalCost: 0,
            // Official payroll record data
            officialGrossPay: 0,
            officialNetPay: 0,
            officialRegularHours: 0,
            officialOvertimeHours: 0,
            officialTaxDeductions: 0,
            shifts: [],
          });
        }

        const employeeRecord = employeeMap.get(entry.employeeId);
        employeeRecord.shifts.push(shiftData);
        employeeRecord.totalShifts++;
        employeeRecord.totalHours += shiftData.hours;
        employeeRecord.totalCost += shiftData.cost;

        grandTotal.totalShifts++;
        grandTotal.totalHours += shiftData.hours;
        grandTotal.totalCost += shiftData.cost;
      }

      const employeesList = Array.from(employeeMap.values());

      // Fetch official payroll records to override calculated totals
      // Get payroll period - prioritize periodId if available, otherwise use dates
      let payrollPeriod: any = null;

      if (filters.periodId) {
        const periodQuery = await db
          .select({
            id: payrollPeriods.id,
            startDate: payrollPeriods.startDate,
            endDate: payrollPeriods.endDate,
          })
          .from(payrollPeriods)
          .where(eq(payrollPeriods.id, filters.periodId));

        payrollPeriod = periodQuery[0] || null;
      } else if (filters.startDate && filters.endDate) {
        const periodQuery = await db
          .select({
            id: payrollPeriods.id,
            startDate: payrollPeriods.startDate,
            endDate: payrollPeriods.endDate,
          })
          .from(payrollPeriods)
          .where(
            and(
              eq(payrollPeriods.workplaceId, filters.workplaceId),
              gte(payrollPeriods.startDate, moment.tz(filters.startDate, timeZone).startOf('day').utc().toDate()),
              lte(payrollPeriods.endDate, moment.tz(filters.endDate, timeZone).endOf('day').utc().toDate())
            )
          );

        payrollPeriod = periodQuery[0] || null;
      }

      if (payrollPeriod && payrollPeriod.id) {
        const payrollRecordsData = await db
          .select({
            employeeId: payrollRecords.employeeId,
            grossPay: payrollRecords.grossPay,
            netPay: payrollRecords.netPay,
            regularHours: payrollRecords.regularHours,
            overtimeHours: payrollRecords.overtimeHours,
            taxDeductions: payrollRecords.taxDeductions,
          })
          .from(payrollRecords)
          .where(eq(payrollRecords.periodId, payrollPeriod.id));

        // Map payroll records by employee ID for quick lookup
        const payrollMap = new Map<number, any>();
        payrollRecordsData.forEach(record => {
          payrollMap.set(record.employeeId, {
            grossPay: record.grossPay,
            netPay: record.netPay,
            regularHours: record.regularHours,
            overtimeHours: record.overtimeHours,
            taxDeductions: record.taxDeductions,
          });
        });

        // Apply official payroll data to employees
        employeesList.forEach(employee => {
          const payrollData = payrollMap.get(employee.employeeId);
          if (payrollData) {
            employee.officialGrossPay = payrollData.grossPay;
            employee.officialNetPay = payrollData.netPay;
            employee.officialRegularHours = payrollData.regularHours;
            employee.officialOvertimeHours = payrollData.overtimeHours;
            employee.officialTaxDeductions = payrollData.taxDeductions;
            // Override the calculated totals with official values
            employee.totalCost = payrollData.grossPay;
            employee.totalHours = (Number(payrollData.regularHours) || 0) + (Number(payrollData.overtimeHours) || 0);
          }
        });
      }

      if (employeesList.length > 0) {
        grandTotal.totalCost = employeesList.reduce((sum, emp) => sum + emp.totalCost, 0);
        grandTotal.totalHours = employeesList.reduce((sum, emp) => sum + emp.totalHours, 0);
      }

      return {
        employees: employeesList,
        grandTotal,
      };
    } catch (error) {
      console.error("❌ Error generating time entries report:", error);
      return {
        employees: [],
        grandTotal: { totalShifts: 0, totalHours: 0, totalCost: 0 },
      };
    }
  }



  async getEmployeeDetailedReport(filters: any, timeZone: string): Promise<any> {
    try {
      // Check if we need time entries data instead of shifts
      if (filters.dataType === "timeEntries") {
        return this.getTimeEntriesReport(filters, timeZone);
      }

      // Fetch the payroll period to get official payroll record data
      let payrollPeriod: any = null;
      if (filters.startDate && filters.endDate) {
        const periodQuery = await db
          .select({
            id: payrollPeriods.id,
            startDate: payrollPeriods.startDate,
            endDate: payrollPeriods.endDate,
          })
          .from(payrollPeriods)
          .where(
            and(
              eq(payrollPeriods.workplaceId, filters.workplaceId),
              gte(payrollPeriods.startDate, moment.tz(filters.startDate, timeZone).startOf('day').utc().toDate()),
              lte(payrollPeriods.endDate, moment.tz(filters.endDate, timeZone).endOf('day').utc().toDate())
            )
          );
        payrollPeriod = periodQuery[0] || null;
      }

      // Build base query for shifts (default behavior)
      let query = db
        .select({
          shiftId: shifts.id,
          employeeId: shifts.employeeId,
          employeeFirstName: employees.firstName,
          employeeLastName: employees.lastName,
          startTime: shifts.startTime,
          endTime: shifts.endTime,
          breakMinutes: shifts.breakMinutes,
          locationName: locations.name,
          hourlyRate: sql<string>`COALESCE(${shifts.hourlyRate}, ${employees.hourlyRate})`,
          dayRate: employees.dayRate,
          salary: employees.salary,
          shiftTypeId: shifts.shiftTypeId,
          shiftTypeName: shiftTypes.name,
          // rateMultiplier: sql<number>`COALESCE(${shiftTypes.rateMultiplier}, 1)`,
          employeeDepartment: employees.department,
          employeePayRateType: employees.payRateType,
          weeklyHours: employees.weeklyHours,
          overtimeRate: employees.overtimeRate,
          holidayRate: employees.holidayRate,
        })
        .from(shifts)
        .innerJoin(employees, eq(shifts.employeeId, employees.id))
        .leftJoin(locations, eq(shifts.locationId, locations.id))
        .leftJoin(shiftTypes, eq(shifts.shiftTypeId, shiftTypes.id));

      // Build all conditions in a single where call
      const conditions = [eq(shifts.workplaceId, filters.workplaceId)];
      // Handle timezone-aware date filtering
      if (filters.startDate) {
        // Convert start date to beginning of day in timezone, then to UTC for DB comparison
        const startOfDay = moment.tz(filters.startDate, timeZone).startOf('day').utc().toDate();
        conditions.push(gte(shifts.startTime, startOfDay));
      }
      if (filters.endDate) {
        // Convert end date to end of day in timezone, then to UTC for DB comparison
        const endOfDay = moment.tz(filters.endDate, timeZone).endOf('day').utc().toDate();
        conditions.push(lte(shifts.startTime, endOfDay));
      }
      if (filters.employeeId) {
        conditions.push(eq(shifts.employeeId, filters.employeeId));
      }
      if (filters.locationId) {
        conditions.push(eq(shifts.locationId, filters.locationId));
      }
      // Only include confirmed shifts
      conditions.push(eq(shifts.status, "confirmed"));

      // Execute query with all conditions
      const shiftsData = await query
        .where(and(...conditions))
        .orderBy(shifts.employeeId, shifts.startTime);

      // Get additional data needed for payroll calculation
      const year = moment.tz(filters.startDate || new Date(), timeZone).year();
      const publicHolidays = await this.getPublicHolidays(filters.workplaceId, year);

      // Process shifts and group by employee
      const employeeMap = new Map();
      let grandTotal = { totalShifts: 0, totalHours: 0, totalCost: 0 };

      for (const shift of shiftsData) {
        const employeeName = `${shift.employeeFirstName || ''} ${shift.employeeLastName || ''}`.trim() || 'Unknown';

        // Create employee object for payroll calculation
        const employeeData = {
          id: shift.employeeId,
          firstName: shift.employeeFirstName,
          lastName: shift.employeeLastName,
          payRateType: shift.employeePayRateType,
          hourlyRate: shift.hourlyRate,
          dayRate: shift.dayRate,
          salary: shift.salary,
          weeklyHours: shift.weeklyHours || 40,
          overtimeRate: shift.overtimeRate || 0,
          holidayRate: shift.holidayRate || 0,
          workplaceId: filters.workplaceId
        };

        // Get pay rate exceptions for this employee
        const payRateExceptions = await this.getPayRateExceptions(filters.workplaceId, shift.employeeId);

        // Use PayrollService to calculate pay for this single shift
        const payrollCalculation = await PayrollService.calculatePay(
          [shift],
          employeeData,
          {
            start: shift.startTime,
            end: shift.endTime
          },
          timeZone
        );

        // Get the breakdown for this shift
        const shiftBreakdown = payrollCalculation.breakdown;

        // Calculate total hours and cost for this shift
        const totalHours = shiftBreakdown.reduce((sum, item) => sum + item.hours, 0);
        const totalCost = shiftBreakdown.reduce((sum, item) => sum + item.amount, 0);

        // Determine the primary rate type for display
        const payRateTypeLcase = (shift.employeePayRateType || 'hourly').toLowerCase();
        let displayRateType = payRateTypeLcase === 'hourly' ? 'Hourly' :
          payRateTypeLcase === 'daily' ? 'Daily' :
            payRateTypeLcase === 'salary' ? 'Salary' : 'Hourly';

        // Check if there are special rates applied
        const hasSpecialRates = shiftBreakdown.some(item => item.type !== 'regular');
        if (hasSpecialRates) {
          displayRateType += ' + Special';
        }

        // Format dates and times using moment.js
        const startMoment = moment.tz(shift.startTime, timeZone);
        const endMoment = moment.tz(shift.endTime, timeZone);

        // Create shift object with UTC timestamps and breakdown details
        const shiftData = {
          id: shift.shiftId.toString(),
          employeeId: shift.employeeId,
          employeeName,
          date: startMoment.format('YYYY-MM-DD'),
          day: startMoment.format('dddd'),
          startTime: shift.startTime.toISOString(),
          finishTime: shift.endTime.toISOString(),
          breakDuration: shift.breakMinutes || 0,
          facility: shift.employeeDepartment || shift.locationName || 'Unknown',
          hourlyRate: parseFloat(shift.hourlyRate?.toString() || '0'),
          originalHourlyRate: shift.hourlyRate,
          dayRate: shift.dayRate,
          salary: shift.salary,
          overtimeRate: shift.overtimeRate,
          holidayRate: shift.holidayRate,
          rateType: displayRateType,
          hours: parseFloat(totalHours.toFixed(2)),
          cost: parseFloat(totalCost.toFixed(2)),
          breakdown: shiftBreakdown.map(item => ({
            type: item.type,
            hours: parseFloat(item.hours.toFixed(2)),
            rate: parseFloat(item.rate.toFixed(2)),
            amount: parseFloat(item.amount.toFixed(2)),
            description: item.description || item.type
          }))
        };

        // Group by employee
        if (!employeeMap.has(shift.employeeId)) {
          employeeMap.set(shift.employeeId, {
            employeeId: shift.employeeId,
            employeeName,
            payRateType: shift.employeePayRateType,
            totalShifts: 0,
            totalHours: 0,
            totalCost: 0,
            // Official payroll record data
            officialGrossPay: 0,
            officialNetPay: 0,
            officialRegularHours: 0,
            officialOvertimeHours: 0,
            officialTaxDeductions: 0,
            shifts: []
          });
        }

        const employeeRecord = employeeMap.get(shift.employeeId);
        employeeRecord.shifts.push(shiftData);
        employeeRecord.totalShifts += 1;
        employeeRecord.totalHours += shiftData.hours;
        employeeRecord.totalCost += shiftData.cost;

        // Update grand totals
        grandTotal.totalShifts += 1;
        grandTotal.totalHours += shiftData.hours;
        grandTotal.totalCost += shiftData.cost;
      }

      // Convert map to array and sort
      let employeesList = Array.from(employeeMap.values());

      // Fetch official payroll records to override calculated totals
      if (payrollPeriod && payrollPeriod.id) {
        const payrollRecordsData = await db
          .select({
            employeeId: payrollRecords.employeeId,
            grossPay: payrollRecords.grossPay,
            netPay: payrollRecords.netPay,
            regularHours: payrollRecords.regularHours,
            overtimeHours: payrollRecords.overtimeHours,
            taxDeductions: payrollRecords.taxDeductions,
          })
          .from(payrollRecords)
          .where(eq(payrollRecords.periodId, payrollPeriod.id));

        // Map payroll records by employee ID for quick lookup
        const payrollMap = new Map<number, any>();
        payrollRecordsData.forEach(record => {
          payrollMap.set(record.employeeId, {
            grossPay: record.grossPay,
            netPay: record.netPay,
            regularHours: record.regularHours,
            overtimeHours: record.overtimeHours,
            taxDeductions: record.taxDeductions,
          });
        });

        // Apply official payroll data to employees
        employeesList.forEach(employee => {
          const payrollData = payrollMap.get(employee.employeeId);
          if (payrollData) {
            employee.officialGrossPay = payrollData.grossPay;
            employee.officialNetPay = payrollData.netPay;
            employee.officialRegularHours = payrollData.regularHours;
            employee.officialOvertimeHours = payrollData.overtimeHours;
            employee.officialTaxDeductions = payrollData.taxDeductions;
            // Override the calculated totals with official values
            employee.totalCost = payrollData.grossPay;
          }
        });
      }

      // Apply additional filters
      if (filters.facility && filters.facility !== "all") {
        employeesList = employeesList.map(employee => ({
          ...employee,
          shifts: employee.shifts.filter(shift => shift.facility === filters.facility)
        })).filter(employee => employee.shifts.length > 0);
        // Only recalculate shift-level totals if we don't have official payroll data
        if (!payrollPeriod || !payrollPeriod.id) {
          employeesList.forEach(employee => {
            employee.totalShifts = employee.shifts.length;
            employee.totalHours = employee.shifts.reduce((sum, shift) => sum + shift.hours, 0);
            employee.totalCost = employee.shifts.reduce((sum, shift) => sum + shift.cost, 0);
          });
        }
      }

      if (filters.rateType && filters.rateType !== "all") {
        employeesList = employeesList.map(employee => ({
          ...employee,
          shifts: employee.shifts.filter(shift => shift.rateType === filters.rateType)
        })).filter(employee => employee.shifts.length > 0);
        // Only recalculate shift-level totals if we don't have official payroll data
        if (!payrollPeriod || !payrollPeriod.id) {
          employeesList.forEach(employee => {
            employee.totalShifts = employee.shifts.length;
            employee.totalHours = employee.shifts.reduce((sum, shift) => sum + shift.hours, 0);
            employee.totalCost = employee.shifts.reduce((sum, shift) => sum + shift.cost, 0);
          });
        }
      }

      // Recalculate grand totals after filtering
      grandTotal = {
        totalShifts: employeesList.reduce((sum, emp) => sum + emp.totalShifts, 0),
        totalHours: employeesList.reduce((sum, emp) => sum + emp.totalHours, 0),
        totalCost: employeesList.reduce((sum, emp) => sum + emp.totalCost, 0)
      };

      return {
        employees: employeesList,
        grandTotal
      };
    } catch (error) {
      console.error("Error generating employee detailed report:", error);
      return {
        employees: [],
        grandTotal: {
          totalShifts: 0,
          totalHours: 0,
          totalCost: 0
        }
      };
    }
  }

  // Helper method to determine rate type based on multiplier
  private getRateType(multiplier: number): string {
    if (multiplier >= 2) return "Double Time";
    if (multiplier >= 1.5) return "Overtime";
    if (multiplier > 1) return "Penalty";
    return "Standard";
  }

  async exportReport(
    workplaceId: number,
    reportType: string,
    filters: any,
  ): Promise<string> {
    try {
      let data: any[] = [];

      // Get the appropriate report data based on type
      switch (reportType) {
        case "payroll-summary":
          data = await this.getPayrollSummaryReport({
            workplaceId,
            ...filters,
          });
          break;
        case "payroll-detailed":
          data = await this.getDetailedPayrollReport({
            workplaceId,
            ...filters,
          });
          break;
        case "attendance-summary":
          data = await this.getAttendanceSummaryReport({
            workplaceId,
            ...filters,
          });
          break;
        case "timesheet":
          data = await this.getTimesheetReport({ workplaceId, ...filters });
          break;
        case "overtime":
          data = await this.getOvertimeReport({ workplaceId, ...filters });
          break;
        case "leave-summary":
          data = await this.getLeaveSummaryReport({ workplaceId, ...filters });
          break;
        case "leave-balance":
          data = await this.getLeaveBalanceReport({ workplaceId, ...filters });
          break;
        case "productivity":
          data = await this.getProductivityReport({ workplaceId, ...filters });
          break;
        case "labor-cost":
          data = await this.getLaborCostReport({ workplaceId, ...filters });
          break;
        case "compliance-audit":
          data = await this.getComplianceAuditReport({
            workplaceId,
            ...filters,
          });
          break;
        case "fairwork-compliance":
          data = await this.getFairWorkComplianceReport({
            workplaceId,
            ...filters,
          });
          break;
        case "scheduling-utilization":
          data = await this.getSchedulingUtilizationReport({
            workplaceId,
            ...filters,
          });
          break;
        case "employee-detailed":
          const timeZone = (await getTimezone(workplaceId)) || "Australia/Melbourne";
          const reportData = await this.getEmployeeDetailedReport({
            workplaceId,
            ...filters,
          }, timeZone);
          // Flatten the data for CSV export with timezone-formatted dates and times
          data = [];
          reportData.employees.forEach((employee: any) => {
            employee.shifts.forEach((shift: any) => {
              // Format UTC timestamps to workplace timezone
              const startTimeInTz = moment.utc(shift.startTime).tz(timeZone);
              const finishTimeInTz = moment.utc(shift.finishTime).tz(timeZone);

              // Create breakdown summary for CSV
              let breakdownSummary = '';
              if (shift.breakdown && shift.breakdown.length > 0) {
                const specialRates = shift.breakdown.filter((item: any) => item.type !== 'regular');
                if (specialRates.length > 0) {
                  breakdownSummary = specialRates.map((item: any) => {
                    const rate = Number(item.rate) || 0;
                    const hours = Number(item.hours) || 0;
                    const amount = Number(item.amount) || 0;
                    return `${item.description}: ${hours.toFixed(2)}h @ $${rate.toFixed(2)}/h = $${amount.toFixed(2)}`;
                  }).join('; ');
                }
              }

              data.push({
                employeeName: employee.employeeName,
                totalShifts: employee.totalShifts,
                totalHours: employee.totalHours,
                totalCost: employee.totalCost,
                ...shift,
                // Override with correct rates based on employee's actual pay rate type
                // Override with correct rates based on employee's actual pay rate type
                hourlyRate: (employee.payRateType || '').toLowerCase() === 'daily' ? shift.dayRate :
                  (employee.payRateType || '').toLowerCase() === 'salary' ? shift.salary :
                    shift.originalHourlyRate,
                date: startTimeInTz.format('YYYY-MM-DD'),
                startTime: startTimeInTz.format('h:mm A'),
                finishTime: finishTimeInTz.format('h:mm A'),
                breakdownSummary: breakdownSummary || 'Standard Rate Only'
              });
            });
          });
          break;
        default:
          throw new Error(`Unknown report type: ${reportType}`);
      }

      // Convert to CSV format
      if (data.length === 0) {
        return "No data available for the selected criteria";
      }

      const headers = Object.keys(data[0]);
      const csvHeaders = headers.join(",");

      const csvRows = data.map((row) =>
        headers
          .map((header) => {
            const value = row[header];
            // Handle null/undefined values and escape quotes
            if (value === null || value === undefined) return "";
            if (typeof value === "string" && value.includes(",")) {
              return `"${value.replace(/"/g, '""')}"`;
            }
            return value;
          })
          .join(","),
      );

      return [csvHeaders, ...csvRows].join("\n");
    } catch (error) {
      console.error("Error exporting report:", error);
      throw error;
    }
  }

  async handleChargebeeWebhook(webhook: any, event: string) {
    console.log(
      "🚀 ~ DatabaseStorage ~ handleChargebeeWebhook ~ webhook:",
      webhook,
    );
    const statusMap: Record<string, string> = {
      future: "future",
      in_trial: "trial",
      active: "active",
      non_renewing: "non_renewing",
      paused: "paused",
      cancelled: "cancelled",
      transferred: "transferred",
      expired: "expired", // optional fallback
      past_due: "past_due", // optional fallback
    };

    // ---------------- SUBSCRIPTION CHANGED ----------------
    if (event === "subscription_changed") {
      const getPlanDetail = (chargebeePlanDetail: string) => {
        const data = [
          { id: "shiftpro-business-aud", value: "Business", plan_id: 3 },
          { id: "shiftpro-starter-aud", value: "Starter", plan_id: 2 },
        ];

        const match = data.find((item) =>
          chargebeePlanDetail.includes(item.id),
        );
        if (match) return { value: match.value, plan_id: match.plan_id };

        const parts = chargebeePlanDetail.split("-");
        const name = parts[1];

        return {
          value: name
            ? name.charAt(0).toUpperCase() + name.slice(1)
            : "Unknown Plan",
          plan_id: null,
        };
      };

      const { plan_id, value } = getPlanDetail(
        webhook.subscription.subscription_items[0].item_price_id,
      );

      // Fetch subscription
      const existingResult = await db
        .select()
        .from(subscriptions)
        .where(
          eq(subscriptions.chargebeeSubscriptionId, webhook.subscription.id),
        )
        .execute();

      const existing = existingResult[0] ?? null;

      const status = webhook.subscription.status
        ? webhook.subscription.status
        : existing?.status;

      const subscriptionData = {
        planName: value ?? existing?.planName,
        planId: plan_id ?? existing?.planId,
        status,
        billingCycle:
          webhook.subscription.billing_period_unit === "month"
            ? "monthly"
            : webhook.subscription.billing_period_unit === "year"
              ? "annual"
              : existing?.billingCycle,
        unitPrice: webhook.subscription.subscription_items?.[0]
          ?.unit_price_in_decimal
          ? parseFloat(
            webhook.subscription.subscription_items[0].unit_price_in_decimal,
          )
          : existing?.unitPrice,
        currency: webhook.subscription.currency_code ?? existing?.currency,
        trialStart: webhook.subscription.trial_start
          ? new Date(webhook.subscription.trial_start * 1000)
          : existing?.trialStart,
        trialEnd: webhook.subscription.trial_end
          ? new Date(webhook.subscription.trial_end * 1000)
          : existing?.trialEnd,
        currentTermStart: webhook.subscription.current_term_start
          ? new Date(webhook.subscription.current_term_start * 1000)
          : existing?.currentTermStart,
        currentTermEnd: webhook.subscription.current_term_end
          ? new Date(webhook.subscription.current_term_end * 1000)
          : existing?.currentTermEnd,
        nextBillingAt: webhook.subscription.next_billing_at
          ? new Date(webhook.subscription.next_billing_at * 1000)
          : existing?.nextBillingAt,
        cancelledAt: webhook.subscription.cancelled_at
          ? new Date(webhook.subscription.cancelled_at * 1000)
          : existing?.cancelledAt,
        updatedAt: new Date(),
      };

      console.log(
        "🚀 ~ handleChargebeeWebhook ~ subscriptionData:",
        subscriptionData,
      );

      if (existing) {
        await db
          .update(subscriptions)
          .set(subscriptionData)
          .where(
            eq(subscriptions.chargebeeSubscriptionId, webhook.subscription.id),
          );
      }
      return;
    }

    // ---------------- SUBSCRIPTION DELETED ----------------
    if (event === "subscription_deleted") {
      const existingResult = await db
        .select()
        .from(subscriptions)
        .where(
          and(
            eq(subscriptions.chargebeeSubscriptionId, webhook.subscription.id),
            eq(
              subscriptions.chargebeeCustomerId,
              webhook.subscription.customer_id,
            ),
          ),
        )
        .execute();

      const existing = existingResult[0] ?? null;

      if (existing) {
        await db.delete(subscriptions).where(eq(subscriptions.id, existing.id));
        console.log(
          `🗑 Deleted subscription ${existing.id} for customer ${webhook.subscription.customer_id}`,
        );
      } else {
        console.log(
          `⚠️ Subscription not found for id=${webhook.subscription.id}, customer=${webhook.subscription.customer_id}`,
        );
      }
      return;
    }

    // ---------------- SUBSCRIPTION CANCELLED ----------------
    if (event === "subscription_cancelled") {
      const existingResult = await db
        .select()
        .from(subscriptions)
        .where(
          eq(subscriptions.chargebeeSubscriptionId, webhook.subscription.id),
        )
        .execute();

      const existing = existingResult[0] ?? null;

      const subscriptionData = {
        status: webhook.subscription.status
          ? webhook.subscription.status
          : existing?.status,
        cancelledAt: webhook.subscription.cancelled_at
          ? new Date(webhook.subscription.cancelled_at * 1000)
          : existing?.cancelledAt,
        updatedAt: new Date(),
      };

      if (existing) {
        await db
          .update(subscriptions)
          .set(subscriptionData)
          .where(
            eq(subscriptions.chargebeeSubscriptionId, webhook.subscription.id),
          );
      }
      return;
    }

    // ---------------- INVOICE GENERATED ----------------
    if (event === "invoice_generated") {
      try {
        const invoice = webhook.invoice;

        const existingSubscriptionResult = await db
          .select()
          .from(subscriptions)
          .where(
            eq(subscriptions.chargebeeSubscriptionId, invoice.subscription_id),
          )
          .execute();

        const subscription = existingSubscriptionResult[0];

        if (!subscription) {
          console.log(
            `⚠️ Subscription not found for subscription_id=${invoice.subscription_id}`,
          );
          return;
        }

        const invoiceData = {
          subscriptionId: subscription.id,
          chargebeeInvoiceId: invoice.id,
          invoiceNumber: invoice.invoice_number ?? null,
          status: invoice.status ?? "pending",
          amount: invoice.total ? invoice.total / 100 : 0,
          taxAmount: invoice.tax ? invoice.tax / 100 : 0,
          total: invoice.total ? invoice.total / 100 : 0,
          currency: invoice.currency_code ?? subscription.currency,
          invoiceDate: invoice.date
            ? new Date(invoice.date * 1000)
            : new Date(),
          dueDate: invoice.due_date
            ? new Date(invoice.due_date * 1000)
            : new Date(),
          paidAt: invoice.paid_at ? new Date(invoice.paid_at * 1000) : null,
          lineItems: invoice.line_items ?? [],
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        console.log("🚀 ~ handleChargebeeWebhook ~ invoiceData:", invoiceData);

        await db.insert(invoices).values(invoiceData);
        console.log(
          `✅ Invoice ${invoice.id} saved for subscription ${subscription.id}`,
        );
      } catch (error) {
        console.error("❌ Failed to handle invoice_generated webhook:", error);
      }
    }

    // ---------------- INVOICE UPDATED ----------------
    if (event === "invoice_updated") {
      try {
        const invoice = webhook.invoice;

        // Find subscription from invoice.subscription_id
        const existingSubscriptionResult = await db
          .select()
          .from(subscriptions)
          .where(
            eq(subscriptions.chargebeeSubscriptionId, invoice.subscription_id),
          )
          .execute();

        const subscription = existingSubscriptionResult[0];

        if (!subscription) {
          console.log(
            `⚠️ Subscription not found for subscription_id=${invoice.subscription_id}`,
          );
          return;
        }

        // Check if invoice already exists in DB
        const existingInvoiceResult = await db
          .select()
          .from(invoices)
          .where(eq(invoices.chargebeeInvoiceId, invoice.id))
          .execute();

        const existingInvoice = existingInvoiceResult[0];

        const invoiceData = {
          subscriptionId: subscription.id,
          chargebeeInvoiceId: invoice.id,
          invoiceNumber:
            invoice.invoice_number ?? existingInvoice?.invoiceNumber ?? null,
          status: invoice.status ?? existingInvoice?.status ?? "pending",
          amount: invoice.total
            ? invoice.total / 100
            : (existingInvoice?.amount ?? 0),
          taxAmount: invoice.tax
            ? invoice.tax / 100
            : (existingInvoice?.taxAmount ?? 0),
          total: invoice.total
            ? invoice.total / 100
            : (existingInvoice?.total ?? 0),
          currency: invoice.currency_code ?? subscription.currency,
          invoiceDate: invoice.date
            ? new Date(invoice.date * 1000)
            : (existingInvoice?.invoiceDate ?? new Date()),
          dueDate: invoice.due_date
            ? new Date(invoice.due_date * 1000)
            : (existingInvoice?.dueDate ?? new Date()),
          paidAt: invoice.paid_at
            ? new Date(invoice.paid_at * 1000)
            : (existingInvoice?.paidAt ?? null),
          lineItems: invoice.line_items ?? existingInvoice?.lineItems ?? [],
          updatedAt: new Date(),
        };

        if (existingInvoice) {
          // Update existing invoice
          await db
            .update(invoices)
            .set(invoiceData)
            .where(eq(invoices.chargebeeInvoiceId, invoice.id));
          console.log(
            `♻️ Invoice ${invoice.id} updated for subscription ${subscription.id}`,
          );
        } else {
          // Insert if invoice not found (edge case)
          invoiceData.createdAt = new Date();
          await db.insert(invoices).values(invoiceData);
          console.log(
            `🆕 Invoice ${invoice.id} inserted (via invoice_updated) for subscription ${subscription.id}`,
          );
        }
      } catch (error) {
        console.error("❌ Failed to handle invoice_updated webhook:", error);
      }
    }
  }

  async getSubplan(
    workplaceId: number,
  ): Promise<{ planName: string; planId: number } | null> {
    const sub = await db
      .select({
        planName: subscriptions.planName,
        planId: subscriptions.planId,
      })
      .from(subscriptions)
      .where(eq(subscriptions.workplaceId, workplaceId))
      .limit(1);
    console.log("🚀 ~ DatabaseStorage ~ getSubplan ~ sub:", sub);

    if (sub.length > 0) {
      return sub[0];
    }

    return null; // no subscription
  }

  async insertPayrollExceptionBreakdown(
    payrollRecordId: number,
    appliedExceptions: {
      exceptionId: number;
      description: string;
      code?: string;
      rate: number;
      rateType: string;
      hours: number;
      amount: number;
    }[],
  ) {
    // Nothing to insert
    if (!appliedExceptions || appliedExceptions.length === 0) {
      return [];
    }

    const values = appliedExceptions.map((ex) => ({
      payrollRecordId,
      exceptionId: ex.exceptionId,
      exceptionDescription: ex.description,
      exceptionCode: ex.code || null,
      rate: ex.rate,
      rateType: ex.rateType,
      hours: ex.hours,
      amount: ex.amount,
    }));

    const result = await db
      .insert(payrollExceptionBreakdown)
      .values(values)
      .returning();

    return result;
  }



  async isPlanAccessible(workplaceId: number): Promise<{
    isPlanAccessible: boolean;
    status: "active" | "trial_warning" | "blocked" | "no_subscription";
    planId?: number;
    planName?: string;
    totalPaymentMethods?: number;
    invoiceStatus?: string;
    subscriptionStatus?: string; // new key
  }> {
    const [subscription] = await db
      .select({
        id: subscriptions.id,
        planId: subscriptions.planId,
        planName: subscriptions.planName,
        status: subscriptions.status,
        chargebeeCustomerId: subscriptions.chargebeeCustomerId,
        chargebeeSubscriptionId: subscriptions.chargebeeSubscriptionId,
      })
      .from(subscriptions)
      .where(eq(subscriptions.workplaceId, workplaceId))
      .limit(1);

    if (!subscription) {
      return { isPlanAccessible: false, status: "no_subscription" };
    }

    console.log("🚀 ~ isPlanAccessible ~ subscription:", subscription);

    // Fetch payment methods
    const paymentMethods = await chargebeeService.getPaymentMethods(
      subscription.chargebeeCustomerId,
    );
    const methodCount = paymentMethods?.methodCount ?? 0;

    // Non-trial subscription with no payment → blocked
    if (methodCount === 0 && subscription.status !== "in_trial") {
      return {
        isPlanAccessible: false,
        status: "blocked",
        planId: subscription.planId,
        planName: subscription.planName,
        totalPaymentMethods: methodCount,
        subscriptionStatus: subscription.status,
      };
    }

    // Trial subscription with no payment → warning
    if (methodCount === 0 && subscription.status === "in_trial") {
      return {
        isPlanAccessible: true,
        status: "trial_warning",
        planId: subscription.planId,
        planName: subscription.planName,
        totalPaymentMethods: methodCount,
        subscriptionStatus: subscription.status,
      };
    }

    // Payment exists → check subscription status
    const allowedStatuses = ["active", "in_trial", "non_renewing"];
    const hasAccess = allowedStatuses.includes(subscription.status);

    // --- Third Layer: Invoice Status ---
    let invoiceStatus: string | undefined;
    try {
      const invoices = await this.getInvoicesBySubscriptionId(subscription.id);
      if (invoices && invoices.length > 0) {
        // Sort by updated_at descending and take the latest invoice
        invoices.sort((a, b) => b.updated_at - a.updated_at);
        invoiceStatus = invoices[0].status; // latest invoice status
      }
    } catch (err) {
      console.error("Error fetching invoices:", err);
    }

    return {
      isPlanAccessible: hasAccess,
      status: hasAccess ? "active" : "blocked",
      planId: subscription.planId,
      planName: subscription.planName,
      totalPaymentMethods: methodCount,
      invoiceStatus,
      subscriptionStatus: subscription.status, // new key
    };
  }

  async isReminderSent(shiftId: number, shiftStartTime: Date): Promise<boolean> {
    const [shift] = await db
      .select({ reminderSentAt: shifts.reminderSentAt })
      .from(shifts)
      .where(eq(shifts.id, shiftId))
      .limit(1);

    if (!shift?.reminderSentAt) return false;

    // IMPORTANT: reminderSentAt now stores "startTime for which reminder was sent"
    return new Date(shift.reminderSentAt).getTime() === shiftStartTime.getTime();
  }

  async markReminderSent(shiftId: number, shiftStartTime: Date): Promise<void> {
    // IMPORTANT: store shiftStartTime (UTC) not "now"
    await db
      .update(shifts)
      .set({ reminderSentAt: shiftStartTime })
      .where(eq(shifts.id, shiftId));
  }
}

export const storage = new DatabaseStorage();
