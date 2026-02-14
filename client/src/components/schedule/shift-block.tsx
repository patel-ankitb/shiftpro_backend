import { Badge } from "@/components/ui/badge";

interface ShiftBlockProps {
  shift: {
    id: number;
    employeeId: number;
    startTime: string;
    endTime: string;
    shiftType: string;
    employee?: {
      firstName: string;
      lastName: string;
    };
  };
}

export default function ShiftBlock({ shift }: ShiftBlockProps) {
  const getShiftTypeClass = (type: string) => {
    switch (type) {
      case "morning":
        return "shift-morning";
      case "afternoon":
        return "shift-afternoon";
      case "evening":
        return "shift-evening";
      case "night":
        return "shift-night";
      default:
        return "shift-morning";
    }
  };

  const formatTime = (timeString: string) => {
    const date = new Date(timeString);
    return date.toLocaleTimeString("en-AU", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "Australia/Sydney",
    });
  };

  const employeeName = shift.employee 
    ? `${shift.employee.firstName} ${shift.employee.lastName.charAt(0)}.`
    : `Employee ${shift.employeeId}`;

  return (
    <div
      className={`shift-block ${getShiftTypeClass(shift.shiftType)}`}
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData("application/json", JSON.stringify(shift));
      }}
    >
      <div className="font-medium text-xs">{employeeName}</div>
      <div className="text-xs opacity-90">
        {formatTime(shift.startTime)}-{formatTime(shift.endTime)}
      </div>
    </div>
  );
}
