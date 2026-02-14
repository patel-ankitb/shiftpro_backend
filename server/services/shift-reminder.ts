import { CronJob } from 'cron';
import { subHours, addMinutes, subMinutes } from 'date-fns';

import { NotificationService } from './notification-service';
import { storage } from '../storage';
import { logger } from '../utils/logger';

/**
 * Configuration contract for shift reminder behavior.
 * Keeps timing rules explicit and easy to override.
 */
interface ShiftReminderConfig {
  cronPattern: string;     // Cron schedule for polling
  reminderHours: number;   // How many hours before shift to notify
  windowMinutes: number;   // Allowed time window to send reminder
}

/**
 * ShiftReminderService
 *
 * Responsibilities:
 * - Periodically scan upcoming shifts
 * - Decide if reminder should be sent
 * - Ensure reminders are sent only once (idempotent)
 *
 * Uses Singleton pattern to avoid multiple cron jobs
 * running within the same application instance.
 */
export class ShiftReminderService {
  private static instance: ShiftReminderService | null = null;
  private cronJob: CronJob | null = null;
  private readonly config: ShiftReminderConfig;

  /**
   * Private constructor enforces Singleton usage.
   * Allows safe config overrides with sensible defaults.
   */
  private constructor(config: Partial<ShiftReminderConfig> = {}) {
    this.config = {
      cronPattern: '0 */1 * * * *', // Run every 1 minute (safe polling interval)
      reminderHours: 1,             // Default: remind 1 hour before shift
      windowMinutes: 1,            // ±20 min window (includes boundaries + buffer)
      ...config,
    };
  }

  /**
   * Returns the single instance of the service.
   * Prevents accidental creation of multiple cron jobs.
   */
  static getInstance(
    config?: Partial<ShiftReminderConfig>
  ): ShiftReminderService {
    if (!this.instance) {
      this.instance = new ShiftReminderService(config);
    }
    return this.instance;
  }

  /**
   * Starts the cron job if not already running.
   * Also triggers an immediate execution on startup.
   */
  start(): void {
    if (this.cronJob?.running) {
      logger.warn('Shift reminder service already running', {
        service: 'ShiftReminderService',
        action: 'start',
      });
      return;
    }

    this.cronJob = new CronJob(
      this.config.cronPattern,
      () => void this.processReminders(),
      null,
      true,
      'UTC' // Always use UTC to avoid timezone-related bugs
    );

    logger.info('Shift reminder service started', {
      service: 'ShiftReminderService',
      action: 'start',
    });

    // Run immediately so we don’t wait for first cron tick
    void this.processReminders();
  }

  /**
   * Gracefully stops the cron job.
   * Useful during application shutdown or restarts.
   */
  stop(): void {
    this.cronJob?.stop();
    this.cronJob = null;

    logger.info('Shift reminder service stopped', {
      service: 'ShiftReminderService',
      action: 'stop',
    });
  }

  /**
   * Entry point for reminder processing.
   * Iterates over all workplaces independently.
   */
  private async processReminders(): Promise<void> {
    logger.debug('Processing shift reminders', {
      service: 'ShiftReminderService',
      action: 'processReminders',
    });

    try {
      const workplaces = await storage.getAllWorkplaces();

      for (const wp of workplaces) {
        await this.processWorkplace(wp.id);
      }
    } catch (error) {
      // Top-level catch ensures cron never crashes
      logger.error('Unhandled error during reminder processing', {
        service: 'ShiftReminderService',
        action: 'processReminders',
        error,
      });
    }
  }

  private async asyncIsAlertsEnabled(workplaceId: number): Promise<boolean> {
    try {
      const setting = await storage.getSetting(
        workplaceId,
        'notifications',
        'shift_reminder_alerts'
      );
      // If setting is missing, default to true (to maintain existing behavior if not configured)
      // Or check if it's explicitly false.
      return setting?.settingValue !== false;
    } catch {
      return true; // Default to enabled on error to be safe
    }
  }

  /**
   * Handles reminder logic for a single workplace.
   * Fetches shifts expected to start around reminder time.
   */
private async processWorkplace(workplaceId: number): Promise<void> {
  try {
    const isAlertsEnabled = await this.asyncIsAlertsEnabled(workplaceId);

    if (!isAlertsEnabled) return;

    const reminderHours = await this.getReminderHours(workplaceId);

    const nowUtc = new Date();

    // Find shifts starting exactly reminderHours from now
    const windowStart = new Date(
      nowUtc.getTime() + reminderHours * 60 * 60 * 1000
    );

    // Cron runs every 1 minute → window = 1 minute
    const windowEnd = new Date(windowStart.getTime() + 60 * 1000);

    // Normalize to avoid second/ms misses
    windowStart.setSeconds(0, 0);
    windowEnd.setSeconds(59, 999);

    const shifts = await storage.getReminderEligibleShifts({
      workplaceId,
      windowStart,
      windowEnd,
    });

    for (const shift of shifts) {
      await this.processShift(workplaceId, shift, reminderHours);
    }
  } catch (error) {
    logger.error('❌ Failed to process workplace reminders', {
      service: 'ShiftReminderService',
      action: 'processWorkplace',
      workplaceId,
      error,
    });
  }
}


  /**
   * Processes a single shift.
   * Performs validation, idempotency checks, and sends reminder.
   */
  private async processShift(
    workplaceId: number,
    shift: any,
    reminderHours: number
  ): Promise<void> {
    // Skip shifts without assigned employees
    if (!shift.employeeId) return;

    // Only notify for valid, active shift states
    const status = String(shift.status || '').toLowerCase();
    if (status !== 'confirmed') return;

    // Normalize shift start time to Date
    const shiftStartUtc = shift.startTime instanceof Date ? shift.startTime : new Date(shift.startTime);

    if (isNaN(shiftStartUtc.getTime())) return;

    /**
     * Idempotency check:
     * Ensures reminder is sent only once even if cron runs repeatedly.
     */
    const alreadySent = await storage.isReminderSent(shift.id, shiftStartUtc);
    if (alreadySent) return;

    // Validate whether current time is within reminder window
    if (!this.isWithinReminderWindowUtc(shiftStartUtc, reminderHours)) return;

    try {
      const employee = await storage.getEmployee(shift.employeeId);
      if (!employee) return;

      // Dispatch reminder notification
      await NotificationService.sendShiftReminder(
        workplaceId,
        employee,
        shift
      );

      /**
       * Mark reminder as sent using shiftStartUtc
       * (repurposed field to avoid schema change).
       */
      await storage.markReminderSent(shift.id, shiftStartUtc);

      logger.info('Shift reminder sent successfully', {
        service: 'ShiftReminderService',
        action: 'sendReminder',
        workplaceId,
        shiftId: shift.id,
        employeeId: employee.id,
        shiftStartUtc: shiftStartUtc.toISOString(),
      });
    } catch (error) {
      logger.error('Error while processing shift reminder', {
        service: 'ShiftReminderService',
        action: 'processShift',
        workplaceId,
        shiftId: shift.id,
        error,
      });
    }
  }

  /**
   * Checks whether current UTC time falls inside
   * the allowed reminder window for a shift.
   */
  private isWithinReminderWindowUtc(
    shiftStartUtc: Date,
    reminderHours: number
  ): boolean {
    const nowUtc = new Date();

    const reminderAtUtc = subHours(shiftStartUtc, reminderHours);
    const earliestUtc = subMinutes(reminderAtUtc, this.config.windowMinutes);
    const latestUtc = addMinutes(reminderAtUtc, this.config.windowMinutes);

    return nowUtc >= earliestUtc && nowUtc <= latestUtc;
  }

  /**
   * Retrieves reminder hours from workplace settings.
   * Falls back to default config when setting is missing or invalid.
   */
  private async getReminderHours(workplaceId: number): Promise<number> {
    try {
      const setting = await storage.getSetting(
        workplaceId,
        'notifications',
        'shift_reminder_hours'
      );

      const n = Number(setting?.settingValue);
      return Number.isFinite(n) && n >= 0
        ? n
        : this.config.reminderHours;
    } catch {
      // Defensive fallback to keep cron stable
      return this.config.reminderHours;
    }
  }
}
