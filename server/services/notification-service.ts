
import { EmailService } from './email-service';
import { storage } from '../storage';
import type { User, Employee, Shift, Setting } from '@shared/schema';

export interface NotificationConfig {
  type: 'email' | 'sms' | 'push';
  template: string;
  recipients: string[];
  data: Record<string, any>;
}

export class NotificationService {
  // Check if notification is enabled based on settings
  private static async isNotificationEnabled(
    workplaceId: number,
    settingKey: string,
    defaultValue: boolean = true
  ): Promise<boolean> {
    try {
      const setting = await storage.getSetting(workplaceId, 'notifications', settingKey);
      return setting ? (setting.settingValue as boolean) : defaultValue;
    } catch (error) {
      console.error(`Error checking notification setting ${settingKey}:`, error);
      return defaultValue;
    }
  }

  // Check if current time is within quiet hours
  private static async isWithinQuietHours(workplaceId: number): Promise<boolean> {
    try {
      const startTimeSetting = await storage.getSetting(workplaceId, 'notifications', 'notification_quiet_hours_start');
      const endTimeSetting = await storage.getSetting(workplaceId, 'notifications', 'notification_quiet_hours_end');
      
      if (!startTimeSetting || !endTimeSetting) {
        return false; // No quiet hours configured
      }

      const now = new Date();
      const currentTime = now.getHours() * 100 + now.getMinutes(); // Convert to HHMM format
      
      const startTime = this.parseTimeString(startTimeSetting.settingValue as string);
      const endTime = this.parseTimeString(endTimeSetting.settingValue as string);
      
      // Handle overnight quiet hours (e.g., 22:00 to 07:00)
      if (startTime > endTime) {
        return currentTime >= startTime || currentTime <= endTime;
      } else {
        return currentTime >= startTime && currentTime <= endTime;
      }
    } catch (error) {
      console.error('Error checking quiet hours:', error);
      return false;
    }
  }

  private static parseTimeString(timeStr: string): number {
    const [hours, minutes] = timeStr.split(':').map(Number);
    return hours * 100 + minutes;
  }

  // Send shift reminder based on settings
  static async sendShiftReminder(workplaceId: number, employee: Employee, shift: Shift): Promise<void> {
    try {
      // Check if shift reminders are enabled
      const isEnabled = await this.isNotificationEnabled(workplaceId, 'shift_reminder_notification');
      if (!isEnabled) {
        console.log('Shift reminders are disabled for this workplace');
        return;
      }

      // Check if email notifications are enabled
      const isEmailEnabled = await this.isNotificationEnabled(workplaceId, 'email_notifications');
      if (!isEmailEnabled) {
        console.log('Email notifications are disabled for this workplace');
        return;
      }

      // Check quiet hours
      const isQuietTime = await this.isWithinQuietHours(workplaceId);
      if (isQuietTime) {
        console.log('Shift reminder skipped - within quiet hours');
        return;
      }

      // Get employee user data for email
      const user = employee.userId ? await storage.getUser(employee.userId) : null;
      if (!user?.email) {
        console.log(`No email found for employee ${employee.firstName} ${employee.lastName}`);
        return;
      }

      // Get location name
      const location = shift.locationId ? await storage.getLocation(shift.locationId) : null;
      const locationName = location?.name || 'Unknown Location';

      // Send email
      const success = await EmailService.sendShiftReminderEmail(
        workplaceId,
        user.email,
        `${employee.firstName} ${employee.lastName}`,
        {
          startTime: shift.startTime,
          endTime: shift.endTime,
          location: locationName,
          position: employee.position
        }
      );

      // Log notification in database
      if (success) {
        await this.logNotification(workplaceId, user.id, 'shift_reminder', {
          shiftId: shift.id,
          employeeId: employee.id,
          sentAt: new Date()
        });
      }

    } catch (error) {
      console.error('Error sending shift reminder:', error);
    }
  }

  static async sendRosterUpdateNotification(workplaceId: number, employee: Employee, shifts: any[], weekStart: Date, weekEnd: Date): Promise<void> {
    try {
      // Check if roster notifications are enabled
      const isEnabled = await this.isNotificationEnabled(workplaceId, 'schedule_published');
      if (!isEnabled) {
        console.log('Roster notifications are disabled for this workplace');
        return;
      }

      // Check if email notifications are enabled
      const isEmailEnabled = await this.isNotificationEnabled(workplaceId, 'email_notifications');
      if (!isEmailEnabled) {
        console.log('Email notifications are disabled for this workplace');
        return;
      }

      // Get employee user data for email
      const user = employee.userId ? await storage.getUser(employee.userId) : null;
      if (!user?.email) {
        console.log(`No email found for employee ${employee.firstName} ${employee.lastName}`);
        return;
      }

      // Get location details for each shift
      const shiftsWithLocations = await Promise.all(
        shifts.map(async (shift) => {
          const location = shift.locationId ? await storage.getLocation(shift.locationId) : null;
          return {
            date: shift.startTime,
            startTime: shift.startTime,
            endTime: shift.endTime,
            location: location?.name || 'Unknown Location',
            notes: shift.notes || ''
          };
        })
      );

      // Send roster update email
      const success = await EmailService.sendRosterUpdateEmail(
        workplaceId,
        user.email,
        `${employee.firstName} ${employee.lastName}`,
        {
          weekStart: weekStart.toISOString(),
          weekEnd: weekEnd.toISOString(),
          shifts: shiftsWithLocations
        }
      );

      // // Log notification in database
      // if (success) {
      //   await this.logNotification(workplaceId, user.id, 'roster_update', {
      //     employeeId: employee.id,
      //     weekStart: weekStart.toISOString(),
      //     weekEnd: weekEnd.toISOString(),
      //     shiftsCount: shifts.length,
      //     sentAt: new Date()
      //   });
      // }

    } catch (error) {
      console.error('Error sending roster update notification:', error);
    }
  }

  // Send schedule published notification
  static async sendSchedulePublished(workplaceId: number, employees: Employee[], scheduleWeek: string): Promise<void> {
    try {
      // Check if schedule published notifications are enabled
      const isEnabled = await this.isNotificationEnabled(workplaceId, 'schedule_published_notification');
      if (!isEnabled) {
        console.log('Schedule published notifications are disabled for this workplace');
        return;
      }

      // Check if email notifications are enabled
      const isEmailEnabled = await this.isNotificationEnabled(workplaceId, 'email_notifications');
      if (!isEmailEnabled) {
        console.log('Email notifications are disabled for this workplace');
        return;
      }

      // Check quiet hours
      const isQuietTime = await this.isWithinQuietHours(workplaceId);
      if (isQuietTime) {
        console.log('Schedule published notification skipped - within quiet hours');
        return;
      }

      // Send emails to all employees
      const promises = employees.map(async (employee) => {
        try {
          const user = employee.userId ? await storage.getUser(employee.userId) : null;
          if (!user?.email) {
            console.log(`No email found for employee ${employee.firstName} ${employee.lastName}`);
            return;
          }

          const success = await EmailService.sendSchedulePublishedEmail(
            user.email,
            `${employee.firstName} ${employee.lastName}`,
            scheduleWeek
          );

          if (success) {
            await this.logNotification(workplaceId, user.id, 'schedule_published', {
              scheduleWeek,
              employeeId: employee.id,
              sentAt: new Date()
            });
          }
        } catch (error) {
          console.error(`Error sending schedule notification to ${employee.firstName} ${employee.lastName}:`, error);
        }
      });

      await Promise.all(promises);
    } catch (error) {
      console.error('Error sending schedule published notifications:', error);
    }
  }

  // Send leave request notification to managers
  static async sendLeaveRequestNotification(workplaceId: number, employeeId: number, leaveRequestData: any): Promise<void> {
    try {
      // Check if leave request notifications are enabled
      const isEnabled = await this.isNotificationEnabled(workplaceId, 'leave_request_alerts');
      if (!isEnabled) {
        console.log('Leave request notifications are disabled for this workplace');
        return;
      }

      // Check if email notifications are enabled
      const isEmailEnabled = await this.isNotificationEnabled(workplaceId, 'email_notifications');
      if (!isEmailEnabled) {
        console.log('Email notifications are disabled for this workplace');
        return;
      }

      // Check quiet hours
      const isQuietTime = await this.isWithinQuietHours(workplaceId);
      if (isQuietTime) {
        console.log('Leave request notification skipped - within quiet hours');
        return;
      }

      // Get employee details
      const employee = await storage.getEmployee(employeeId);
      if (!employee) {
        console.log(`Employee with ID ${employeeId} not found`);
        return;
      }

      // Get managers (users with manager or workspace_admin role)
      const managers = await storage.getUsersWithRoles(workplaceId);
      const managerUsers = managers.filter(user => 
        user.role === 'manager' || user.role === 'workspace_admin'
      );

      // Send notifications to all managers
      const promises = managerUsers.map(async (manager) => {
        try {
          if (!manager.email) {
            console.log(`No email found for manager ${manager.firstName} ${manager.lastName}`);
            return;
          }

          const success = await EmailService.sendLeaveRequestNotification(
            workplaceId,
            manager.email,
            `${manager.firstName} ${manager.lastName}`,
            `${employee.firstName} ${employee.lastName}`,
            {
              startDate: leaveRequestData.startDate,
              endDate: leaveRequestData.endDate,
              leaveType: leaveRequestData.leaveType,
              reason: leaveRequestData.reason
            }
          );

          if (success) {
            await this.logNotification(workplaceId, manager.id, 'leave_request', {
              employeeId: employee.id,
              leaveRequestId: leaveRequestData.id,
              sentAt: new Date()
            });
          }
        } catch (error) {
          console.error(`Error sending leave request notification to ${manager.firstName} ${manager.lastName}:`, error);
        }
      });

      await Promise.all(promises);
    } catch (error) {
      console.error('Error sending leave request notifications:', error);
    }
  }

  // Log notification in database
  private static async logNotification(
    workplaceId: number, 
    userId: number, 
    type: string, 
    data: Record<string, any>
  ): Promise<void> {
    try {
      const notificationData = {
        workplaceId,
        userId,
        type,
        title: this.getNotificationTitle(type),
        message: this.getNotificationMessage(type, data),
        isRead: false,
        data: JSON.stringify(data)
      };

      // Using raw SQL insert since we need to add notification methods to storage
      await storage.createNotification(notificationData);
    } catch (error) {
      console.error('Error logging notification:', error);
    }
  }

  private static getNotificationTitle(type: string): string {
    switch (type) {
      case 'shift_reminder':
        return 'Shift Reminder';
      case 'schedule_published':
        return 'Schedule Published';
      case 'leave_request':
        return 'Leave Request';
      default:
        return 'Notification';
    }
  }

  private static getNotificationMessage(type: string, data: Record<string, any>): string {
    switch (type) {
      case 'shift_reminder':
        return 'You have an upcoming shift';
      case 'schedule_published':
        return `Your schedule for ${data.scheduleWeek} has been published`;
      case 'leave_request':
        return 'A new leave request requires your approval';
      default:
        return 'You have a new notification';
    }
  }
}
