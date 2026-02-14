const { drizzle } = require('drizzle-orm/neon-http');
const { eq } = require('drizzle-orm');
const { neon } = require('@neondatabase/serverless');

const sql = neon(process.env.DATABASE_URL);
const db = drizzle(sql);

// Import schema
const { pgTable, serial, integer, timestamp, text, decimal, boolean } = require('drizzle-orm/pg-core');

const shifts = pgTable("shifts", {
  id: serial("id").primaryKey(),
  workplaceId: integer("workplace_id"),
  employeeId: integer("employee_id"),
  locationId: integer("location_id"),
  startTime: timestamp("start_time"),
  endTime: timestamp("end_time"),
  breakMinutes: integer("break_minutes"),
  shiftTypeId: integer("shift_type_id"),
  status: text("status"),
  notes: text("notes"),
  hourlyRate: decimal("hourly_rate", { precision: 10, scale: 2 }),
  createdAt: timestamp("created_at"),
  updatedAt: timestamp("updated_at"),
});

async function testDelete() {
  try {
    console.log('Testing simple delete...');
    const result = await db.delete(shifts).where(eq(shifts.id, 999999)); // Use a non-existent ID
    console.log('Delete successful:', result);
  } catch (error) {
    console.error('Delete failed:', error.message);
  }
}

testDelete();
