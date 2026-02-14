import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Send, CheckCircle, Search, Users, AlertCircle, Mail } from "lucide-react";
import { UserAvatar } from "@/components/ui/user-avatar";
import moment from "moment-timezone";

export function PublishScheduleDialog({
  open,
  onOpenChange,
  employees = [],
  shifts = [],
  onPublish,
  isPublishing = false,
  weekStart,
  weekEnd,
  showProfilePhoto = true,
  getShiftsForEmployee,
  timeZone
}) {
  const [selectedEmployees, setSelectedEmployees] = useState(new Set());
  const [searchTerm, setSearchTerm] = useState("");
  const [selectAll, setSelectAll] = useState(false);

  // Filter employees who have shifts in the current week
  const employeesWithShifts = employees.filter(emp => {
    const empShifts = getShiftsForEmployee ? getShiftsForEmployee(emp.id) : [];
    return empShifts.length > 0;
  });

  // Filter employees based on search
  const filteredEmployees = employeesWithShifts.filter(emp => {
    const fullName = `${emp.firstName} ${emp.lastName}`.toLowerCase();
    return fullName.includes(searchTerm.toLowerCase());
  });
  console.log("🚀 ~ PublishScheduleDialog ~ filteredEmployees:", filteredEmployees)

  // Count shifts per employee
  const getEmployeeShiftCount = (employeeId) => {
    if (!getShiftsForEmployee || !weekStart || !weekEnd) return 0;

    const start = new Date(weekStart);
    const end = new Date(weekEnd);

    return getShiftsForEmployee(employeeId).filter((shift) => {
      const shiftDate = new Date(shift.startTime); // adjust key if different
      return shiftDate >= start && shiftDate <= end;
    }).length;
  };


  // Toggle employee selection
  const toggleEmployee = (employeeId) => {
    const newSelection = new Set(selectedEmployees);
    if (newSelection.has(employeeId)) {
      newSelection.delete(employeeId);
    } else {
      newSelection.add(employeeId);
    }
    setSelectedEmployees(newSelection);
    setSelectAll(newSelection.size === filteredEmployees.length);
  };

  // Toggle select all
  const handleSelectAll = () => {
    if (selectAll) {
      setSelectedEmployees(new Set());
      setSelectAll(false);
    } else {
      const allIds = new Set(filteredEmployees.map(emp => emp.id));
      setSelectedEmployees(allIds);
      setSelectAll(true);
    }
  };


  // Reset state when dialog closes
  const handleOpenChange = (open) => {
    if (!open) {
      setSelectedEmployees(new Set());
      setSelectAll(false);
      setSearchTerm("");
    }
    onOpenChange(open);
  };

  // Handle publish
  const handlePublish = (sendToAll = false) => {
    if (sendToAll) {
      // Send to all employees with shifts
      onPublish([]);
    } else {
      // Send to selected employees only
      onPublish(Array.from(selectedEmployees));
      handleOpenChange(false);
    }
  };

  const weekRange =
    weekStart && weekEnd
      ? `${moment(weekStart).tz(timeZone).format("MMM DD")} – ${moment(weekEnd).tz(timeZone).format(
        "MMM DD, YYYY"
      )}`
      : "";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="h-[80vh] max-h-[90vh] flex flex-col p-0 overflow-hidden">

        {/* ===== Header ===== */}
        <DialogHeader className="px-5 pt-5 pb-1 space-y-1">
          {/* Line 1: Title + Week */}
          <DialogTitle className="flex items-center gap-3 text-base">
            <Send className="h-4.5 w-4.5 text-primary" />
            <span>Publish Schedule</span>

            {weekRange && (
              <span className="text-xs text-muted-foreground">
                · {weekRange}
              </span>
            )}
          </DialogTitle>

          {/* Line 2: Description */}
          <DialogDescription className="text-sm text-muted-foreground">
            Notify employees about their weekly shifts
          </DialogDescription>
        </DialogHeader>



        {/* ===== Search + Select All ===== */}
        <div className="px-5 pb-3 space-y-2 border-b">
         

          <div className="flex items-center gap-3  ">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search employees..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9 h-9"
              />
            </div>

            {/* Select all */}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSelectAll}
              className="h-9 px-2 text-primary"
            >
              {selectAll ? "Clear" : "Select all"}
            </Button>
          </div>




        </div>

        {/* ===== Employee List ===== */}
        <ScrollArea className="flex-1">
          <div className="px-4 py-3 space-y-1.5">
            {filteredEmployees.length === 0 ? (
              <div className="py-10 text-center text-muted-foreground">
                <AlertCircle className="h-10 w-10 mx-auto mb-2 opacity-50" />
                <p className="text-sm font-medium">No employees found</p>
                <p className="text-xs mt-1">
                  {searchTerm
                    ? "Try adjusting your search"
                    : "Add shifts to the schedule first"}
                </p>
              </div>
            ) : (
              filteredEmployees.map((employee) => {
                const isSelected = selectedEmployees.has(employee.id);
                const shiftCount = getEmployeeShiftCount(employee.id);

                return (
                  <div
                    key={employee.id}
                    onClick={() => toggleEmployee(employee.id)}
                    className={`
                flex items-center gap-3 rounded-md px-3 py-2.5
                transition-colors cursor-pointer
                ${isSelected
                        ? "bg-primary/8 ring-1 ring-primary/30"
                        : "hover:bg-muted/60"
                      }
              `}
                  >
                    <Checkbox
                      checked={isSelected}
                      onCheckedChange={() => toggleEmployee(employee.id)}
                      onClick={(e) => e.stopPropagation()}
                    />

                    <UserAvatar
                      user={{
                        firstName: employee.firstName || "",
                        lastName: employee.lastName || "",
                        profilePicture: showProfilePhoto
                          ? employee.profilePhoto
                          : "",
                      }}
                      className="h-8 w-8"
                    />

                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {employee.firstName} {employee.lastName}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {employee.user.email || "No email"}
                      </p>
                    </div>

                    <span className="text-xs text-muted-foreground">
                      {shiftCount} shifts
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </ScrollArea>

        {/* ===== Footer ===== */}
        <div className="flex gap-2 px-5 py-3 border-t">
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isPublishing}
            className="flex-1 h-9"
          >
            Cancel
          </Button>

          <Button
            onClick={() => handlePublish(false)}
            disabled={isPublishing || selectedEmployees.size === 0}
            className="flex-1 h-9"
          >
            <Mail className="h-4 w-4 mr-1.5" />
            Publish & Notify ({selectedEmployees.size})

          </Button>
        </div>
      </DialogContent>

    </Dialog>
  );
}
