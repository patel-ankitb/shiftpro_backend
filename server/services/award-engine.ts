
export interface AwardRule {
  id: string;
  name: string;
  industry: string;
  rules: {
    minimumHours: number;
    maximumHours: number;
    minimumRestPeriod: number;
    penaltyRates: {
      saturday: number;
      sunday: number;
      publicHoliday: number;
      overtime: number;
    };
    breakRules: {
      minShiftForMealBreak: number;
      mealBreakDuration: number;
      restBreakInterval: number;
    };
    casualLoading: number;
  };
}

export class AwardEngine {
  private static awards: AwardRule[] = [
    {
      id: "retail-2020",
      name: "General Retail Industry Award 2020",
      industry: "retail",
      rules: {
        minimumHours: 3,
        maximumHours: 9,
        minimumRestPeriod: 12,
        penaltyRates: {
          saturday: 1.25,
          sunday: 1.5,
          publicHoliday: 2.5,
          overtime: 1.5
        },
        breakRules: {
          minShiftForMealBreak: 5,
          mealBreakDuration: 30,
          restBreakInterval: 4
        },
        casualLoading: 0.25
      }
    }
  ];

  static validateShift(shift: any, awardId: string): { valid: boolean; violations: string[] } {
    const award = this.awards.find(a => a.id === awardId);
    if (!award) return { valid: false, violations: ["Award not found"] };

    const violations: string[] = [];
    const duration = this.calculateShiftDuration(shift.startTime, shift.endTime);

    // Validate minimum hours
    if (duration < award.rules.minimumHours) {
      violations.push(`Minimum ${award.rules.minimumHours} hours required per shift`);
    }

    // Validate maximum hours
    if (duration > award.rules.maximumHours) {
      violations.push(`Maximum ${award.rules.maximumHours} hours per shift exceeded`);
    }

    // Validate meal break for long shifts
    if (duration >= award.rules.breakRules.minShiftForMealBreak && 
        shift.breakMinutes < award.rules.breakRules.mealBreakDuration) {
      violations.push(`${award.rules.breakRules.mealBreakDuration}-minute meal break required for ${award.rules.breakRules.minShiftForMealBreak}+ hour shifts`);
    }

    return { valid: violations.length === 0, violations };
  }

  static calculatePenaltyRate(date: Date, isOvertime: boolean, awardId: string): number {
    const award = this.awards.find(a => a.id === awardId);
    if (!award) return 1;

    const dayOfWeek = date.getDay();
    
    if (isOvertime) return award.rules.penaltyRates.overtime;
    // if (dayOfWeek === 0) return award.rules.penaltyRates.sunday; // Sunday
    // if (dayOfWeek === 6) return award.rules.penaltyRates.saturday; // Saturday
    
    // TODO: Add public holiday detection
    return 1;
  }

  private static calculateShiftDuration(startTime: string, endTime: string): number {
    const [startHour, startMin] = startTime.split(':').map(Number);
    const [endHour, endMin] = endTime.split(':').map(Number);
    return (endHour * 60 + endMin - startHour * 60 - startMin) / 60;
  }
}
