import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { useTimesheetContext } from './timesheet-context';
import { useState, useEffect } from 'react';
import { CheckCircle, Clock, Edit3, Loader2, UserCheck, X, Check } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Textarea } from '../ui/textarea';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

export function BulkEditToolbar({ className, isSticky = true, onClose = () => {} }: any) {
  const { selectedCells, bulkEditData, isProcessing, setBulkEditData, applyBulkEdit, bulkApprove, clearSelection } = useTimesheetContext();
  const [bulkEditOpen, setBulkEditOpen] = useState(false);
  const [editData, setEditData] = useState({
    startTime: '',
    endTime: '',
    breakMinutes: '',
    notes: ''
  });

  const selectedCount = selectedCells.size;

  // Keyboard shortcuts for bulk operations
  useEffect(() => {
    if (!bulkEditOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Close dialog with Escape
      if (e.key === 'Escape') {
        e.preventDefault();
        setBulkEditOpen(false);
        setEditData({ startTime: '', endTime: '', breakMinutes: '', notes: '' });
      }
      // Save with Ctrl/Cmd + Enter
      else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        handleBulkEditSave();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [bulkEditOpen, editData]);

  const handleBulkEditSave = async () => {
    const bulkData: any = {};
    if (editData.startTime) bulkData.startTime = editData.startTime;
    if (editData.endTime) bulkData.endTime = editData.endTime;
    if (editData.breakMinutes) bulkData.breakMinutes = parseInt(editData.breakMinutes);
    if (editData.notes) bulkData.notes = editData.notes;
    
    if (Object.keys(bulkData).length === 0) {
      setBulkEditOpen(false);
      return;
    }

    setBulkEditData(bulkData);
    await applyBulkEdit();
    setBulkEditOpen(false);
    setEditData({ startTime: '', endTime: '', breakMinutes: '', notes: '' });
  };

  const handleBulkApprove = async () => {
    if (selectedCount === 0) return;
    await bulkApprove(true);
  };

  return (
    <div className={cn("bg-gradient-to-r from-blue-50 to-purple-50 dark:from-blue-900/20 dark:to-purple-900/20 rounded-lg mt-3 p-4 border-2 border-blue-200 dark:border-blue-700 shadow-md", className)}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Badge variant="secondary" className="bg-blue-600 dark:bg-blue-700 text-white text-sm px-3 py-1">
              {selectedCount} {selectedCount === 1 ? 'entry' : 'entries'} selected
            </Badge>
            {selectedCount > 0 && (
              <span className="text-xs text-gray-600 dark:text-gray-300">
                Press <kbd className="px-1.5 py-0.5 bg-white dark:bg-gray-700 border dark:border-gray-600 rounded text-[10px]">Enter</kbd> to toggle selection
              </span>
            )}
          </div>
          
          <Separator orientation="vertical" className="h-8 dark:bg-gray-600" />

          <div className="flex items-center gap-2">
            <Button 
              size="sm" 
              variant="outline" 
              onClick={handleBulkApprove}
              disabled={isProcessing || selectedCount === 0} 
              className="text-green-600 dark:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30 border-green-300 dark:border-green-700 hover:border-green-400 dark:hover:border-green-600 font-medium dark:bg-transparent"
            >
              {isProcessing ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <UserCheck className="h-4 w-4 mr-2" />
              )}
              Approve {selectedCount > 0 && `(${selectedCount})`}
            </Button>

            <Dialog open={bulkEditOpen} onOpenChange={setBulkEditOpen}>
              <DialogTrigger asChild>
                <Button 
                  size="sm" 
                  variant="outline" 
                  disabled={isProcessing || selectedCount === 0} 
                  className="text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 border-blue-300 dark:border-blue-700 hover:border-blue-400 dark:hover:border-blue-600 font-medium dark:bg-transparent"
                >
                  <Edit3 className="h-4 w-4 mr-2" />
                  Edit Times {selectedCount > 0 && `(${selectedCount})`}
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-md dark:bg-gray-800 dark:border-gray-700">
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 text-lg dark:text-white">
                    <Edit3 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                    Bulk Edit Time Entries
                  </DialogTitle>
                  <DialogDescription className="text-sm dark:text-gray-300">
                    Apply changes to <strong>{selectedCount}</strong> selected {selectedCount === 1 ? 'entry' : 'entries'}. 
                    Leave fields empty to keep current values.
                  </DialogDescription>
                </DialogHeader>
                
                <div className="space-y-4 py-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="bulk-start-time" className="flex items-center gap-2 text-sm font-medium dark:text-gray-200">
                        <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        Start Time
                      </Label>
                      <Input 
                        id="bulk-start-time" 
                        type="time" 
                        value={editData.startTime} 
                        onChange={(e) => setEditData({ ...editData, startTime: e.target.value })} 
                        className="h-9 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="bulk-end-time" className="flex items-center gap-2 text-sm font-medium dark:text-gray-200">
                        <Clock className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                        End Time
                      </Label>
                      <Input 
                        id="bulk-end-time" 
                        type="time" 
                        value={editData.endTime} 
                        onChange={(e) => setEditData({ ...editData, endTime: e.target.value })} 
                        className="h-9 dark:bg-gray-700 dark:border-gray-600 dark:text-white"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="bulk-break-minutes" className="text-sm font-medium dark:text-gray-200">
                      Break Duration (minutes)
                    </Label>
                    <Input 
                      id="bulk-break-minutes" 
                      type="number" 
                      min="0" 
                      placeholder="e.g., 30"
                      value={editData.breakMinutes} 
                      onChange={(e) => setEditData({ ...editData, breakMinutes: e.target.value })} 
                      className="h-9 dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="bulk-notes" className="text-sm font-medium dark:text-gray-200">
                      Notes (Optional)
                    </Label>
                    <Textarea 
                      id="bulk-notes" 
                      placeholder="Add notes for all selected entries..."
                      value={editData.notes} 
                      onChange={(e) => setEditData({ ...editData, notes: e.target.value })} 
                      rows={3}
                      className="resize-none dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:placeholder-gray-400"
                    />
                  </div>

                  <div className="bg-blue-50 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-700 rounded-lg p-3">
                    <p className="text-xs text-blue-800 dark:text-blue-300">
                      <strong>💡 Tip:</strong> Press <kbd className="px-1.5 py-0.5 bg-white dark:bg-gray-700 border dark:border-gray-600 rounded text-[10px]">Ctrl/⌘ + Enter</kbd> to save quickly
                    </p>
                  </div>
                </div>
                
                <DialogFooter className="gap-2">
                  <Button 
                    variant="outline" 
                    onClick={() => { 
                      setBulkEditOpen(false); 
                      setEditData({ startTime: '', endTime: '', breakMinutes: '', notes: '' }); 
                    }}
                    className="dark:bg-gray-700 dark:border-gray-600 dark:text-white dark:hover:bg-gray-600"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Cancel
                  </Button>
                  <Button 
                    onClick={handleBulkEditSave} 
                    disabled={isProcessing}
                    className="bg-blue-600 hover:bg-blue-700 dark:bg-blue-700 dark:hover:bg-blue-600"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Applying...
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-4 w-4 mr-2" />
                        Apply Changes
                      </>
                    )}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>

            <Separator orientation="vertical" className="h-8 dark:bg-gray-600" />

            <Button 
              size="sm" 
              variant="ghost" 
              onClick={() => { 
                clearSelection(); 
                onClose(); 
              }} 
              className="text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-gray-700"
            >
              <X className="h-4 w-4 mr-2" />
              Close & Clear
            </Button>
          </div>
        </div>
      </div>
      
      {/* {selectedCount === 0 && (
        <div className="mt-3 pt-3 border-t border-blue-200 dark:border-blue-700">
          <p className="text-xs text-gray-600 dark:text-gray-300 flex items-center gap-2">
            <Check className="h-3.5 w-3.5" />
            Navigate with arrow keys and press <kbd className="px-1.5 py-0.5 bg-white dark:bg-gray-700 border dark:border-gray-600 rounded text-[10px]">Space</kbd> or 
            <kbd className="px-1.5 py-0.5 bg-white dark:bg-gray-700 border dark:border-gray-600 rounded text-[10px] ml-1">Enter</kbd> to select entries
          </p>
        </div>
      )} */}
    </div>
  );
}
