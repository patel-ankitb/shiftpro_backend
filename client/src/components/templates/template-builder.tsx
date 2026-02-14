import { useState, useRef, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Trash2, Copy, AlertTriangle, CheckCircle, Clock, Users, DollarSign } from "lucide-react";
import { cn } from "@/lib/utils";
import { useQuery } from "@tanstack/react-query";

interface ShiftBlock {
  id: string;
  startTime: string;
  endTime: string;
  department?: string;
  shiftType: string;
  breakMinutes: number;
  minimumStaff: number;
  position: { x: string | number; y: number };
  width: number;
}

interface TemplateBuilderProps {
  onSave: (templateData: any) => void;
  initialData?: any;
}

export default function TemplateBuilder({ onSave, initialData }: TemplateBuilderProps) {
  const [shifts, setShifts] = useState<ShiftBlock[]>(initialData?.shifts || []);
  const [selectedShift, setSelectedShift] = useState<string | null>(null);
  const [draggedShift, setDraggedShift] = useState<string | null>(null);
  const [violations, setViolations] = useState<string[]>([]);
  const gridRef = useRef<HTMLDivElement>(null);

  // Fetch departments and shift types from API
  const { data: departments } = useQuery({
    queryKey: ["/api/departments"],
  });

  const { data: shiftTypes } = useQuery({
    queryKey: ["/api/shift-types"],
  });

  const timeSlots = Array.from({ length: 24 }, (_, i) => 
    `${i.toString().padStart(2, '0')}:00`
  );

  // Fair Work Act validation rules
  const validateTemplate = useCallback((shiftsData: ShiftBlock[]) => {
    const newViolations: string[] = [];

    shiftsData.forEach((shift, index) => {
      const startHour = parseInt(shift.startTime.split(':')[0]);
      const endHour = parseInt(shift.endTime.split(':')[0]);
      const duration = endHour - startHour;

      // Minimum 3-hour rule
      if (duration < 3) {
        newViolations.push(`Shift ${index + 1}: Minimum 3 hours required (Fair Work Act)`);
      }

      // Maximum 9-hour rule without agreement
      if (duration > 9) {
        newViolations.push(`Shift ${index + 1}: Maximum 9 hours per day without agreement`);
      }

      // Meal break requirement for 5+ hour shifts
      if (duration >= 5 && shift.breakMinutes < 30) {
        newViolations.push(`Shift ${index + 1}: 30-minute meal break required for 5+ hour shifts`);
      }

      // Check for overlapping shifts requiring 12-hour rest
      shiftsData.forEach((otherShift, otherIndex) => {
        if (index !== otherIndex) {
          const otherEndHour = parseInt(otherShift.endTime.split(':')[0]);
          const restPeriod = startHour - otherEndHour;
          if (restPeriod > 0 && restPeriod < 12) {
            newViolations.push(`Insufficient rest period between shifts (minimum 12 hours required)`);
          }
        }
      });
    });

    setViolations(newViolations);
    return newViolations.length === 0;
  }, []);

  const calculatePositionFromTime = (startTime: string, endTime: string, shiftIndex: number) => {
    const startHour = parseInt(startTime.split(':')[0]);
    const endHour = parseInt(endTime.split(':')[0]);
    const duration = endHour - startHour;
    
    // Calculate x position based on start time (9 AM = 37.5% of 24 hours)
    const x = (startHour / 24) * 100; // Percentage position
    const y = 60 + shiftIndex * 80; // Vertical stacking
    const width = Math.max(120, (duration / 24) * 100 * 8); // Width based on duration
    
    return { x: `${x}%`, y, width };
  };

  const addShift = () => {
    const startTime = "09:00";
    const endTime = "17:00";
    const position = calculatePositionFromTime(startTime, endTime, shifts.length);
    
    // Use first available department and shift type
    const defaultDepartment = departments?.[0]?.name || "General";
    const defaultShiftType = shiftTypes?.[0]?.name || "morning";
    
    const newShift: ShiftBlock = {
      id: Date.now().toString(),
      startTime,
      endTime,
      department: defaultDepartment,
      shiftType: defaultShiftType,
      breakMinutes: 30,
      minimumStaff: 1,
      position: { x: position.x, y: position.y },
      width: position.width,
    };
    
    const newShifts = [...shifts, newShift];
    setShifts(newShifts);
    setSelectedShift(newShift.id);
    validateTemplate(newShifts);
  };

  const updateShift = (id: string, updates: Partial<ShiftBlock>) => {
    const newShifts = shifts.map(shift => 
      shift.id === id ? { ...shift, ...updates } : shift
    );
    setShifts(newShifts);
    validateTemplate(newShifts);
  };

  const deleteShift = (id: string) => {
    const newShifts = shifts.filter(shift => shift.id !== id);
    setShifts(newShifts);
    validateTemplate(newShifts);
  };

  const duplicateShift = (shift: ShiftBlock) => {
    const newShift = {
      ...shift,
      id: Date.now().toString(),
      position: { 
        x: typeof shift.position.x === 'string' ? shift.position.x : shift.position.x + 20, 
        y: shift.position.y + 20 
      },
    };
    const newShifts = [...shifts, newShift];
    setShifts(newShifts);
    validateTemplate(newShifts);
  };

  const handleDragStart = (e: React.DragEvent, shiftId: string) => {
    setDraggedShift(shiftId);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (!draggedShift || !gridRef.current) return;

    const rect = gridRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    // Calculate time based on horizontal position percentage
    const xPercentage = (x / rect.width) * 100;
    const timeIndex = Math.floor((xPercentage / 100) * 24);
    const newStartTime = `${Math.max(0, Math.min(23, timeIndex)).toString().padStart(2, '0')}:00`;
    
    // Calculate end time (maintain duration)
    const currentShift = shifts.find(s => s.id === draggedShift);
    if (currentShift) {
      const currentDuration = calculateShiftDuration(currentShift.startTime, currentShift.endTime);
      const endHour = Math.min(24, timeIndex + currentDuration);
      const newEndTime = `${endHour.toString().padStart(2, '0')}:00`;
      
      // Calculate new width based on duration
      const newWidth = Math.max(120, (currentDuration / 24) * rect.width);
      
      updateShift(draggedShift, { 
        position: { x: `${xPercentage}%`, y },
        startTime: newStartTime,
        endTime: newEndTime,
        width: newWidth
      });
    }
    
    setDraggedShift(null);
  };

  const calculateShiftDuration = (startTime: string, endTime: string) => {
    const start = parseInt(startTime.split(':')[0]);
    const end = parseInt(endTime.split(':')[0]);
    return end - start;
  };

  const getShiftTypeColor = (type: string) => {
    const shiftType = shiftTypes?.find(st => st.name === type);
    if (shiftType && shiftType.color) {
      // Extract background color from the color string (e.g., "bg-blue-100 text-blue-800" -> "bg-blue-500")
      const bgColor = shiftType.color.split(' ')[0];
      // Convert light colors to darker versions for better contrast
      const darkBgColor = bgColor.replace('-100', '-500').replace('-200', '-500').replace('-300', '-600');
      return darkBgColor;
    }
    return "bg-blue-500"; // Default color
  };

  const calculateTotalCost = () => {
    return shifts.reduce((total, shift) => {
      const duration = calculateShiftDuration(shift.startTime, shift.endTime);
      const breakHours = shift.breakMinutes / 60;
      const paidHours = duration - breakHours;
      const baseCost = paidHours * 25 * shift.minimumStaff; // $25/hour base rate
      
      // Apply penalty rates for evening/night shifts
      const penaltyMultiplier = shift.shiftType === "evening" ? 1.2 : shift.shiftType === "night" ? 1.5 : 1;
      return total + (baseCost * penaltyMultiplier);
    }, 0);
  };

  const handleSave = () => {
    if (violations.length > 0) {
      alert("Please resolve all compliance violations before saving.");
      return;
    }

    const templateData = {
      shifts: shifts.map(shift => ({
        startTime: shift.startTime,
        endTime: shift.endTime,
        department: shift.department,
        shiftType: shift.shiftType,
        breakMinutes: shift.breakMinutes,
        minimumStaff: shift.minimumStaff,
      })),
      rules: {
        minimumHours: Math.min(...shifts.map(s => calculateShiftDuration(s.startTime, s.endTime))),
        maximumHours: Math.max(...shifts.map(s => calculateShiftDuration(s.startTime, s.endTime))),
        totalStaffRequired: shifts.reduce((sum, s) => sum + s.minimumStaff, 0),
        estimatedCost: calculateTotalCost(),
        complianceValidated: true,
      },
      metadata: {
        createdWith: "visual-builder",
        shiftCount: shifts.length,
        violations: violations,
      }
    };

    onSave(templateData);
  };

  return (
    <div className="space-y-6">
      {/* Header with Actions */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Visual Template Builder</h3>
          <p className="text-sm text-muted-foreground">Drag and drop to design shift templates</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={addShift}>
            Add Shift
          </Button>
          <Button onClick={handleSave} disabled={violations.length > 0}>
            Save Template
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Canvas */}
        <div className="lg:col-span-3">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Schedule Canvas
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div
                ref={gridRef}
                className="relative min-h-[500px] border-2 border-dashed border-muted rounded-lg p-4 bg-muted/20"
                onDragOver={handleDragOver}
                onDrop={handleDrop}
              >
                {/* Time Grid Lines */}
                <div className="absolute inset-0 pointer-events-none">
                  {timeSlots.map((time, index) => (
                    <div
                      key={time}
                      className="absolute border-l border-muted-foreground/20"
                      style={{ left: `${(index / 24) * 100}%`, height: '100%' }}
                    >
                      <span className="text-xs text-muted-foreground bg-background px-1 rounded">
                        {time}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Hour labels at bottom */}
                <div className="absolute bottom-2 left-0 right-0 flex justify-between pointer-events-none">
                  {timeSlots.filter((_, i) => i % 3 === 0).map((time, index) => (
                    <span key={time} className="text-xs text-muted-foreground font-medium">
                      {time}
                    </span>
                  ))}
                </div>

                {/* Shift Blocks */}
                {shifts.map((shift) => (
                  <div
                    key={shift.id}
                    draggable
                    onDragStart={(e) => handleDragStart(e, shift.id)}
                    className={cn(
                      "absolute cursor-move rounded-lg p-3 text-white shadow-lg",
                      "hover:shadow-xl transition-shadow",
                      getShiftTypeColor(shift.shiftType),
                      selectedShift === shift.id && "ring-2 ring-white ring-offset-2"
                    )}
                    style={{
                      left: typeof shift.position.x === 'string' ? shift.position.x : shift.position.x,
                      top: shift.position.y,
                      width: shift.width,
                      minWidth: '120px',
                    }}
                    onClick={() => setSelectedShift(shift.id)}
                  >
                    <div className="space-y-1">
                      <div className="font-medium text-sm">
                        {shift.startTime} - {shift.endTime}
                      </div>
                      <div className="text-xs opacity-90">
                        {calculateShiftDuration(shift.startTime, shift.endTime)}h
                        {shift.department && ` • ${shift.department}`}
                      </div>
                      <div className="text-xs opacity-75">
                        {shift.minimumStaff} staff • {shift.breakMinutes}min break
                      </div>
                      {!shift.department && (
                        <div className="text-xs opacity-60 italic">
                          Click to set department
                        </div>
                      )}
                    </div>
                    <div className="absolute top-1 right-1 flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 w-6 p-0 text-white hover:bg-white/20"
                        onClick={(e) => {
                          e.stopPropagation();
                          duplicateShift(shift);
                        }}
                      >
                        <Copy className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-6 w-6 p-0 text-white hover:bg-white/20"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteShift(shift.id);
                        }}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))}

                {/* Empty State */}
                {shifts.length === 0 && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="text-center text-muted-foreground">
                      <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p className="font-medium">No shifts added yet</p>
                      <p className="text-sm">Click "Add Shift" to start building your template</p>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Properties Panel */}
        <div className="space-y-4">
          {/* Shift Properties */}
          {selectedShift && (
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
                <CardTitle className="text-base">Shift Properties</CardTitle>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setSelectedShift(null)}
                >
                  &times;
                </Button>
              </CardHeader>
              <CardContent className="space-y-4">
                {(() => {
                  const shift = shifts.find(s => s.id === selectedShift);
                  if (!shift) return null;

                  return (
                    <>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <Label className="text-xs">Start Time</Label>
                          <Select
                            value={shift.startTime}
                            onValueChange={(value) => updateShift(shift.id, { startTime: value })}
                          >
                            <SelectTrigger className="h-8">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {timeSlots.map(time => (
                                <SelectItem key={time} value={time}>{time}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div>
                          <Label className="text-xs">End Time</Label>
                          <Select
                            value={shift.endTime}
                            onValueChange={(value) => updateShift(shift.id, { endTime: value })}
                          >
                            <SelectTrigger className="h-8">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {timeSlots.map(time => (
                                <SelectItem key={time} value={time}>{time}</SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div>
                        <Label className="text-xs">Shift Type</Label>
                        <Select
                          value={shift.shiftType}
                          onValueChange={(value: any) => updateShift(shift.id, { shiftType: value })}
                        >
                          <SelectTrigger className="h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {shiftTypes?.map(type => (
                              <SelectItem key={type.id} value={type.name}>{type.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label className="text-xs">Department</Label>
                        <Select
                          value={shift.department || departments?.[0]?.name || "General"}
                          onValueChange={(value) => updateShift(shift.id, { department: value })}
                        >
                          <SelectTrigger className="h-8">
                            <SelectValue placeholder="Select department" />
                          </SelectTrigger>
                          <SelectContent>
                            {departments?.map(dept => (
                              <SelectItem key={dept.id} value={dept.name}>{dept.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label className="text-xs">Break Minutes</Label>
                        <Input
                          type="number"
                          value={shift.breakMinutes}
                          onChange={(e) => updateShift(shift.id, { breakMinutes: parseInt(e.target.value) || 0 })}
                          className="h-8"
                        />
                      </div>

                      <div>
                        <Label className="text-xs">Minimum Staff</Label>
                        <Input
                          type="number"
                          value={shift.minimumStaff}
                          onChange={(e) => updateShift(shift.id, { minimumStaff: parseInt(e.target.value) || 1 })}
                          className="h-8"
                          min="1"
                        />
                      </div>
                    </>
                  );
                })()}
              </CardContent>
            </Card>
          )}

          {/* Template Stats */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="h-4 w-4" />
                Template Stats
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span>Total Shifts:</span>
                <Badge variant="outline">{shifts.length}</Badge>
              </div>
              <div className="flex justify-between text-sm">
                <span>Total Staff:</span>
                <Badge variant="outline">
                  {shifts.reduce((sum, s) => sum + s.minimumStaff, 0)}
                </Badge>
              </div>
              <div className="flex justify-between text-sm">
                <span>Est. Daily Cost:</span>
                <Badge variant="outline" className="flex items-center gap-1">
                  <DollarSign className="h-3 w-3" />
                  {calculateTotalCost().toFixed(0)}
                </Badge>
              </div>
            </CardContent>
          </Card>

          {/* Compliance Status */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                {violations.length === 0 ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-destructive" />
                )}
                Fair Work Compliance
              </CardTitle>
            </CardHeader>
            <CardContent>
              {violations.length === 0 ? (
                <div className="text-sm text-green-600">
                  ✓ All shifts comply with Fair Work Act requirements
                </div>
              ) : (
                <div className="space-y-2">
                  {violations.map((violation, index) => (
                    <Alert key={index} variant="destructive" className="py-2">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription className="text-xs">
                        {violation}
                      </AlertDescription>
                    </Alert>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}