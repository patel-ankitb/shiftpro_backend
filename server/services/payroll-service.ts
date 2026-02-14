import { AwardEngine } from "./award-engine.js";
import { XeroIntegrationService } from "./xero-integration.js";
import { MyobIntegrationService } from "./myob-integration.js";
import { storage } from "../storage.js";
import moment from "moment-timezone";


export interface PayrollCalculation {
  employeeId: number;
  period: { start: Date; end: Date };

  regularHours: number;
  overtimeHours: number;
  holidayHours: number;
  exceptionHours: number;

  penaltyHours: {
    saturday: number;
    sunday: number;
    publicHoliday: number;
  };

  casualLoading: number;
  totalPay: number;
  annualizedLeave: { holiday: number; sick: number };
  breakdown: PayBreakdown[];
}



export interface PayBreakdown {
  date: Date;
  hours: number;
  rate: number;
  multiplier: number;
  amount: number;
  type: "regular" | "overtime" | "penalty" | "exception";
  payRateType: "hourly" | "daily" | "salary";
  description?: string;
}

export class PayrollService {
  private static toMelbourne(date: Date, workplaceTz: string) {
    return moment(date).tz(workplaceTz || "Australia/Melbourne");
  }

  static async calculatePay(
    shifts: any[],
    employee: any,
    period: { start: Date; end: Date },
    workplaceTz: string
  ): Promise<PayrollCalculation & { appliedExceptions: any[] }> {
    const breakdown: PayBreakdown[] = [];
    if(employee.id === 253){
        console.log(`Calculating pay for employee:`,{ shifts,employee,period ,workplaceTz});
       }
 

   
    let regularHours = 0;
    let overtimeHours = 0;
    let holidayHours = 0;
    let exceptionHours = 0;
    const penaltyHours = { saturday: 0, sunday: 0, publicHoliday: 0 };

    const payRateType = (employee.payRateType || "hourly").toLowerCase();
    const baseRate = this.getBaseRate(employee);
    const holidayRate = parseFloat(employee.holidayRate) || 0;
    const overtimeRate = parseFloat(employee.overtimeRate) || 0;
    const effectiveOvertimeRate =
      overtimeRate > 0 && Number.isFinite(overtimeRate) ? overtimeRate : 0;
    const exceptionAccumulator = new Map<number, any>();
    const regularWorkedDays = new Map<string, { date: Date; hours: number }>();
    const breakdownPayRateType: PayBreakdown["payRateType"] =
      payRateType === "daily"
        ? "daily"
        : payRateType === "salary"
          ? "salary"
          : "hourly";

    const payRateExceptions = await storage.getPayRateExceptions(
      employee.workplaceId,
      employee.id
    );
    const overtimeModeSetting = await storage.getSetting(
      employee.workplaceId,
      "payroll",
      "overtime_mode"
    );
    const weekStartSetting = await storage.getSetting(
      employee.workplaceId,
      "general",
      "week_start"
    );
    const dailyMaxHoursSetting = await storage.getSetting(
      employee.workplaceId,
      "payroll",
      "daily_max_hours"
    );
    const maximumBreakSetting = await storage.getSetting(
      employee.workplaceId,
      "payroll",
      "maximum_break"
    );
    const overtimeMode = String(overtimeModeSetting?.settingValue || "weekly").toLowerCase();
    const dailyMaxHoursRaw = Number(dailyMaxHoursSetting?.settingValue);
    const dailyMaxHours =
      Number.isFinite(dailyMaxHoursRaw) && dailyMaxHoursRaw >= 0
        ? dailyMaxHoursRaw
        : 8;
    const useDailyOvertime = overtimeMode === "daily";
    const useWeeklyOvertime = overtimeMode === "weekly";
    const weeklyLimit = parseFloat(employee.weeklyHours) || 40;
    const maximumBreakMinutesRaw = Number(maximumBreakSetting?.settingValue);
    const maximumBreakMinutes =
      Number.isFinite(maximumBreakMinutesRaw) && maximumBreakMinutesRaw >= 0
        ? maximumBreakMinutesRaw
        : 0;
    const weekStartPreference = String(weekStartSetting?.settingValue || "monday").toLowerCase();
    const periodStartMoment = this.toMelbourne(period.start, workplaceTz);
    const periodEndMoment = this.toMelbourne(period.end, workplaceTz);
    const pendingWeeklyRegularSlices: {
      start: moment.Moment;
      duration: number;
      dayKey: string;
    }[] = [];

    const getWeekStart = (date: moment.Moment) =>
      weekStartPreference === "sunday"
        ? date.clone().startOf("week")
        : date.clone().startOf("isoWeek");

    const splitSliceByWeek = (start: moment.Moment, duration: number) => {
      const segments: { start: moment.Moment; duration: number; dayKey: string }[] = [];
      let segmentStart = start.clone();
      let remaining = duration;

      while (remaining > 0) {
        const nextWeekStart = getWeekStart(segmentStart).add(7, "days");
        const segmentEnd = moment.min(
          segmentStart.clone().add(remaining, "hours"),
          nextWeekStart
        );
        const segmentDuration =
          (segmentEnd.toDate().getTime() - segmentStart.toDate().getTime()) /
          (1000 * 60 * 60);

        if (segmentDuration <= 0) break;

        segments.push({
          start: segmentStart.clone(),
          duration: segmentDuration,
          dayKey: segmentStart.format("YYYY-MM-DD"),
        });

        remaining -= segmentDuration;
        segmentStart = segmentEnd;
      }

      return segments;
    };
    const startYear = moment.tz(period.start, workplaceTz).year();
    const endYear = moment.tz(period.end, workplaceTz).year();
    const publicHolidays: any[] = [];

    // Load all public holidays in the pay period year span.
    for (let year = startYear; year <= endYear; year++) {
      const holidaysInYear = await storage.getPublicHolidays(employee.workplaceId, year);
      publicHolidays.push(...holidaysInYear);
    }

    for (const shift of shifts) {
      const shiftStart = shift.startTime || shift.start || shift.clockIn;
      const shiftEnd = shift.endTime || shift.end || shift.clockOut;
      if (!shiftStart || !shiftEnd) continue;

      const shiftStartMoment = this.toMelbourne(shiftStart, workplaceTz);
      const shiftEndMoment = this.toMelbourne(shiftEnd, workplaceTz);
      const rawShiftDuration =
        (shiftEndMoment.toDate().getTime() - shiftStartMoment.toDate().getTime()) /
        (1000 * 60 * 60);
      if (!Number.isFinite(rawShiftDuration) || rawShiftDuration <= 0) continue;

      const shiftBreakMinutesRaw = Number(
        shift.breakMinutes ?? shift.breakDuration ?? 0
      );
      const shiftBreakMinutes = Number.isFinite(shiftBreakMinutesRaw)
        ? Math.max(0, shiftBreakMinutesRaw)
        : 0;
      const deductibleBreakMinutes = Math.max(
        0,
        shiftBreakMinutes - maximumBreakMinutes
      );
      const totalShiftDuration = Math.max(
        0,
        rawShiftDuration - deductibleBreakMinutes / 60
      );
      if (totalShiftDuration <= 0) continue;
      const shiftDurationRatio = totalShiftDuration / rawShiftDuration;

      const normalizedShift = {
        ...shift,
        startTime: shiftStart,
        endTime: shiftEnd,
      };

      const slices =
        payRateExceptions.length > 0
          ? this.splitShiftByExceptions(
              normalizedShift,
              payRateExceptions,
              employee,
              workplaceTz
            )
          : [{ start: new Date(shiftStart), end: new Date(shiftEnd) }];

      const regularSlices: {
        start: moment.Moment;
        duration: number;
        dayKey: string;
      }[] = [];

      for (const slice of slices) {
        const start = this.toMelbourne(slice.start, workplaceTz);
        const end = this.toMelbourne(slice.end, workplaceTz);
        const rawSliceDuration =
          (end.toDate().getTime() - start.toDate().getTime()) /
          (1000 * 60 * 60);
        const duration = rawSliceDuration * shiftDurationRatio;

        if (!Number.isFinite(duration) || duration <= 0) continue;

        const dayKey = start.format("YYYY-MM-DD");
        const isPublicHoliday = this.isPublicHoliday(
          start,
          publicHolidays,
          workplaceTz
        );

        // Exception slices always use exception hourly rate.
        if (slice.exception) {
          const exceptionRate = parseFloat(slice.exception.rate) || 0;
          const amount = duration * exceptionRate;

          breakdown.push({
            date: start.toDate(),
            hours: duration,
            rate: exceptionRate,
            multiplier: 1,
            amount,
            type: "exception",
            payRateType: breakdownPayRateType,
            description: slice.exception.description || "Exception",
          });

          exceptionHours += duration;

          if (!exceptionAccumulator.has(slice.exception.id)) {
            exceptionAccumulator.set(slice.exception.id, {
              exceptionId: slice.exception.id,
              description: slice.exception.description,
              code: slice.exception.code,
              rate: exceptionRate,
              rateType: "hourly",
              hours: 0,
              amount: 0,
            });
          }

          const acc = exceptionAccumulator.get(slice.exception.id);
          acc.hours += duration;
          acc.amount += amount;
          continue;
        }

        // Public holiday slices use holiday rate as hourly for all employee types.
        if (isPublicHoliday) {
          const effectiveHolidayRate =
            holidayRate > 0 && Number.isFinite(holidayRate)
              ? holidayRate
              : 0;
          const amount = duration * effectiveHolidayRate;

          breakdown.push({
            date: start.toDate(),
            hours: duration,
            rate: effectiveHolidayRate,
            multiplier: 1,
            amount,
            type: "penalty",
            payRateType: breakdownPayRateType,
            description: "Public Holiday",
          });

          holidayHours += duration;
          penaltyHours.publicHoliday += duration;
          continue;
        }

        regularSlices.push({ start, duration, dayKey });
      }

      if (useWeeklyOvertime) {
        for (const slice of regularSlices) {
          pendingWeeklyRegularSlices.push(...splitSliceByWeek(slice.start, slice.duration));
        }
        continue;
      }

      // Daily overtime mode: only hours above max/day are overtime for this shift.
      let overtimeRemaining = Math.max(0, totalShiftDuration - dailyMaxHours);
      const overtimeBySliceIndex = new Map<number, number>();

      if (useDailyOvertime) {
        for (let index = regularSlices.length - 1; index >= 0 && overtimeRemaining > 0; index--) {
          const overtimePart = Math.min(regularSlices[index].duration, overtimeRemaining);
          overtimeBySliceIndex.set(index, overtimePart);
          overtimeRemaining -= overtimePart;
        }
      }

      for (let index = 0; index < regularSlices.length; index++) {
        const slice = regularSlices[index];
        const overtimePart = useDailyOvertime ? (overtimeBySliceIndex.get(index) || 0) : 0;
        const regularPart = slice.duration - overtimePart;

        if (regularPart > 0) {
          regularHours += regularPart;

          if (payRateType === "daily") {
            const existing = regularWorkedDays.get(slice.dayKey);
            if (existing) {
              existing.hours += regularPart;
            } else {
              regularWorkedDays.set(slice.dayKey, {
                date: slice.start.toDate(),
                hours: regularPart,
              });
            }
          } else {
            breakdown.push({
              date: slice.start.toDate(),
              hours: regularPart,
              rate: baseRate,
              multiplier: 1,
              amount: regularPart * baseRate,
              type: "regular",
              payRateType: breakdownPayRateType,
              description: "Regular",
            });
          }
        }

        if (overtimePart > 0) {
          overtimeHours += overtimePart;
          breakdown.push({
            date: slice.start.toDate(),
            hours: overtimePart,
            rate: effectiveOvertimeRate,
            multiplier: 1,
            amount: overtimePart * effectiveOvertimeRate,
            type: "overtime",
            payRateType: breakdownPayRateType,
            description: "Daily Overtime",
          });
        }
      }
    }

    if (useWeeklyOvertime && pendingWeeklyRegularSlices.length > 0) {
      const fetchRangeStart = getWeekStart(periodStartMoment).toDate();
      const fetchRangeEnd = getWeekStart(periodEndMoment).add(7, "days").toDate();
      const weekShifts = await storage.getShifts({
        workplaceId: employee.workplaceId,
        employeeId: employee.id,
        startDate: fetchRangeStart,
        endDate: fetchRangeEnd,
      });

      const weekHoursBeforePeriod = new Map<string, number>();

      for (const shift of weekShifts) {
        const shiftStartRaw: Date | undefined = (shift as any).startTime;
        const shiftEndRaw: Date | undefined = (shift as any).endTime;
        if (!shiftStartRaw || !shiftEndRaw) continue;

        const shiftStart = this.toMelbourne(shiftStartRaw, workplaceTz);
        const shiftEnd = this.toMelbourne(shiftEndRaw, workplaceTz);
        const rawShiftDuration =
          (shiftEnd.toDate().getTime() - shiftStart.toDate().getTime()) /
          (1000 * 60 * 60);
        if (!Number.isFinite(rawShiftDuration) || rawShiftDuration <= 0) continue;

        const shiftBreakMinutesRaw = Number(
          (shift as any).breakMinutes ?? (shift as any).breakDuration ?? 0
        );
        const shiftBreakMinutes = Number.isFinite(shiftBreakMinutesRaw)
          ? Math.max(0, shiftBreakMinutesRaw)
          : 0;
        const deductibleBreakMinutes = Math.max(
          0,
          shiftBreakMinutes - maximumBreakMinutes
        );
        const netShiftDuration = Math.max(
          0,
          rawShiftDuration - deductibleBreakMinutes / 60
        );
        if (netShiftDuration <= 0) continue;
        const shiftDurationRatio = netShiftDuration / rawShiftDuration;
        const overlapEnd = moment.min(shiftEnd, periodStartMoment);

        if (!overlapEnd.isAfter(shiftStart)) continue;

        const rawOverlapDuration =
          (overlapEnd.toDate().getTime() - shiftStart.toDate().getTime()) /
          (1000 * 60 * 60);
        const duration = rawOverlapDuration * shiftDurationRatio;
        if (!Number.isFinite(duration) || duration <= 0) continue;

        const segments = splitSliceByWeek(shiftStart, duration);
        for (const segment of segments) {
          const weekKey = getWeekStart(segment.start).format("YYYY-MM-DD");
          weekHoursBeforePeriod.set(
            weekKey,
            (weekHoursBeforePeriod.get(weekKey) || 0) + segment.duration
          );
        }
      }

      const sortedWeeklySlices = pendingWeeklyRegularSlices
        .slice()
        .sort((a, b) => a.start.valueOf() - b.start.valueOf());
      const weeklyCumulative = new Map<string, number>();

      for (const slice of sortedWeeklySlices) {
        const weekKey = getWeekStart(slice.start).format("YYYY-MM-DD");
        if (!weeklyCumulative.has(weekKey)) {
          weeklyCumulative.set(weekKey, weekHoursBeforePeriod.get(weekKey) || 0);
        }

        const cumulativeBefore = weeklyCumulative.get(weekKey) || 0;
        const remainingRegular = Math.max(0, weeklyLimit - cumulativeBefore);
        const regularPart = Math.min(slice.duration, remainingRegular);
        const overtimePart = slice.duration - regularPart;
        weeklyCumulative.set(weekKey, cumulativeBefore + slice.duration);

        if (regularPart > 0) {
          regularHours += regularPart;

          if (payRateType === "daily") {
            const existing = regularWorkedDays.get(slice.dayKey);
            if (existing) {
              existing.hours += regularPart;
            } else {
              regularWorkedDays.set(slice.dayKey, {
                date: slice.start.toDate(),
                hours: regularPart,
              });
            }
          } else {
            breakdown.push({
              date: slice.start.toDate(),
              hours: regularPart,
              rate: baseRate,
              multiplier: 1,
              amount: regularPart * baseRate,
              type: "regular",
              payRateType: breakdownPayRateType,
              description: "Regular",
            });
          }
        }

        if (overtimePart > 0) {
          overtimeHours += overtimePart;
          breakdown.push({
            date: slice.start.toDate(),
            hours: overtimePart,
            rate: effectiveOvertimeRate,
            multiplier: 1,
            amount: overtimePart * effectiveOvertimeRate,
            type: "overtime",
            payRateType: breakdownPayRateType,
            description: "Weekly Overtime",
          });
        }
      }
    }

    if (payRateType === "daily") {
      for (const day of regularWorkedDays.values()) {
        breakdown.push({
          date: day.date,
          hours: day.hours,
          rate: baseRate,
          multiplier: 1,
          amount: day.hours * baseRate,
          type: "regular",
          payRateType: "daily",
          description: "Regular",
        });
      }
    }

    const totalPay = breakdown.reduce((sum, item) => sum + item.amount, 0);
    const annualizedLeave = this.calculateAnnualizedLeave(employee, totalPay);

    return {
      employeeId: employee.id,
      period,
      regularHours,
      overtimeHours,
      holidayHours,
      exceptionHours,
      penaltyHours,
      casualLoading: 0,
      totalPay,
      annualizedLeave,
      breakdown,
      appliedExceptions: Array.from(exceptionAccumulator.values()),
    };
  }
  private static isPublicHoliday(
    date: moment.Moment,
    holidays: any[],
    workplaceTz: string
  ): boolean {
    return holidays.some((h) =>
      date.isSame(
        moment.tz(h.date, workplaceTz),
        "day"
      )
    );
  }

  private static splitShiftByExceptions(
    shift: any,
    exceptions: any[],
    employee: any,
    workplaceTz: string
  ) {
    const start = new Date(shift.startTime);
    const end = new Date(shift.endTime);
    const normalizedExceptions = exceptions.filter((ex) => ex?.isActive !== false);

    if (normalizedExceptions.length === 0) {
      return [{ start, end }];
    }

    const shiftLocalStart = this.toMelbourne(start, workplaceTz);
    const shiftLocalEnd = this.toMelbourne(end, workplaceTz);

    const wholeShiftApplicable = normalizedExceptions.filter((ex) => {
      if (ex.splitShifts) return false;
      return this.doesExceptionApplyToSlice(
        ex,
        start,
        end,
        employee,
        shift,
        workplaceTz
      );
    });

    if (wholeShiftApplicable.length > 0) {
      const chosen = wholeShiftApplicable.sort(
        (a, b) => (parseInt(String(b.priority || 0), 10) || 0) - (parseInt(String(a.priority || 0), 10) || 0)
      )[0];
      return [{ start, end, exception: chosen }];
    }

    let boundaries: Date[] = [start, end];

    for (const ex of normalizedExceptions) {
      if (!ex.splitShifts) continue;

      if (ex.startDate) {
        const exStartDate = new Date(ex.startDate);
        if (exStartDate > start && exStartDate < end) {
          boundaries.push(exStartDate);
        }
      }
      if (ex.endDate) {
        const exEndDate = new Date(ex.endDate);
        if (exEndDate > start && exEndDate < end) {
          boundaries.push(exEndDate);
        }
      }

      if (ex.timeStart && ex.timeEnd) {
        const [h1, m1] = ex.timeStart.split(":").map(Number);
        const [h2, m2] = ex.timeEnd.split(":").map(Number);

        let cursor = shiftLocalStart.clone().startOf("day");
        const lastDay = shiftLocalEnd.clone().startOf("day");

        while (cursor.isSameOrBefore(lastDay)) {
          const exStart = cursor.clone().hour(h1).minute(m1).second(0).millisecond(0);
          const exEnd = cursor.clone().hour(h2).minute(m2).second(0).millisecond(0);

          if (!exEnd.isAfter(exStart)) {
            exEnd.add(1, "day");
          }

          const exStartDate = exStart.toDate();
          const exEndDate = exEnd.toDate();

          if (exStartDate > start && exStartDate < end) boundaries.push(exStartDate);
          if (exEndDate > start && exEndDate < end) boundaries.push(exEndDate);

          cursor = cursor.add(1, "day");
        }
      }
    }

    boundaries = [...new Set(boundaries.map((d) => d.getTime()))]
      .sort((a, b) => a - b)
      .map((t) => new Date(t));

    const slices: { start: Date; end: Date; exception?: any }[] = [];

    for (let i = 0; i < boundaries.length - 1; i++) {
      const sliceStart = boundaries[i];
      const sliceEnd = boundaries[i + 1];

      const applicable = normalizedExceptions.filter((ex) =>
        this.doesExceptionApplyToSlice(
          ex,
          sliceStart,
          sliceEnd,
          employee,
          shift,
          workplaceTz
        )
      );

      let chosen: any | undefined;
      if (applicable.length > 0) {
        chosen = applicable.sort(
          (a, b) => (parseInt(String(b.priority || 0), 10) || 0) - (parseInt(String(a.priority || 0), 10) || 0)
        )[0];
      }

      slices.push({ start: sliceStart, end: sliceEnd, exception: chosen });
    }

    return slices;
  }
  private static doesExceptionApplyToSlice(
    exception: any,
    sliceStart: Date,
    sliceEnd: Date,
    employee: any,
    shift: any,
    workplaceTz: string
  ): boolean {
    const melSliceStart = this.toMelbourne(sliceStart, workplaceTz);
    const melSliceEnd = this.toMelbourne(sliceEnd, workplaceTz);

    const exStartDate = exception.startDate
      ? this.toMelbourne(exception.startDate, workplaceTz)
      : null;
    const exEndDate = exception.endDate
      ? this.toMelbourne(exception.endDate, workplaceTz)
      : null;

    // --- date boundaries ---
    if (exStartDate && melSliceEnd.isBefore(exStartDate)) {
      return false; // slice ends before exception starts
    }

    if (exEndDate && !melSliceStart.isBefore(exEndDate)) {
      return false; // slice starts on/after exception ends → exclude
    }

    // --- day of week check ---
    if (exception.dayOfWeek) {
      const weekDay = melSliceStart.format("dddd").toLowerCase();
      if (exception.dayOfWeek.toLowerCase() !== weekDay) return false;
    }

    // --- time boundaries check ---
    if (exception.timeStart && exception.timeEnd) {
      const [h1, m1] = exception.timeStart.split(":").map(Number);
      const [h2, m2] = exception.timeEnd.split(":").map(Number);

      const exStart = melSliceStart.clone().hour(h1).minute(m1).second(0);
      const exEnd = melSliceStart.clone().hour(h2).minute(m2).second(0);

      if (
        melSliceEnd.isSameOrBefore(exStart) ||
        melSliceStart.isSameOrAfter(exEnd)
      ) {
        return false;
      }
    }

    return true;
  }

  private static getBaseRate(employee: any): number {
    switch ((employee.payRateType || "hourly").toLowerCase()) {
      case "daily": {
        // Convert daily rate to hourly equivalent for fair pro-rata calculation
        // Based on 7 workdays per week
        const dayRate = parseFloat(employee.dayRate) || 0;
        const weeklyHours = parseFloat(employee.weeklyHours) || 40;
        const standardWorkdaysPerWeek = 7;
        const hoursPerDay = standardWorkdaysPerWeek > 0 ? weeklyHours / standardWorkdaysPerWeek : 0;
        return hoursPerDay > 0 ? dayRate / hoursPerDay : 0;
      }
      case "salary": {
        // Convert annual salary to an effective hourly rate (UNCHANGED)
        const annualSalary = parseFloat(employee.salary) || 0;
        const weeklyHours = parseFloat(employee.weeklyHours) || 40;
        return weeklyHours > 0 ? annualSalary / 52 / weeklyHours : 0;
      }
      case "hourly":
      default:
        // Direct hourly rate (UNCHANGED)
        return parseFloat(employee.hourlyRate) || 0;
    }
  }

  private static findApplicableExceptions(
    shift: any,
    exceptions: any[],
    employee: any,
    workplaceTz: string
  ): any[] {
    const melShiftStart = this.toMelbourne(
      shift.startTime,
      workplaceTz
    );
    const melShiftEnd = this.toMelbourne(shift.endTime, workplaceTz);

    return exceptions
      .filter((ex) => ex.isActive)
      .filter((ex) => {
        if (
          ex.startDate &&
          melShiftStart.isBefore(
            this.toMelbourne(ex.startDate, workplaceTz).startOf("day")
          )
        )
          return false;
        if (
          ex.endDate &&
          melShiftEnd.isAfter(
            this.toMelbourne(ex.endDate, workplaceTz).endOf("day")
          )
        )
          return false;

        if (ex.dayOfWeek) {
          const weekDay = melShiftStart.format("dddd").toLowerCase();
          if (ex.dayOfWeek.toLowerCase() !== weekDay) return false;
        }

        if (ex.timeStart && ex.timeEnd) {
          const [h1, m1] = ex.timeStart.split(":").map(Number);
          const [h2, m2] = ex.timeEnd.split(":").map(Number);

          const exStart = melShiftStart.clone().hour(h1).minute(m1).second(0);
          const exEnd = melShiftStart.clone().hour(h2).minute(m2).second(0);

          if (
            melShiftEnd.isSameOrBefore(exStart) ||
            melShiftStart.isSameOrAfter(exEnd)
          ) {
            return false;
          }
        }

        return true;
      });
  }

  private static calculateExceptionRate(
    exception: any,
    duration: number,
    employeePayRateType: string
  ): number {
    const rate = parseFloat(exception.rate) || 0;
    if (exception.rateType === "fixed") return rate / duration;
    if ((exception.rateType || "").toLowerCase() === "daily") return rate / 8;
    return rate;
  }

  private static calculateAnnualizedLeave(employee: any, totalPay: number) {
    if (employee.payRateType !== "salary") return { holiday: 0, sick: 0 };

    const holidayAllowance = employee.holidayAllowance || 20;
    const sickAllowance = employee.sickAllowance || 10;
    const holidayLoading = (holidayAllowance / 260) * totalPay;
    const sickLoading = (sickAllowance / 260) * totalPay;

    return { holiday: holidayLoading, sick: sickLoading };
  }

  static generateXeroExport(payrolls: PayrollCalculation[]): string {
    // Generate Xero-compatible CSV format
    const headers = [
      'Employee ID',
      'Pay Period',
      'Regular Hours',
      'Overtime Hours',
      'Penalty Hours',
      'Exception Hours',
      'Holiday Leave Loading',
      'Sick Leave Loading',
      'Total Pay',
      'Pay Rate Type'
    ];

    const rows = payrolls.map(p => {
      const exceptionHours = p.breakdown
        .filter(b => b.type === 'exception')
        .reduce((sum, b) => sum + b.hours, 0);

      return [
        p.employeeId,
        `${p.period.start.toISOString().split('T')[0]} to ${p.period.end.toISOString().split('T')[0]}`,
        p.regularHours.toFixed(2),
        p.overtimeHours.toFixed(2),
        (p.penaltyHours.saturday + p.penaltyHours.sunday + p.penaltyHours.publicHoliday).toFixed(2),
        exceptionHours.toFixed(2),
        p.annualizedLeave.holiday.toFixed(2),
        p.annualizedLeave.sick.toFixed(2),
        p.totalPay.toFixed(2),
        p.breakdown[0]?.payRateType || 'hourly'
      ];
    });

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  static generateMyobExport(payrolls: PayrollCalculation[]): string {
    // Generate MYOB-compatible CSV format
    const headers = [
      'Employee ID',
      'Pay Period Start',
      'Pay Period End',
      'Regular Hours',
      'Overtime Hours',
      'Penalty Hours',
      'Exception Hours',
      'Casual Loading',
      'Holiday Loading',
      'Sick Loading',
      'Total Pay',
      'Pay Rate Type'
    ];

    const rows = payrolls.map(p => {
      const exceptionHours = p.breakdown
        .filter(b => b.type === 'exception')
        .reduce((sum, b) => sum + b.hours, 0);

      return [
        p.employeeId,
        p.period.start.toISOString().split('T')[0],
        p.period.end.toISOString().split('T')[0],
        p.regularHours.toFixed(2),
        p.overtimeHours.toFixed(2),
        (p.penaltyHours.saturday + p.penaltyHours.sunday + p.penaltyHours.publicHoliday).toFixed(2),
        exceptionHours.toFixed(2),
        (p.casualLoading * 100).toFixed(1) + '%',
        p.annualizedLeave.holiday.toFixed(2),
        p.annualizedLeave.sick.toFixed(2),
        p.totalPay.toFixed(2),
        p.breakdown[0]?.payRateType || 'hourly'
      ];
    });

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }

  static async syncToIntegrations(workplaceId: number, payrollCalculations: PayrollCalculation[]): Promise<void> {
    const results = [];

    // Check if Xero integration is enabled and auto-sync is on
    const xeroEnabled = await storage.getSetting(workplaceId, 'integrations', 'xero_enabled');
    const xeroAutoSync = await storage.getSetting(workplaceId, 'integrations', 'xero_auto_sync');

    if (xeroEnabled?.settingValue === true && xeroAutoSync?.settingValue === true) {
      try {
        const xeroService = new XeroIntegrationService(workplaceId);
        await xeroService.syncPayrollData(payrollCalculations);
        results.push({ integration: 'Xero', status: 'success' });
      } catch (error) {
        console.error('Failed to sync to Xero:', error);
        results.push({ integration: 'Xero', status: 'failed', error: error.message });
      }
    }

    // Check if MYOB integration is enabled and auto-sync is on
    const myobEnabled = await storage.getSetting(workplaceId, 'integrations', 'myob_enabled');
    const myobAutoSync = await storage.getSetting(workplaceId, 'integrations', 'myob_auto_sync');

    if (myobEnabled?.settingValue === true && myobAutoSync?.settingValue === true) {
      try {
        const myobService = new MyobIntegrationService(workplaceId);
        await myobService.syncPayrollData(payrollCalculations);
        results.push({ integration: 'MYOB', status: 'success' });
      } catch (error) {
        console.error('Failed to sync to MYOB:', error);
        results.push({ integration: 'MYOB', status: 'failed', error: error.message });
      }
    }

    return results;
  }

  static async exportToIntegration(workplaceId: number, payrollCalculations: PayrollCalculation[], integration: 'xero' | 'myob', format: 'csv' | 'json' = 'csv'): Promise<string> {
    if (integration === 'xero') {
      const xeroService = new XeroIntegrationService(workplaceId);
      if (format === 'csv') {
        return await xeroService.exportPayrollData(payrollCalculations);
      } else {
        return JSON.stringify(payrollCalculations, null, 2);
      }
    } else if (integration === 'myob') {
      const myobService = new MyobIntegrationService(workplaceId);
      if (format === 'csv') {
        return await myobService.exportPayrollData(payrollCalculations);
      } else {
        return JSON.stringify(payrollCalculations, null, 2);
      }
    }

    throw new Error(`Unsupported integration: ${integration}`);
  }

  static async testIntegrationConnection(workplaceId: number, integration: 'xero' | 'myob'): Promise<boolean> {
    try {
      if (integration === 'xero') {
        const xeroService = new XeroIntegrationService(workplaceId);
        return await xeroService.testConnection();
      } else if (integration === 'myob') {
        const myobService = new MyobIntegrationService(workplaceId);
        return await myobService.testConnection();
      }
      return false;
    } catch (error) {
      console.error(`Failed to test ${integration} connection:`, error);
      return false;
    }
  }

  static async syncEmployeeToIntegrations(workplaceId: number, employee: any): Promise<void> {
    const results = [];

    // Check if Xero integration is enabled
    const xeroEnabled = await storage.getSetting(workplaceId, 'integrations', 'xero_enabled');
    if (xeroEnabled?.settingValue === true) {
      try {
        const xeroService = new XeroIntegrationService(workplaceId);
        await xeroService.syncEmployee(employee);
        results.push({ integration: 'Xero', status: 'success' });
      } catch (error) {
        console.error('Failed to sync employee to Xero:', error);
        results.push({ integration: 'Xero', status: 'failed', error: error.message });
      }
    }

    // Check if MYOB integration is enabled
    const myobEnabled = await storage.getSetting(workplaceId, 'integrations', 'myob_enabled');
    if (myobEnabled?.settingValue === true) {
      try {
        const myobService = new MyobIntegrationService(workplaceId);
        await myobService.syncEmployee(employee);
        results.push({ integration: 'MYOB', status: 'success' });
      } catch (error) {
        console.error('Failed to sync employee to MYOB:', error);
        results.push({ integration: 'MYOB', status: 'failed', error: error.message });
      }
    }

    return results;
  }
}








