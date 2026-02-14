import { pgTable, text, serial, integer, boolean, timestamp, decimal, jsonb, real, varchar, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Workplaces table for multi-tenant support
export const workplaces = pgTable("workplaces", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  numberOfEmployees: integer("number_of_employees"),
  contactNumber: text("contact_number"),
  streetAddress: text("street_address"),
  city: text("city"),
  state: text("state"),
  country: text("country"),
  postcode: text("postcode"),
  industry: text("industry").default("retail"),
  address: text("address"), // Keep for backward compatibility
  phone: text("phone"), // Keep for backward compatibility
  email: text("email"),
  settings: jsonb("settings").default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Users table for authentication and basic user info
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  workplaceId: integer("workplace_id").references(() => workplaces.id),
  username: text("username"),
  email: text("email").notNull().unique(),
  password: text("password"),
  googleId: text("google_id").unique(),
  firstName: text("first_name"),
  lastName: text("last_name"),
  profilePicture: text("profile_picture"),
  authProvider: text("auth_provider").notNull().default("local"), // local, google
  role: text("role").notNull().default("employee"), // super_admin, workspace_admin, manager, employee
  isActive: boolean("is_active").default(true),
  lastLoginAt: timestamp("last_login_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Employees table for detailed employee information
export const employees = pgTable("employees", {
  id: serial("id").primaryKey(),
  workplaceId: integer("workplace_id").references(() => workplaces.id).notNull(),
  userId: integer("user_id").references(() => users.id),
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  phone: text("phone"),
  address: text("address"),
  emergencyContact: text("emergency_contact"),
  employmentType: text("employment_type").notNull(), // full-time, part-time, casual
  
  // Pay rate fields - only one should be used based on payRateType
  hourlyRate: decimal("hourly_rate", { precision: 10, scale: 2 }),
  dayRate: decimal("day_rate", { precision: 10, scale: 2 }),
  salary: decimal("salary", { precision: 10, scale: 2 }), // Annual salary
  payRateType: text("pay_rate_type").notNull().default("hourly"), // hourly, daily, salary
  
  // Additional pay fields
  taxRate: decimal("tax_rate", { precision: 5, scale: 2 }).default('20.00'), // Tax rate percentage
  chargeOutRate: decimal("charge_out_rate", { precision: 10, scale: 2 }), // Client billing rate
  
  // Leave allowances (in days)
  holidayAllowance: integer("holiday_allowance").default(20), // Annual leave days
  sickAllowance: integer("sick_allowance").default(10), // Sick leave days
  
  // Existing fields
  weeklyHours: integer("weekly_hours").default(0),
  profilePhoto: text("profile_photo"), // URL to employee profile photo
  clockInPin: text("clock_in_pin"), // 4-digit PIN for clock in/out
  fingerprintData: text("fingerprint_data"), // Biometric fingerprint data (encrypted)
  faceIdData: text("face_id_data"), // Face recognition data (encrypted)
  position: text("position").notNull(),
  department: text("department"),
  locationId: integer("location_id").references(() => locations.id),
  startDate: timestamp("start_date").notNull(),
  isActive: boolean("is_active").default(true),
  availabilityData: jsonb("availability_data"), // JSON object for weekly availability

  overtimeRate: decimal("overtime_rate", { precision: 10, scale: 2 }), // Overtime rate
  holidayRate: decimal("holiday_rate", { precision: 10, scale: 2 }), // Holiday rate
  
});

// Locations/Sites table
export const locations = pgTable("locations", {
  id: serial("id").primaryKey(),
  workplaceId: integer("workplace_id").references(() => workplaces.id).notNull(),
  name: text("name").notNull(),
  address: text("address").notNull(),
  phone: text("phone"),
  managerIds: text("manager_ids").array(), // Array of user IDs who can manage this location
  isActive: boolean("is_active").default(true),
});

export const departments = pgTable("departments", {
  id: serial("id").primaryKey(),
  workplaceId: integer("workplace_id").references(() => workplaces.id).notNull(),
  name: text("name").notNull(),
  description: text("description"),
  locationId: integer("location_id").references(() => locations.id),
  isActive: boolean("is_active").default(true),
}, (table) => ({
  // Department names must be unique within each workplace
  nameWorkplaceUnique: unique("departments_name_workplace_unique").on(table.name, table.workplaceId),
}));

// Shifts table
export const shifts = pgTable("shifts", {
  id: serial("id").primaryKey(),
  workplaceId: integer("workplace_id").references(() => workplaces.id).notNull(),
  employeeId: integer("employee_id").references(() => employees.id),
  locationId: integer("location_id").references(() => locations.id),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
  breakMinutes: integer("break_minutes").default(30),
  shiftTypeId: integer("shift_type_id").references(() => shiftTypes.id).notNull(),
  status: text("status").default("Scheduled"), // Scheduled, Confirmed, Pending, Cancelled
  notes: text("notes"),
  hourlyRate: decimal("hourly_rate", { precision: 10, scale: 2 }),
  reminderSentAt: timestamp("reminder_sent_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Time entries for clock in/out
export const timeEntries = pgTable("time_entries", {
  id: serial("id").primaryKey(),
  workplaceId: integer("workplace_id").references(() => workplaces.id).notNull(),
  employeeId: integer("employee_id").references(() => employees.id),
  shiftId: integer("shift_id").references(() => shifts.id),
  clockIn: timestamp("clock_in").notNull(),
  clockOut: timestamp("clock_out"),
  breakStart: timestamp("break_start"),
  breakEnd: timestamp("break_end"),
  breakMinutes: integer("break_minutes").default(0),
  location: text("location"),
  notes: text("notes"),
  status: text("status").default("active"), // active, on_break, completed, approved
  clockInMethod: text("clock_in_method"), // pin, face_scan
  clockOutMethod: text("clock_out_method"), // pin, face_scan
  deviceId: text("device_id"), // ID of the device used for clock in/out
  locationId: integer("location_id").references(() => locations.id), // Location where clock in/out happened
  
  // Approval fields
  isApproved: boolean("is_approved").default(false),
  approvedBy: integer("approved_by").references(() => users.id),
  approvedAt: timestamp("approved_at"),
  approvalNotes: text("approval_notes"),
  
  // Approved time entries (can be different from actual clock times)
  approvedClockIn: timestamp("approved_clock_in"),
  approvedClockOut: timestamp("approved_clock_out"),
  approvedBreakMinutes: integer("approved_break_minutes"),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  clockInLatitude: decimal("clock_in_latitude", { precision: 10, scale: 7 }),
  clockInLongitude: decimal("clock_in_longitude", { precision: 10, scale: 7 }),
  clockOutLatitude: decimal("clock_out_latitude", { precision: 10, scale: 7 }),
  clockOutLongitude: decimal("clock_out_longitude", { precision: 10, scale: 7 }),
 
});

export const leaveRequests = pgTable("leave_requests", {
  id: serial("id").primaryKey(),
  workplaceId: integer("workplace_id").references(() => workplaces.id).notNull(),
  employeeId: integer("employee_id").references(() => employees.id).notNull(),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  leaveType: text("leave_type").notNull(), // annual, sick, personal, etc.
  status: text("status").notNull().default("pending"), // pending, approved, rejected
  reason: text("reason"),
  approvedBy: integer("approved_by").references(() => users.id),
  approvedAt: timestamp("approved_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const notifications = pgTable("notifications", {
  id: serial("id").primaryKey(),
  workplaceId: integer("workplace_id").references(() => workplaces.id).notNull(),
  userId: integer("user_id").references(() => users.id).notNull(),
  type: text("type").notNull(), // shift_reminder, schedule_published, leave_approved, etc.
  title: text("title").notNull(),
  message: text("message").notNull(),
  isRead: boolean("is_read").default(false),
  data: text("data"), // JSON data for notification context
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const payrollPeriods = pgTable("payroll_periods", {
  id: serial("id").primaryKey(),
  workplaceId: integer("workplace_id").references(() => workplaces.id).notNull(),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  payDate: timestamp("pay_date").notNull(),
  status: text("status").notNull().default("draft"), // draft, calculated, processed, exported
  totalEmployees: integer("total_employees").default(0),
  totalRegularHours: real("total_regular_hours").default(0),
  totalOvertimeHours: real("total_overtime_hours").default(0),
  totalHolidayHours: real("total_holiday_hours").default(0),
  totalExceptionHours: real("total_exception_hours").default(0),
  totalGrossPay: real("total_gross_pay").default(0),
  exportedAt: timestamp("exported_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const payrollRecords = pgTable("payroll_records", {
  id: serial("id").primaryKey(),
  periodId: integer("period_id").references(() => payrollPeriods.id).notNull(),
  employeeId: integer("employee_id").references(() => employees.id).notNull(),
  regularHours: real("regular_hours").notNull().default(0),
  overtimeHours: real("overtime_hours").notNull().default(0),
  exceptionHours: real("exception_hours").notNull().default(0),
  holidayHours: real("holiday_penalty_hours").notNull().default(0),
  holidayHoursRate: real("holiday_hours").notNull().default(0),
  sickHours: real("sick_hours").notNull().default(0),
  grossPay: real("gross_pay").notNull().default(0),
  taxDeductions: real("tax_deductions").notNull().default(0),
  netPay: real("net_pay").notNull().default(0),
  status: text("status").notNull().default("draft"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});



export const shiftSwaps = pgTable("shift_swaps", {
  id: serial("id").primaryKey(),
  workplaceId: integer("workplace_id").references(() => workplaces.id).notNull(),
  shiftId: integer("shift_id").references(() => shifts.id).notNull(),
  requesterId: integer("requester_id").references(() => employees.id).notNull(),
  targetId: integer("target_id").references(() => employees.id),
  status: text("status").notNull().default("pending"), // pending, approved, rejected
  reason: text("reason"),
  approvedBy: integer("approved_by").references(() => users.id),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

// Shift templates for recurring schedules
export const shiftTemplates = pgTable("shift_templates", {
  id: serial("id").primaryKey(),
  workplaceId: integer("workplace_id").references(() => workplaces.id).notNull(),
  name: text("name").notNull(),
  locationId: integer("location_id").references(() => locations.id),
  templateData: jsonb("template_data").notNull(), // JSON structure of the template
  category: text("category").notNull().default("full-day"), // full-day, half-day, casual, split
  description: text("description"),
  isActive: boolean("is_active").default(true),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Settings for workplace configuration
export const settings = pgTable("settings", {
  id: serial("id").primaryKey(),
  workplaceId: integer("workplace_id").notNull().references(() => workplaces.id, { onDelete: "cascade" }),
  category: varchar("category", { length: 50 }).notNull(),
  settingKey: varchar("setting_key", { length: 100 }).notNull(),
  settingValue: jsonb("setting_value").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Role permissions for fine-grained access control
export const rolePermissions = pgTable("role_permissions", {
  id: serial("id").primaryKey(),
  role: text("role").notNull(), // super_admin, workspace_admin, manager, employee
  resource: text("resource").notNull(), // employees, shifts, payroll, settings, etc.
  action: text("action").notNull(), // create, read, update, delete, manage
  allowed: boolean("allowed").default(true),
});

// Custom shift types for each workplace
export const shiftTypes = pgTable("shift_types", {
  id: serial("id").primaryKey(),
  workplaceId: integer("workplace_id").references(() => workplaces.id).notNull(),
  name: text("name").notNull(),
  label: text("label").notNull(),
  color: text("color").notNull().default("bg-blue-100 text-blue-800 border-blue-200"),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  // Shift type names must be unique within each workplace
  nameWorkplaceUnique: unique("shift_types_name_workplace_unique").on(table.name, table.workplaceId),
}));

// Public holidays for each workplace
export const publicHolidays = pgTable("public_holidays", {
  id: serial("id").primaryKey(),
  workplaceId: integer("workplace_id").references(() => workplaces.id).notNull(),
  name: varchar("name", { length: 255 }).notNull(),
  date: timestamp("date", { mode: 'date' }).notNull(),
  year: integer("year").notNull(),
  isRecurring: boolean("is_recurring").default(false), // For holidays that repeat annually
  holidayType: varchar("holiday_type", { length: 50 }).notNull().default("national"), // national, state, local, workplace
  description: text("description"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (table) => ({
  // Prevent duplicate holidays for the same date in a workplace
  dateWorkplaceUnique: unique("public_holidays_date_workplace_unique").on(table.date, table.workplaceId),
}));

// Pay rate exceptions for employees
export const payRateExceptions = pgTable("pay_rate_exceptions", {
  id: serial("id").primaryKey(),
  employeeId: integer("employee_id").references(() => employees.id).notNull(),
  workplaceId: integer("workplace_id").references(() => workplaces.id).notNull(),
  
  // Exception details
  description: text("description").notNull(),
  code: text("code"), // Optional code for the exception
  rate: decimal("rate", { precision: 10, scale: 2 }).notNull(),
  rateType: text("rate_type").notNull().default("hourly"), // hourly, daily, fixed
  
  // Conditions for when this exception applies
  dayOfWeek: text("day_of_week"), // monday, tuesday, etc. or null for any day
  timeStart: text("time_start"), // HH:MM format or null for any time
  timeEnd: text("time_end"), // HH:MM format or null for any time
  locationId: integer("location_id").references(() => locations.id), // Specific location or null for any
  departmentId: integer("department_id").references(() => departments.id), // Specific department or null for any
  
  // Date range for the exception
  startDate: timestamp("start_date"), // When this exception starts (null for open-ended)
  endDate: timestamp("end_date"), // When this exception ends (null for open-ended)
  
  // Additional conditions
  minAge: integer("min_age"), // Minimum age for this rate
  maxAge: integer("max_age"), // Maximum age for this rate
  splitShifts: boolean("split_shifts").default(false), // Apply to split shifts
  
  // Priority (higher number = higher priority when multiple exceptions match)
  priority: integer("priority").default(0),
  
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Billing plans table
export const billingPlans = pgTable("billing_plans", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  
  // Pricing
  monthlyPrice: decimal("monthly_price", { precision: 10, scale: 2 }).notNull(),
  annualPrice: decimal("annual_price", { precision: 10, scale: 2 }).notNull(),
  currency: text("currency").default("AUD"),
  
  // Limits and features
  employeeLimit: integer("employee_limit").notNull(),
  locationLimit: integer("location_limit").default(1),
  
  // Data retention
  dataRetentionWeeks: integer("data_retention_weeks").default(1),
  historyDataYears: integer("history_data_years").default(1),
  forwardPlanningYears: integer("forward_planning_years").default(1),
  
  // Feature flags
  easyScheduling: boolean("easy_scheduling").default(true),
  timeClocking: boolean("time_clocking").default(true),
  timesheets: boolean("timesheets").default(true),
  mobileApp: boolean("mobile_app").default(true),
  shiftReminders: boolean("shift_reminders").default(true),
  employeePortal: boolean("employee_portal").default(false),
  managersLimit: integer("managers_limit").default(1),
  facilitiesLimit: integer("facilities_limit").default(1),
  adminUsers: integer("admin_users").default(1),
  
  // Advanced features
  reportsAdvanced: boolean("reports_advanced").default(false),
  historicalData: boolean("historical_data").default(false),
  onScreenEditor: boolean("on_screen_editor").default(false),
  notifications: text("notifications").default("Email, Push, SMS, Slack"),
  emailIntegration: boolean("email_integration").default(false),
  documentStorage: text("document_storage").default("10MB"),
  integrations: boolean("integrations").default(false),
  singleSignOn: boolean("single_sign_on").default(false),
  realTimeReporting: boolean("real_time_reporting").default(false),
  
  // Professional features
  voiceBoard: boolean("voice_board").default(false),
  roleLeaveManagement: boolean("role_leave_management").default(false),
  payrollCalculation: boolean("payroll_calculation").default(false),
  locationReporting: boolean("location_reporting").default(false),
  geofencing: boolean("geofencing").default(false),
  activityLogs: boolean("activity_logs").default(false),
  
  // Chargebee integration
  chargebeePlanId: text("chargebee_plan_id"),
  chargebeePlanIdAnnual: text("chargebee_plan_id_annual"),
  
  // Plan metadata
  isPopular: boolean("is_popular").default(false),
  isActive: boolean("is_active").default(true),
  sortOrder: integer("sort_order").default(0),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Subscription and billing tables
export const subscriptions = pgTable("subscriptions", {
  id: serial("id").primaryKey(),
  workplaceId: integer("workplace_id").references(() => workplaces.id).notNull().unique(), // One subscription per workplace
  chargebeeCustomerId: text("chargebee_customer_id").unique(),
  chargebeeSubscriptionId: text("chargebee_subscription_id").unique(),
  
  // Plan details
  planId: integer("plan_id").references(() => billingPlans.id).notNull(), // reference to billing_plans table
  planName: text("plan_name").notNull(),
  billingCycle: varchar("billing_cycle").default("monthly"), // monthly, annual
  
  // Status and dates
  status: varchar("status").notNull().default("trial"), // trial, active, cancelled, expired, past_due
  trialStart: timestamp("trial_start"),
  trialEnd: timestamp("trial_end"),
  currentTermStart: timestamp("current_term_start"),
  currentTermEnd: timestamp("current_term_end"),
  nextBillingAt: timestamp("next_billing_at"),
  cancelledAt: timestamp("cancelled_at"),
  
  // Pricing
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }),
  currency: text("currency").default("AUD"),
  
  // Usage and limits based on plan
  employeeLimit: integer("employee_limit"), // Max employees allowed
  locationLimit: integer("location_limit").default(1), // Max locations allowed
  
  // Billing details
  billingAddress: jsonb("billing_address"), // Address information
  paymentMethod: jsonb("payment_method"), // Payment method details
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(),
  subscriptionId: integer("subscription_id").references(() => subscriptions.id).notNull(),
  chargebeeInvoiceId: text("chargebee_invoice_id").unique().notNull(),
  
  // Invoice details
  invoiceNumber: text("invoice_number"),
  status: varchar("status").default("draft").notNull(), // paid, pending, overdue, void
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  total: decimal("total", { precision: 10, scale: 2 }),
  currency: varchar("currency").default("AUD"),
  
  // Dates
  invoiceDate: timestamp("invoice_date").notNull(),
  dueDate: timestamp("due_date").notNull(),
  paidAt: timestamp("paid_at"),
  
  // Additional data
  lineItems: jsonb("line_items"), // Invoice line items
  taxAmount: decimal("tax_amount", { precision: 10, scale: 2 }),
  
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const payrollExceptionBreakdown = pgTable(
  "payroll_exception_breakdown",
  {
    id: serial("id").primaryKey(),

    payrollRecordId: integer("payroll_record_id")
      .references(() => payrollRecords.id, { onDelete: "cascade" })
      .notNull(),

    exceptionId: integer("exception_id")
      .references(() => payRateExceptions.id),

    // Snapshot fields (VERY IMPORTANT)
    exceptionDescription: text("exception_description").notNull(),
    exceptionCode: text("exception_code"),

    rate: decimal("rate", { precision: 10, scale: 2 }).notNull(),
    rateType: text("rate_type").notNull(), // hourly | daily | fixed

    // Aggregated values for the payroll period
    hours: real("hours").notNull().default(0),
    amount: real("amount").notNull().default(0), 
    isDeleted: boolean("is_deleted").default(false).notNull(),

    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (table) => ({
    // One row per exception per payroll record
    payrollExceptionUnique: unique(
      "payroll_exception_unique"
    ).on(table.payrollRecordId, table.exceptionId),
  })
);


// Password reset tokens table for forget password functionality
export const passwordResetTokens = pgTable("password_reset_tokens", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").references(() => users.id).notNull(),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  isUsed: boolean("is_used").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Relations
export const workplacesRelations = relations(workplaces, ({ one, many }) => ({
  users: many(users),
  employees: many(employees),
  locations: many(locations),
  departments: many(departments),
  shifts: many(shifts),
  timeEntries: many(timeEntries),
  leaveRequests: many(leaveRequests),
  notifications: many(notifications),
  payrollPeriods: many(payrollPeriods),
  shiftSwaps: many(shiftSwaps),
  shiftTemplates: many(shiftTemplates),
  settings: many(settings),
  shiftTypes: many(shiftTypes),
  publicHolidays: many(publicHolidays),
  payRateExceptions: many(payRateExceptions),
  subscription: one(subscriptions),
}));

export const usersRelations = relations(users, ({ one, many }) => ({
  workplace: one(workplaces, {
    fields: [users.workplaceId],
    references: [workplaces.id],
  }),
  employee: one(employees, {
    fields: [users.id],
    references: [employees.userId],
  }),
  leaveApprovals: many(leaveRequests, { relationName: "approver" }),
  createdTemplates: many(shiftTemplates, { relationName: "creator" }),
}));

export const employeesRelations = relations(employees, ({ one, many }) => ({
  user: one(users, {
    fields: [employees.userId],
    references: [users.id],
  }),
  shifts: many(shifts),
  timeEntries: many(timeEntries),
  leaveRequests: many(leaveRequests),
  payRateExceptions: many(payRateExceptions),
}));

export const locationsRelations = relations(locations, ({ many }) => ({
  shifts: many(shifts),
  departments: many(departments),
  templates: many(shiftTemplates),
}));

export const departmentsRelations = relations(departments, ({ one }) => ({
  location: one(locations, {
    fields: [departments.locationId],
    references: [locations.id],
  }),
}));

export const shiftsRelations = relations(shifts, ({ one, many }) => ({
  employee: one(employees, {
    fields: [shifts.employeeId],
    references: [employees.id],
  }),
  location: one(locations, {
    fields: [shifts.locationId],
    references: [locations.id],
  }),
  timeEntries: many(timeEntries),
}));

export const timeEntriesRelations = relations(timeEntries, ({ one }) => ({
  employee: one(employees, {
    fields: [timeEntries.employeeId],
    references: [employees.id],
  }),
  shift: one(shifts, {
    fields: [timeEntries.shiftId],
    references: [shifts.id],
  }),
  approver: one(users, {
    fields: [timeEntries.approvedBy],
    references: [users.id],
    relationName: "timeEntryApprover",
  }),
}));

export const leaveRequestsRelations = relations(leaveRequests, ({ one }) => ({
  employee: one(employees, {
    fields: [leaveRequests.employeeId],
    references: [employees.id],
  }),
  approver: one(users, {
    fields: [leaveRequests.approvedBy],
    references: [users.id],
    relationName: "approver",
  }),
}));

export const shiftTemplatesRelations = relations(shiftTemplates, ({ one }) => ({
  location: one(locations, {
    fields: [shiftTemplates.locationId],
    references: [locations.id],
  }),
  creator: one(users, {
    fields: [shiftTemplates.createdBy],
    references: [users.id],
    relationName: "creator",
  }),
}));

export const settingsRelations = relations(settings, ({ one }) => ({
  workplace: one(workplaces, {
    fields: [settings.workplaceId],
    references: [workplaces.id],
  }),
}));

export const shiftTypesRelations = relations(shiftTypes, ({ one }) => ({
  workplace: one(workplaces, {
    fields: [shiftTypes.workplaceId],
    references: [workplaces.id],
  }),
}));

export const publicHolidaysRelations = relations(publicHolidays, ({ one }) => ({
  workplace: one(workplaces, {
    fields: [publicHolidays.workplaceId],
    references: [workplaces.id],
  }),
}));

export const payRateExceptionsRelations = relations(payRateExceptions, ({ one }) => ({
  employee: one(employees, {
    fields: [payRateExceptions.employeeId],
    references: [employees.id],
  }),
  workplace: one(workplaces, {
    fields: [payRateExceptions.workplaceId],
    references: [workplaces.id],
  }),
  location: one(locations, {
    fields: [payRateExceptions.locationId],
    references: [locations.id],
  }),
  department: one(departments, {
    fields: [payRateExceptions.departmentId],
    references: [departments.id],
  }),
}));

export const billingPlansRelations = relations(billingPlans, ({ many }) => ({
  subscriptions: many(subscriptions),
}));

export const subscriptionsRelations = relations(subscriptions, ({ one, many }) => ({
  workplace: one(workplaces, {
    fields: [subscriptions.workplaceId],
    references: [workplaces.id],
  }),
  plan: one(billingPlans, {
    fields: [subscriptions.planId],
    references: [billingPlans.id],
  }),
  invoices: many(invoices),
}));

export const invoicesRelations = relations(invoices, ({ one }) => ({
  subscription: one(subscriptions, {
    fields: [invoices.subscriptionId],
    references: [subscriptions.id],
  }),
}));

export const passwordResetTokensRelations = relations(passwordResetTokens, ({ one }) => ({
  user: one(users, {
    fields: [passwordResetTokens.userId],
    references: [users.id],
  }),
}));

export const payrollRecordsRelations = relations(
  payrollRecords,
  ({ many }) => ({
    exceptions: many(payrollExceptionBreakdown),
  })
);


// Insert schemas
export const insertWorkplaceSchema = createInsertSchema(workplaces).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  username: z.string().optional(),
  password: z.string().optional(),
  googleId: z.string().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  profilePicture: z.string().optional(),
  authProvider: z.enum(["local", "google"]).default("local"),
});

export const insertEmployeeSchema = z.object({
  workplaceId: z.number(),
  userId: z.number().optional().nullable(),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  phone: z.string().optional(),
  address: z.string().optional(),
  emergencyContact: z.string().optional(),
  employmentType: z.string().min(1, "Employment type is required"),
  
  // Pay rate fields - only one should be active based on payRateType
  payRateType: z.enum(["hourly", "daily", "salary"]).default("hourly"),
  hourlyRate: z.union([z.string(), z.number()]).optional().nullable().transform((val) => {
    if (val === undefined || val === null || val === "") return null;
    const num = typeof val === 'string' ? parseFloat(val) : val;
    return isNaN(num) ? null : num.toString();
  }),
  dayRate: z.union([z.string(), z.number()]).optional().nullable().transform((val) => {
    if (val === undefined || val === null || val === "") return null;
    const num = typeof val === 'string' ? parseFloat(val) : val;
    return isNaN(num) ? null : num.toString();
  }),
  salary: z.union([z.string(), z.number()]).optional().nullable().transform((val) => {
    if (val === undefined || val === null || val === "") return null;
    const num = typeof val === 'string' ? parseFloat(val) : val;
    return isNaN(num) ? null : num.toString();
  }),
  
  // Additional pay fields
  taxRate: z.union([z.string(), z.number()]).optional().nullable().transform((val) => {
    if (val === undefined || val === null || val === "") return "20.00";
    const num = typeof val === 'string' ? parseFloat(val) : val;
    return isNaN(num) ? "20.00" : num.toString();
  }),
  chargeOutRate: z.union([z.string(), z.number()]).optional().nullable().transform((val) => {
    if (val === undefined || val === null || val === "") return null;
    const num = typeof val === 'string' ? parseFloat(val) : val;
    return isNaN(num) ? null : num.toString();
  }),
  
  // Leave allowances
  holidayAllowance: z.union([z.string(), z.number()]).optional().transform((val) => {
    if (val === undefined || val === null || val === "") return 20;
    return typeof val === 'string' ? parseInt(val) : val;
  }),
  sickAllowance: z.union([z.string(), z.number()]).optional().transform((val) => {
    if (val === undefined || val === null || val === "") return 10;
    return typeof val === 'string' ? parseInt(val) : val;
  }),
  
  // Existing fields
  weeklyHours: z.union([z.string(), z.number()]).optional().nullable().transform((val) => {
    if (val === undefined || val === null || val === "") return null;
    return typeof val === 'string' ? parseInt(val) : val;
  }),
  position: z.string().min(1, "Position is required"),
  department: z.string().optional(),
  locationId: z.union([z.string(), z.number()]).optional().nullable().transform((val) => {
    if (val === undefined || val === null || val === "") return null;
    return typeof val === 'string' ? parseInt(val) : val;
  }),
  startDate: z.string().transform((val) => new Date(val)),
  isActive: z.boolean().default(true),
  availabilityData: z.any().optional(),
  profilePhoto: z.string().optional(),
  clockInPin: z.string().optional().refine((val) => {
    if (!val) return true; // Optional field
    return /^\d{4}$/.test(val); // Must be 4 digits
  }, "PIN must be 4 digits"),
  overtimeRate: z.union([z.string(), z.number()]).optional().nullable().transform((val) => {
    if (val === undefined || val === null || val === "") return null;
    const num = typeof val === 'string' ? parseFloat(val) : val;
    return isNaN(num) ? null : num.toString();
  }),
  holidayRate: z.union([z.string(), z.number()]).optional().nullable().transform((val) => {
    if (val === undefined || val === null || val === "") return null;
    const num = typeof val === 'string' ? parseFloat(val) : val;
    return isNaN(num) ? null : num.toString();
  }),
});

export const insertLocationSchema = createInsertSchema(locations).omit({
  id: true,
}).extend({
  workplaceId: z.number().optional(), // Made optional for frontend forms, injected by server
});

export const insertDepartmentSchema = createInsertSchema(departments).omit({
  id: true,
}).extend({
  workplaceId: z.number().optional(), // Made optional for frontend forms, injected by server
});

export const insertShiftSchema = createInsertSchema(shifts).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  employeeId: z.union([z.string(), z.number()]).transform((val) => typeof val === 'string' ? parseInt(val) : val),
  locationId: z.union([z.string(), z.number()]).transform((val) => typeof val === 'string' ? parseInt(val) : val),
  startTime: z.string().transform((val) => {
    // Handle datetime-local format properly for Australian timezone
    if (val.includes('T') && !val.includes('Z')) {
      // This is a datetime-local value, treat as Australian local time
      return new Date(val + ':00');
    }
    return new Date(val);
  }),
  endTime: z.string().transform((val) => {
    // Handle datetime-local format properly for Australian timezone
    if (val.includes('T') && !val.includes('Z')) {
      // This is a datetime-local value, treat as Australian local time
      return new Date(val + ':00');
    }
    return new Date(val);
  }),
  breakMinutes: z.union([z.string(), z.number()]).transform((val) => typeof val === 'string' ? parseInt(val) : val),
});

export const insertTimeEntrySchema = createInsertSchema(timeEntries).omit({
  id: true,
  createdAt: true,
}).extend({
  clockIn: z.union([z.string(), z.date()]).transform((val) => {
    return typeof val === 'string' ? new Date(val) : val;
  }),
  clockOut: z.union([z.string(), z.date()]).optional().transform((val) => {
    if (!val) return undefined;
    return typeof val === 'string' ? new Date(val) : val;
  }),
  breakStart: z.union([z.string(), z.date()]).optional().transform((val) => {
    if (!val) return undefined;
    return typeof val === 'string' ? new Date(val) : val;
  }),
  breakEnd: z.union([z.string(), z.date()]).optional().transform((val) => {
    if (!val) return undefined;
    return typeof val === 'string' ? new Date(val) : val;
  }),
  clockInLatitude: z.union([z.string(), z.number()]).optional().nullable().transform((val) => val?.toString()),
  clockInLongitude: z.union([z.string(), z.number()]).optional().nullable().transform((val) => val?.toString()),
  clockOutLatitude: z.union([z.string(), z.number()]).optional().nullable().transform((val) => val?.toString()),
  clockOutLongitude: z.union([z.string(), z.number()]).optional().nullable().transform((val) => val?.toString()),

 
});

export const insertLeaveRequestSchema = z.object({
  workplaceId: z.number().optional(), // Made optional for frontend forms, injected by server
  employeeId: z.number(),
  startDate: z.union([z.string(), z.date()]).transform((val) => {
    return typeof val === 'string' ? new Date(val) : val;
  }),
  endDate: z.union([z.string(), z.date()]).transform((val) => {
    return typeof val === 'string' ? new Date(val) : val;
  }),
  leaveType: z.string().min(1, "Leave type is required"),
  status: z.string().default("pending"),
  reason: z.string().optional(),
  approvedBy: z.number().optional().nullable(),
});

export const insertPayrollPeriodSchema = z.object({
  workplaceId: z.number().optional(), // Made optional for frontend forms, injected by server
  startDate: z.union([z.string(), z.date()]).transform((val) => {
    return typeof val === 'string' ? new Date(val) : val;
  }),
  endDate: z.union([z.string(), z.date()]).transform((val) => {
    return typeof val === 'string' ? new Date(val) : val;
  }),
  payDate: z.union([z.string(), z.date()]).transform((val) => {
    return typeof val === 'string' ? new Date(val) : val;
  }),
});

export const insertPayrollRecordSchema = z.object({
  periodId: z.number(),
  employeeId: z.number(),
  regularHours: z.number().default(0),
  overtimeHours: z.number().default(0),
  sickHours: z.number().default(0),
  holidayHours: z.number().default(0),
  holidayHoursRate: z.number().default(0),
  grossPay: z.number().default(0),
  taxDeductions: z.number().default(0),
  netPay: z.number().default(0),
  status: z.string().default("draft"),
});

export const insertShiftTemplateSchema = z.object({
  name: z.string(),
  workplaceId: z.number().optional(), // Made optional for frontend forms, injected by server
  locationId: z.union([z.number(), z.string(), z.null()]).optional().transform((val) => {
    if (val === "all" || val === null || val === undefined) return null;
    return typeof val === 'string' ? parseInt(val) : val;
  }),
  templateData: z.any(), // Accept any JSON data
  category: z.string().default("full-day"),
  description: z.string().optional(),
  isActive: z.boolean().default(true),
});

export const insertSettingSchema = z.object({
  category: z.string(),
  settingKey: z.string(),
  settingValue: z.any(),
  description: z.string().optional(),
});

export const insertRolePermissionSchema = createInsertSchema(rolePermissions).omit({
  id: true,
});

export const insertShiftTypeSchema = createInsertSchema(shiftTypes).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  workplaceId: z.number().optional(), // Made optional for frontend forms, injected by server
});

export const insertPublicHolidaySchema = createInsertSchema(publicHolidays).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  workplaceId: z.number().optional(), // Made optional for frontend forms, injected by server
  date: z.union([z.string(), z.date()]).transform((val) => {
    return typeof val === 'string' ? new Date(val) : val;
  }),
  year: z.number().optional(), // Made optional to be computed from date
  name: z.string().min(1, "Holiday name is required"),
  holidayType: z.enum(["national", "state", "local", "workplace"]).default("national"),
  isRecurring: z.boolean().default(false),
  description: z.string().optional(),
  isActive: z.boolean().default(true),
});

export const insertPayRateExceptionSchema = z.object({
  employeeId: z.number(),
  workplaceId: z.number().optional(), // Made optional for frontend forms, injected by server
  description: z.string().min(1, "Description is required"),
  code: z.string().optional(),
  rate: z.union([z.string(), z.number()]).transform((val) => {
    const num = typeof val === 'string' ? parseFloat(val) : val;
    return num.toString();
  }),
  rateType: z.enum(["hourly", "daily", "fixed"]).default("hourly"),
  
  // Conditions
  dayOfWeek: z.enum(["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]).optional(),
  timeStart: z.string().optional().refine((val) => {
    if (!val) return true;
    return /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(val);
  }, "Time must be in HH:MM format"),
  timeEnd: z.string().optional().refine((val) => {
    if (!val) return true;
    return /^([01]?[0-9]|2[0-3]):[0-5][0-9]$/.test(val);
  }, "Time must be in HH:MM format"),
  locationId: z.union([z.string(), z.number()]).optional().nullable().transform((val) => {
    if (val === undefined || val === null || val === "" || val === "any") return null;
    return typeof val === 'string' ? parseInt(val) : val;
  }),
  departmentId: z.union([z.string(), z.number()]).optional().nullable().transform((val) => {
    if (val === undefined || val === null || val === "" || val === "any") return null;
    return typeof val === 'string' ? parseInt(val) : val;
  }),
  
  // Date range
  startDate: z.union([z.string(), z.date()]).optional().transform((val) => {
    if (!val) return undefined;
    return typeof val === 'string' ? new Date(val) : val;
  }),
  endDate: z.union([z.string(), z.date()]).optional().transform((val) => {
    if (!val) return undefined;
    return typeof val === 'string' ? new Date(val) : val;
  }),
  
  // Age conditions
  minAge: z.union([z.string(), z.number()]).optional().nullable().transform((val) => {
    if (val === undefined || val === null || val === "") return null;
    return typeof val === 'string' ? parseInt(val) : val;
  }),
  maxAge: z.union([z.string(), z.number()]).optional().nullable().transform((val) => {
    if (val === undefined || val === null || val === "") return null;
    return typeof val === 'string' ? parseInt(val) : val;
  }),
  
  splitShifts: z.boolean().default(false),
  priority: z.union([z.string(), z.number()]).optional().transform((val) => {
    if (val === undefined || val === null || val === "") return 0;
    return typeof val === 'string' ? parseInt(val) : val;
  }),
  isActive: z.boolean().default(true),
});

export const insertBillingPlanSchema = createInsertSchema(billingPlans).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  monthlyPrice: z.union([z.string(), z.number()]).transform((val) => {
    const num = typeof val === 'string' ? parseFloat(val) : val;
    return num.toString();
  }),
  annualPrice: z.union([z.string(), z.number()]).transform((val) => {
    const num = typeof val === 'string' ? parseFloat(val) : val;
    return num.toString();
  }),
  name: z.string().min(1, "Plan name is required"),
  description: z.string().min(1, "Plan description is required"),
  employeeLimit: z.number().min(1, "Employee limit must be at least 1"),
  locationLimit: z.number().default(1),
});

export const insertPasswordResetTokenSchema = createInsertSchema(passwordResetTokens).omit({
  id: true,
  createdAt: true,
});

export const insertPayrollExceptionBreakdownSchema = z.object({
  payrollRecordId: z.number(),
  exceptionId: z.number(),

  exceptionDescription: z.string(),
  exceptionCode: z.string().optional(),

  rate: z.union([z.string(), z.number()]).transform((val) => {
    const num = typeof val === "string" ? parseFloat(val) : val;
    return num.toString();
  }),
  rateType: z.enum(["hourly", "daily", "fixed"]),

  hours: z.number().min(0),
  amount: z.number().min(0),
});



// Types
export type Workplace = typeof workplaces.$inferSelect;
export type InsertWorkplace = z.infer<typeof insertWorkplaceSchema>;
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Employee = typeof employees.$inferSelect & {
  user?: Pick<User, 'id' | 'email' | 'isActive' | 'role' | 'lastLoginAt'>;
};
export type InsertEmployee = z.infer<typeof insertEmployeeSchema>;
export type Location = typeof locations.$inferSelect;
export type InsertLocation = z.infer<typeof insertLocationSchema>;
export type Department = typeof departments.$inferSelect;
export type InsertDepartment = z.infer<typeof insertDepartmentSchema>;
export type Shift = typeof shifts.$inferSelect;
export type InsertShift = z.infer<typeof insertShiftSchema>;
export type TimeEntry = typeof timeEntries.$inferSelect;
export type InsertTimeEntry = z.infer<typeof insertTimeEntrySchema>;
export type LeaveRequest = typeof leaveRequests.$inferSelect;
export type InsertLeaveRequest = z.infer<typeof insertLeaveRequestSchema>;
export type ShiftTemplate = typeof shiftTemplates.$inferSelect;
export type InsertShiftTemplate = z.infer<typeof insertShiftTemplateSchema>;
export type PayrollPeriod = typeof payrollPeriods.$inferSelect;
export type InsertPayrollPeriod = z.infer<typeof insertPayrollPeriodSchema>;
export type PayrollRecord = typeof payrollRecords.$inferSelect;
export type InsertPayrollRecord = z.infer<typeof insertPayrollRecordSchema>;
export type Setting = typeof settings.$inferSelect;
export type InsertSetting = z.infer<typeof insertSettingSchema>;
export type RolePermission = typeof rolePermissions.$inferSelect;
export type InsertRolePermission = z.infer<typeof insertRolePermissionSchema>;
export type ShiftType = typeof shiftTypes.$inferSelect;
export type InsertShiftType = z.infer<typeof insertShiftTypeSchema>;
export type PublicHoliday = typeof publicHolidays.$inferSelect;
export type InsertPublicHoliday = z.infer<typeof insertPublicHolidaySchema>;
export type PayRateException = typeof payRateExceptions.$inferSelect;
export type InsertPayRateException = z.infer<typeof insertPayRateExceptionSchema>;

// Billing types
export type BillingPlan = typeof billingPlans.$inferSelect;
export type InsertBillingPlan = z.infer<typeof insertBillingPlanSchema>;
export type Subscription = typeof subscriptions.$inferSelect;
export type InsertSubscription = typeof subscriptions.$inferInsert;
export type Invoice = typeof invoices.$inferSelect;
export type InsertInvoice = typeof invoices.$inferInsert;
export type PasswordResetToken = typeof passwordResetTokens.$inferSelect;
export type InsertPasswordResetToken = z.infer<typeof insertPasswordResetTokenSchema>;
