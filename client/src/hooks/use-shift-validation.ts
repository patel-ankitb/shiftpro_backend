import { useQuery } from "@tanstack/react-query";
import moment from "moment-timezone";

interface UseShiftValidationProps {
  timeZone: string;
}

export const useShiftValidation = ({ timeZone }: UseShiftValidationProps) => {
  const { data: shifts = [] } = useQuery<any[]>({
    queryKey: ['/api/shifts'],
  });

  const checkTimeOverlap = (
    employeeId: number, 
    startTime: string, 
    endTime: string, 
    date: Date, 
    excludeShiftId?: number
  ): boolean => {
    if (!employeeId || !startTime || !endTime || !date) return false;
    
    const employeeShifts = shifts.filter((s: any) => 
      s.employeeId === employeeId && 
      s.id !== excludeShiftId &&
      moment.tz(s.startTime, timeZone).format('YYYY-MM-DD') === moment.tz(date, timeZone).format('YYYY-MM-DD')
    );
    
    const newStart = moment.tz(`${moment.tz(date, timeZone).format('YYYY-MM-DD')} ${startTime}`, timeZone);
    let newEnd = moment.tz(`${moment.tz(date, timeZone).format('YYYY-MM-DD')} ${endTime}`, timeZone);
    
    // Handle overnight shifts (end time is next day)
    if (endTime < startTime) {
      newEnd = newEnd.add(1, 'day');
    }
    
    return employeeShifts.some((existingShift: any) => {
      const existingStart = moment.tz(existingShift.startTime, timeZone);
      let existingEnd = moment.tz(existingShift.endTime, timeZone);
      
      // Handle overnight existing shifts
      if (existingEnd.isBefore(existingStart)) {
        existingEnd = existingEnd.add(1, 'day');
      }
      
      return (
        (newStart.isBefore(existingEnd) && newEnd.isAfter(existingStart))
      );
    });
  };

  const getOverlapErrorMessage = (
    formData: { employeeId?: number; startTime?: string; endTime?: string },
    employees: any[],
    isMultipleCells: boolean,
    selectedCells?: Set<string>,
    shift?: { id?: number; date?: Date } | null
  ): string | null => {
    if (!formData.employeeId || !formData.startTime || !formData.endTime) return null;
    
    if (isMultipleCells && selectedCells) {
      const conflictingCells = Array.from(selectedCells).filter(cellKey => {
        const [employeeIdStr, ...dateParts] = cellKey.split('-');
        const employeeId = parseInt(employeeIdStr);
        const dateStr = dateParts.join('-');
        const date = moment.tz(dateStr, timeZone).toDate();
        return checkTimeOverlap(employeeId, formData.startTime!, formData.endTime!, date);
      });
      
      if (conflictingCells.length > 0) {
        return `Time conflict detected for ${conflictingCells.length} selected cell(s). Please choose different times.`;
      }
    } else {
      const date = shift?.date || new Date();
      if (checkTimeOverlap(formData.employeeId, formData.startTime, formData.endTime, date, shift?.id)) {
        const employeeName = employees?.find(emp => emp.id === formData.employeeId);
        return `${employeeName?.firstName} ${employeeName?.lastName} already has a shift during this time on ${moment.tz(date, timeZone).format("MMM D, YYYY")}.`;
      }
    }
    
    return null;
  };

  return { checkTimeOverlap, getOverlapErrorMessage };
};