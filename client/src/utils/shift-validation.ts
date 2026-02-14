import moment from "moment-timezone";

interface ValidateSaveButtonProps {
  formData: {
    employeeId?: number;
    startTime?: string;
    endTime?: string;
  };
  isMultipleCells: boolean;
  selectedCells?: Set<string>;
  shift?: { id?: number; date?: Date } | null;
  timeZone: string;
  checkTimeOverlap: (
    employeeId: number,
    startTime: string,
    endTime: string,
    date: Date,
    excludeShiftId?: number
  ) => boolean;
}

export const validateSaveButton = ({
  formData,
  isMultipleCells,
  selectedCells,
  shift,
  timeZone,
  checkTimeOverlap
}: ValidateSaveButtonProps): boolean => {
  if (!formData.employeeId || !formData.startTime || !formData.endTime) {
    return true; // Disabled if required fields missing
  }
  
  if (isMultipleCells && selectedCells) {
    return Array.from(selectedCells).some(cellKey => {
      const [employeeIdStr, ...dateParts] = cellKey.split('-');
      const employeeId = parseInt(employeeIdStr);
      const dateStr = dateParts.join('-');
      const date = moment.tz(dateStr, timeZone).toDate();
      
      return checkTimeOverlap(employeeId, formData.startTime!, formData.endTime!, date);
    });
  }
  
  const date = shift?.date || new Date();
  return checkTimeOverlap(formData.employeeId, formData.startTime, formData.endTime, date, shift?.id);
};