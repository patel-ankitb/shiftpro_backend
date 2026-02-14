import React, { createContext, useContext, useState, useCallback } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { useToast } from '@/hooks/use-toast';
import { getWorkplaceTimezone } from '@/lib/date-utils';
import moment from 'moment-timezone';
import { setTimeInTimeZone } from '@/utils';
import { useAuth } from '@/hooks/use-auth';

interface TimeEntry {
  id: number;
  employeeId: number;
  clockIn: string;
  clockOut: string | null;
  breakMinutes: number;
  notes: string | null;
  isApproved: boolean;
  approvedAt: string | null;
  approvedClockIn: string | null;
  approvedClockOut: string | null;
  approvedBreakMinutes: number | null;
}

interface BulkEditData {
  startTime?: string;
  endTime?: string;
  breakMinutes?: number;
  notes?: string;
  approved?: boolean;
}

interface TimesheetContextType {
  selectedCells: Set<string>;
  editingCells: Set<string>;
  bulkEditData: BulkEditData | null;
  isProcessing: boolean;
  
  // Selection methods
  selectCell: (cellId: string) => void;
  deselectCell: (cellId: string) => void;
  selectMultipleCells: (cellIds: string[]) => void;
  clearSelection: () => void;
  selectAll: (cellIds: string[]) => void;
  
  // Editing methods
  startCellEdit: (cellId: string) => void;
  endCellEdit: (cellId: string) => void;
  
  // Bulk operations
  setBulkEditData: (data: BulkEditData) => void;
  applyBulkEdit: () => Promise<void>;
  bulkApprove: (approve: boolean) => Promise<void>;
  
  // Time entry operations
  updateTimeEntry: (timeEntry: TimeEntry, updates: Partial<TimeEntry>) => Promise<void>;
  createTimeEntry: (employeeId: number, day: Date, updates: Partial<TimeEntry>) => Promise<void>;
  approveTimeEntry: (timeEntry: TimeEntry, approved: boolean) => Promise<void>;
  updateNotes: (timeEntry: TimeEntry, notes: string) => Promise<void>;
  deleteTimeEntry: (id: number) => Promise<void>;
}

const TimesheetContext = createContext<TimesheetContextType | undefined>(undefined);

export function useTimesheetContext() {
  const context = useContext(TimesheetContext);
  if (!context) {
    throw new Error('useTimesheetContext must be used within a TimesheetProvider');
  }
  return context;
}

interface TimesheetProviderProps {
  children: React.ReactNode;
  timeEntries: TimeEntry[];
}

export function TimesheetProvider({ children, timeEntries }: TimesheetProviderProps) {
  const { user } = useAuth();
  const [selectedCells, setSelectedCells] = useState<Set<string>>(new Set());
  const [editingCells, setEditingCells] = useState<Set<string>>(new Set());
  const [bulkEditData, setBulkEditData] = useState<BulkEditData | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  
  const { toast } = useToast();
  const queryClient = useQueryClient();
  

  
    const timeZone = user?.workPlaceTz || "Australia/Melbourne";
   
  // Mutations
  const updateTimeEntryMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      return apiRequest(`/api/time-entries/${id}`, "PUT", data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-entries"] });
    }
  });

  const createTimeEntryMutation = useMutation({
    mutationFn: async (data: any) => {
      return apiRequest('/api/time-entries', 'POST', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-entries"] });
    }
  });

  const approveTimeEntryMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: any }) => {
      return apiRequest(`/api/time-entries/${id}/approve`, 'POST', data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-entries"] });
    }
  });

  const bulkApproveMutation = useMutation({
    mutationFn: async (timeEntryIds: number[]) => {
      return apiRequest('/api/time-entries/bulk-approve', 'POST', { timeEntryIds });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-entries"] });
      setSelectedCells(new Set());
    }
  });

  const bulkUpdateMutation = useMutation({
    mutationFn: async ({ timeEntryIds, data }: { timeEntryIds: number[]; data: any }) => {
      return apiRequest('/api/time-entries/bulk-update', 'POST', { timeEntryIds, data });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-entries"] });
      setSelectedCells(new Set());
    }
  });

  const deleteTimeEntryMutation = useMutation({
    mutationFn: async (id: number) => {
      return apiRequest(`/api/time-entries/${id}`, 'DELETE', {});
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/time-entries"] });
    }
  });

  // Selection methods
  const selectCell = useCallback((cellId: string) => {
    setSelectedCells(prev => new Set([...Array.from(prev), cellId]));
  }, []);

  const deselectCell = useCallback((cellId: string) => {
    setSelectedCells(prev => {
      const newSet = new Set(prev);
      newSet.delete(cellId);
      return newSet;
    });
  }, []);

  const selectMultipleCells = useCallback((cellIds: string[]) => {
    setSelectedCells(prev => new Set([...Array.from(prev), ...cellIds]));
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedCells(new Set());
  }, []);

  const selectAll = useCallback((cellIds: string[]) => {
    setSelectedCells(new Set(cellIds));
  }, []);

  // Editing methods
  const startCellEdit = useCallback((cellId: string) => {
    setEditingCells(prev => new Set([...Array.from(prev), cellId]));
  }, []);

  const endCellEdit = useCallback((cellId: string) => {
    setEditingCells(prev => {
      const newSet = new Set(prev);
      newSet.delete(cellId);
      return newSet;
    });
  }, []);

  // Get time entries for selected cells
  const getSelectedTimeEntries = useCallback(() => {
    const selectedTimeEntries: TimeEntry[] = [];
    Array.from(selectedCells).forEach(cellId => {
      const parts = cellId.split("-");
      const employeeId = parseInt(parts[0], 10);
      const dateStr = parts.slice(1).join("-"); // ensures full YYYY-MM-DD
      // const [employeeIdStr, dateStr] = cellId.split("-");

      // const employeeId = parseInt(employeeIdStr);
      const timeEntry = timeEntries.find(
        (entry) =>
          entry.employeeId === employeeId &&
          moment.tz(entry.clockIn, timeZone).format("YYYY-MM-DD") === dateStr
      );
      if (timeEntry) {
        selectedTimeEntries.push(timeEntry);
      }
    });
    return selectedTimeEntries;
  }, [selectedCells, timeEntries]);

  // // // Bulk operations
  // const applyBulkEdit = useCallback(async () => {
  //   if (!bulkEditData || selectedCells.size === 0) return;

  //   setIsProcessing(true);
  //   try {
  //     const selectedTimeEntries = getSelectedTimeEntries();
      
  //     // Handle both existing time entries and new ones
  //     const updatePromises: Promise<any>[] = [];
  //     let createdCount = 0;
  //     let updatedCount = 0;

  //     // Process each selected cell
  //     for (const cellId of Array.from(selectedCells)) {
  //       const [employeeIdStr, dateStr] = cellId.split('-');
  //       const employeeId = parseInt(employeeIdStr);
  //       const existingEntry = selectedTimeEntries.find(entry => 
  //         entry.employeeId === employeeId && 
  //         entry.clockIn.includes(dateStr)
  //       );

  //       if (existingEntry) {
  //         // Update existing time entry
  //         const updateData: any = {};
  //         if (bulkEditData.startTime) updateData.clockIn = `${dateStr}T${bulkEditData.startTime}:00.000Z`;
  //         if (bulkEditData.endTime) updateData.clockOut = `${dateStr}T${bulkEditData.endTime}:00.000Z`;
  //         if (bulkEditData.breakMinutes !== undefined) updateData.breakMinutes = bulkEditData.breakMinutes;
  //         if (bulkEditData.notes !== undefined) updateData.notes = bulkEditData.notes;

  //         if (Object.keys(updateData).length > 0) {
  //           updatePromises.push(
  //             updateTimeEntryMutation.mutateAsync({
  //               id: existingEntry.id,
  //               data: updateData
  //             })
  //           );
  //           updatedCount++;
  //         }
  //       } else {
  //         // Create new time entry if data is provided
  //         if (bulkEditData.startTime && bulkEditData.endTime) {
  //           const createData = {
  //             employeeId,
  //             clockIn: `${dateStr}T${bulkEditData.startTime}:00.000Z`,
  //             clockOut: `${dateStr}T${bulkEditData.endTime}:00.000Z`,
  //             breakMinutes: bulkEditData.breakMinutes || 0,
  //             notes: bulkEditData.notes || ''
  //           };
  //           updatePromises.push(createTimeEntryMutation.mutateAsync(createData));
  //           createdCount++;
  //         }
  //       }
  //     }

  //     await Promise.all(updatePromises);

  //     setBulkEditData(null);
  //     setSelectedCells(new Set());
  //     toast({
  //       title: "Bulk Update Applied",
  //       description: `Created ${createdCount} new entries, updated ${updatedCount} existing entries.`,
  //     });
  //   } catch (error) {
  //     console.error('Bulk edit error:', error);
  //     toast({
  //       title: "Error",
  //       description: "Failed to apply bulk updates. Please try again.",
  //       variant: "destructive",
  //     });
  //   } finally {
  //     setIsProcessing(false);
  //   }
  // }, [bulkEditData, selectedCells, getSelectedTimeEntries, updateTimeEntryMutation, createTimeEntryMutation, toast]);

   const applyBulkEdit = useCallback(async () => {
     if (!bulkEditData || selectedCells.size === 0) return;

     setIsProcessing(true);
     try {
       const selectedTimeEntries = getSelectedTimeEntries();
       const updatePromises: Promise<any>[] = [];
       let createdCount = 0;
       let updatedCount = 0;

       for (const cellId of Array.from(selectedCells)) {
         const parts = cellId.split("-");
         const employeeId = parseInt(parts[0], 10);
         const dateStr = parts.slice(1).join("-"); // ensures full YYYY-MM-DD
         const cellDate = moment.tz(dateStr, "YYYY-MM-DD", 'Asia/Kolkata').toDate();

         const existingEntry = selectedTimeEntries.find(
           (entry) =>
             entry.employeeId === employeeId &&
             moment.tz(entry.clockIn, timeZone). format("YYYY-MM-DD") === dateStr
         );

         if (existingEntry) {
           // Build update object
           const updateData: any = {};

           if (bulkEditData.startTime) {
             updateData.clockIn = setTimeInTimeZone(
               cellDate,
               bulkEditData.startTime,
               timeZone // <- pass current org/user timeZone
             ).toISOString();
           }

           if (bulkEditData.endTime) {
             updateData.clockOut = setTimeInTimeZone(
               cellDate,
               bulkEditData.endTime,
               timeZone
             ).toISOString();
           }

           if (bulkEditData.breakMinutes !== undefined) {
             updateData.breakMinutes = bulkEditData.breakMinutes;
           }

           if (bulkEditData.notes !== undefined) {
             updateData.notes = bulkEditData.notes;
            }
            
           if (Object.keys(updateData).length > 0) {
             updatePromises.push(
               updateTimeEntryMutation.mutateAsync({
                 id: existingEntry.id,
                 data: updateData,
               })
              );
              updatedCount++;
            }
         } else {
           // Create new entry
           if (bulkEditData.startTime && bulkEditData.endTime) {
             const createData = {
               employeeId,
               clockIn: setTimeInTimeZone(
                 cellDate,
                 bulkEditData.startTime,
                 timeZone
               ).toISOString(),
               clockOut: setTimeInTimeZone(
                 cellDate,
                 bulkEditData.endTime,
                 timeZone
               ).toISOString(),
               breakMinutes: bulkEditData.breakMinutes || 0,
               notes: bulkEditData.notes || "",
             };
             updatePromises.push(
               createTimeEntryMutation.mutateAsync(createData)
             );
             createdCount++;
           }
         }
       }

       await Promise.all(updatePromises);

       setBulkEditData(null);
       setSelectedCells(new Set());
       toast({
         title: "Bulk Update Applied",
         description: `Created ${createdCount} new entries, updated ${updatedCount} existing entries.`,
       });
     } catch (error) {
       console.error("Bulk edit error:", error);
       toast({
         title: "Error",
         description: "Failed to apply bulk updates. Please try again.",
         variant: "destructive",
       });
     } finally {
       setIsProcessing(false);
     }
   }, [
     bulkEditData,
     selectedCells,
     getSelectedTimeEntries,
     updateTimeEntryMutation,
     createTimeEntryMutation,
     toast,
     timeZone, // <-- include in deps
   ]);

  const bulkApprove = useCallback(
    async (approve: boolean) => {
      if (selectedCells.size === 0) return;

      setIsProcessing(true);
      try {
        const selectedTimeEntries = getSelectedTimeEntries();
        const timeEntryIds = selectedTimeEntries
          .filter((entry) => entry.isApproved !== approve && entry.clockOut)
          .map((entry) => entry.id);

        if (timeEntryIds.length === 0) {
          toast({
            title: "No Changes Needed",
            description:
              "All selected entries are already in the requested state.",
          });
          return;
        }

        if (approve) {
          await bulkApproveMutation.mutateAsync(timeEntryIds);
          toast({
            title: "Bulk Approval Complete",
            description: `Approved ${timeEntryIds.length} time entries successfully.`,
          });
        } else {
          // For unapproval, we need individual API calls
          await Promise.all(
            timeEntryIds.map((id) =>
              apiRequest(`/api/time-entries/${id}/unapprove`, "POST", {})
            )
          );
          queryClient.invalidateQueries({ queryKey: ["/api/time-entries"] });
          setSelectedCells(new Set());
          toast({
            title: "Bulk Unapproval Complete",
            description: `Unapproved ${timeEntryIds.length} time entries successfully.`,
          });
        }
      } catch (error) {
        toast({
          title: "Error",
          description: `Failed to ${
            approve ? "approve" : "unapprove"
          } time entries.`,
          variant: "destructive",
        });
      } finally {
        setIsProcessing(false);
      }
    },
    [
      selectedCells,
      getSelectedTimeEntries,
      bulkApproveMutation,
      queryClient,
      toast,
    ]
  );

  // Individual time entry operations
  const updateTimeEntry = useCallback(
    async (timeEntry: TimeEntry, updates: any) => {
      try {
        if (timeEntry.id === 0) {
          // This is a new time entry, create it
          const createData = {
            employeeId: timeEntry.employeeId,
            clockIn: timeEntry.clockIn || timeEntry.clockIn,
            clockOut: timeEntry.clockOut || timeEntry.clockOut,
            breakMinutes: updates.breakMinutes ?? timeEntry.breakMinutes,
            notes:
              updates.notes !== undefined
                ? updates.notes
                : timeEntry.notes || "",
          };
          await createTimeEntryMutation.mutateAsync(createData);
        } else {
          // Update existing time entry
          const updateData = {
            clockIn: updates.startTime || timeEntry.clockIn,
            clockOut: updates.endTime || timeEntry.clockOut,
            breakMinutes: updates.breakMinutes ?? timeEntry.breakMinutes,
            notes:
              updates.notes !== undefined ? updates.notes : timeEntry.notes,
          };
          await updateTimeEntryMutation.mutateAsync({
            id: timeEntry.id,
            data: updateData,
          });
        }
      } catch (error) {
        throw error;
      }
    },
    [updateTimeEntryMutation, createTimeEntryMutation]
  );

  const createTimeEntry = useCallback(
    async (employeeId: number, day: Date, updates: Partial<TimeEntry>) => {
      try {
        await createTimeEntryMutation.mutateAsync({
          employeeId,
          ...updates,
        });
      } catch (error) {
        throw error;
      }
    },
    [createTimeEntryMutation]
  );

  const approveTimeEntry = useCallback(
    async (timeEntry: TimeEntry, approved: boolean) => {
      try {
        if (approved) {
          await approveTimeEntryMutation.mutateAsync({
            id: timeEntry.id,
            data: {
              approvedClockIn: timeEntry.clockIn,
              approvedClockOut: timeEntry.clockOut,
              approvedBreakMinutes: timeEntry.breakMinutes,
            },
          });
        } else {
          await apiRequest(
            `/api/time-entries/${timeEntry.id}/unapprove`,
            "POST",
            {}
          );
          queryClient.invalidateQueries({ queryKey: ["/api/time-entries"] });
        }
      } catch (error) {
        throw error;
      }
    },
    [approveTimeEntryMutation, queryClient]
  );

  const updateNotes = useCallback(
    async (timeEntry: TimeEntry, notes: string) => {
      try {
        await updateTimeEntryMutation.mutateAsync({
          id: timeEntry.id,
          data: { notes },
        });
      } catch (error) {
        throw error;
      }
    },
    [updateTimeEntryMutation]
  );

  const deleteTimeEntry = useCallback(
    async (id: number) => {
      try {
        await deleteTimeEntryMutation.mutateAsync(id);
      } catch (error) {
        throw error;
      }
    },
    [deleteTimeEntryMutation]
  );

  const contextValue: TimesheetContextType = {
    selectedCells,
    editingCells,
    bulkEditData,
    isProcessing,

    // Selection methods
    selectCell,
    deselectCell,
    selectMultipleCells,
    clearSelection,
    selectAll,

    // Editing methods
    startCellEdit,
    endCellEdit,

    // Bulk operations
    setBulkEditData,
    applyBulkEdit,
    bulkApprove,

    // Time entry operations
    updateTimeEntry,
    createTimeEntry,
    approveTimeEntry,
    updateNotes,
    deleteTimeEntry,
  };

  return (
    <TimesheetContext.Provider value={contextValue}>
      {children}
    </TimesheetContext.Provider>
  );
}
