import { db } from "./db";
import { settings, workplaces } from "@shared/schema";
import { eq } from "drizzle-orm";

// Default settings configuration
const defaultSettings = [
  // General settings
  {
    category: "general",
    settingKey: "company_name",
    settingValue: "Demo Retail Store",
    description: "The legal name of your business"
  },
  {
    category: "general",
    settingKey: "company_address",
    settingValue: "",
    description: "Primary business address"
  },
  {
    category: "general",
    settingKey: "company_phone",
    settingValue: "",
    description: "Main business phone number"
  },
  {
    category: "general",
    settingKey: "company_email",
    settingValue: "",
    description: "Primary business email"
  },
  {
    category: "general",
    settingKey: "abn",
    settingValue: "",
    description: "Your 11-digit ABN"
  },
  {
    category: "general",
    settingKey: "timezone",
    settingValue: "Australia/Melbourne",
    description: "Timezone for the workplace"
  },
  {
    category: "general",
    settingKey: "week_start",
    settingValue: "monday",
    description: "First day of the week"
  },

  // Payroll settings
  {
    category: "payroll",
    settingKey: "custom_tax_settings",
    settingValue: false,
    description: "Enable custom tax rates for employees"
  },

  // Scheduling settings
  {
    category: "scheduling",
    settingKey: "require_leave_approval",
    settingValue: true,
    description: "Require manager approval for leave requests"
  },
  {
    category: "scheduling",
    settingKey: "min_leave_notice_days",
    settingValue: 14,
    description: "How far in advance leave must be requested"
  },
  {
    category: "scheduling",
    settingKey: "allowEmployeeViewOtherShifts",
    settingValue: true,
    description: "When enabled, employees can see all scheduled shifts in calendar view. When disabled, employees only see their own shifts."
  },

  // Notification settings
  {
    category: "notifications",
    settingKey: "email_notifications",
    settingValue: true,
    description: "Enable email notifications"
  },
  {
    category: "notifications",
    settingKey: "schedule_published",
    settingValue: true,
    description: "Notify when new schedules are published"
  },
  {
    category: "notifications",
    settingKey: "leave_request_alerts",
    settingValue: true,
    description: "Notify managers of new leave requests"
  },
  {
    category: "notifications",
    settingKey: "shift_reminder_alerts",
    settingValue: true,
    description: "Notify employees of upcoming shifts"
  },

  // Appearance settings
  {
    category: "appearance",
    settingKey: "theme",
    settingValue: "system",
    description: "Default theme"
  },
  {
    category: "appearance",
    settingKey: "show_employee_photos",
    settingValue: true,
    description: "Show employee photos in schedules"
  },
  {
    category: "appearance",
    settingKey: "dashboard_widget_stats",
    settingValue: true,
    description: "Show key metrics cards (staff, hours, costs)"
  },
  {
    category: "appearance",
    settingKey: "dashboard_widget_schedule",
    settingValue: true,
    description: "Show upcoming shifts and schedule timeline"
  },
  {
    category: "appearance",
    settingKey: "dashboard_widget_employeStatus",
    settingValue: true,
    description: "Show Employee's Attendance status"
  },
  {
    category: "appearance",
    settingKey: "dashboard_widget_recent_activity",
    settingValue: true,
    description: "Show recent time entries and activities"
  },
  {
    category: "appearance",
    settingKey: "dashboard_widget_locationstatus",
    settingValue: true,
    description: "Show latest location`s and shift and staff Information"
  }
];

export async function seedSettings() {
  console.log("Starting settings seed...");
  
  try {
    // Get all workplaces
    const workplaceList = await db.select().from(workplaces);
    
    if (workplaceList.length === 0) {
      console.log("No workplaces found. Creating default workplace...");
      // Create a default workplace if none exists
      const [defaultWorkplace] = await db.insert(workplaces).values({
        name: "Default Workplace",
        industry: "retail"
      }).returning();
      workplaceList.push(defaultWorkplace);
    }

    // For each workplace, check if settings exist, if not, create them
    for (const workplace of workplaceList) {
      console.log(`Processing settings for workplace: ${workplace.name} (ID: ${workplace.id})`);
      
      // Check existing settings for this workplace
      const existingSettings = await db.select().from(settings).where(eq(settings.workplaceId, workplace.id));
      const existingKeys = new Set(existingSettings.map(s => `${s.category}.${s.settingKey}`));
      
      // Filter out settings that already exist
      const newSettings = defaultSettings.filter(setting => 
        !existingKeys.has(`${setting.category}.${setting.settingKey}`)
      );
      
      if (newSettings.length > 0) {
        console.log(`Creating ${newSettings.length} new settings for workplace ${workplace.id}`);
        
        // Insert new settings
        await db.insert(settings).values(
          newSettings.map(setting => ({
            workplaceId: workplace.id,
            category: setting.category,
            settingKey: setting.settingKey,
            settingValue: setting.settingValue,
            description: setting.description
          }))
        );
      } else {
        console.log(`All settings already exist for workplace ${workplace.id}`);
      }
    }
    
    console.log("Settings seed completed successfully!");
  } catch (error) {
    console.error("Error seeding settings:", error);
    throw error;
  }
}

// Run the seed function if this file is executed directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedSettings()
    .then(() => {
      console.log("Seed completed!");
      process.exit(0);
    })
    .catch((error) => {
      console.error("Seed failed:", error);
      process.exit(1);
    });
}