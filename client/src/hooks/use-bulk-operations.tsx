import { useState, useCallback } from "react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export interface BulkOperationHook {
  selectedShifts: number[];
  isSelectionMode: boolean;
  toggleSelectionMode: () => void;
  selectShift: (shiftId: number) => void;
  unselectShift: (shiftId: number) => void;
  selectAllShifts: (shiftIds: number[]) => void;
  clearSelection: () => void;
  isShiftSelected: (shiftId: number) => boolean;
  bulkUpdateShifts: (updates: Array<{ id: number; updateData: any }>) => Promise<void>;
  bulkDeleteShifts: (shiftIds: number[]) => Promise<void>;
  bulkCreateShifts: (shifts: any[]) => Promise<void>;
}

export function useBulkOperations(): BulkOperationHook {
  const [selectedShifts, setSelectedShifts] = useState<number[]>([]);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const toggleSelectionMode = useCallback(() => {
    setIsSelectionMode(prev => !prev);
    if (isSelectionMode) {
      setSelectedShifts([]);
    }
  }, [isSelectionMode]);

  const selectShift = useCallback((shiftId: number) => {
    setSelectedShifts(prev => {
      if (prev.includes(shiftId)) {
        return prev;
      }
      return [...prev, shiftId];
    });
  }, []);

  const unselectShift = useCallback((shiftId: number) => {
    setSelectedShifts(prev => prev.filter(id => id !== shiftId));
  }, []);

  const selectAllShifts = useCallback((shiftIds: number[]) => {
    setSelectedShifts(shiftIds);
  }, []);

  const clearSelection = useCallback(() => {
    setSelectedShifts([]);
  }, []);

  const isShiftSelected = useCallback((shiftId: number) => {
    return selectedShifts.includes(shiftId);
  }, [selectedShifts]);

  const bulkUpdateShifts = useCallback(async (updates: Array<{ id: number; updateData: any }>) => {
    try {
      const response = await apiRequest("/api/shifts/bulk-update", "PUT", { updates });
      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: `Updated ${data.updatedCount} shifts`,
        });
        
        // Invalidate shift queries to refresh data
        await queryClient.invalidateQueries({ queryKey: ["/api/shifts"] });
        
        clearSelection();
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to update shifts",
        variant: "destructive",
      });
    }
  }, [toast, queryClient, clearSelection]);

  const bulkDeleteShifts = useCallback(async (shiftIds: number[]) => {
    try {
      const response = await apiRequest("/api/shifts/bulk-delete", "DELETE", { shiftIds });
      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: data.message,
        });
        
        // Invalidate shift queries to refresh data
        await queryClient.invalidateQueries({ queryKey: ["/api/shifts"] });
        
        clearSelection();
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to delete shifts",
        variant: "destructive",
      });
    }
  }, [toast, queryClient, clearSelection]);

  const bulkCreateShifts = useCallback(async (shifts: any[]) => {
    try {
      const response = await apiRequest("/api/shifts/bulk-create", {
        method: "POST",
        body: { shifts },
      });

      if (response.success) {
        toast({
          title: "Success",
          description: `Created ${response.createdCount} shifts`,
        });
        
        // Invalidate shift queries to refresh data
        await queryClient.invalidateQueries({ queryKey: ["/api/shifts"] });
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message || "Failed to create shifts",
        variant: "destructive",
      });
    }
  }, [toast, queryClient]);

  return {
    selectedShifts,
    isSelectionMode,
    toggleSelectionMode,
    selectShift,
    unselectShift,
    selectAllShifts,
    clearSelection,
    isShiftSelected,
    bulkUpdateShifts,
    bulkDeleteShifts,
    bulkCreateShifts,
  };
}