import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Eye, EyeOff, Save } from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

export default function EmployeeVisibilitySettings() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [hasChanges, setHasChanges] = useState(false);

  // Fetch current workplace settings
  const { data: settings, isLoading } = useQuery({
    queryKey: ['/api/workplace/settings'],
    queryFn: async () => {
      const response = await fetch('/api/workplace/settings');
      if (!response.ok) throw new Error('Failed to fetch settings');
      return response.json();
    },
  });

  const [localSettings, setLocalSettings] = useState<any>({});

  // Initialize local settings when data loads
  useState(() => {
    if (settings) {
      setLocalSettings(settings);
    }
  });

  // Update settings mutation
  const updateSettingsMutation = useMutation({
    mutationFn: async (newSettings: any) => {
      return apiRequest('/api/workplace/settings', 'PUT', newSettings);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/workplace/settings'] });
      toast({
        title: "Settings updated",
        description: "Employee visibility settings have been saved successfully.",
      });
      setHasChanges(false);
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to update settings",
        variant: "destructive",
      });
    },
  });

  const handleSettingChange = (key: string, value: any) => {
    const newSettings = { ...localSettings, [key]: value };
    setLocalSettings(newSettings);
    setHasChanges(true);
  };

  const handleSave = () => {
    updateSettingsMutation.mutate(localSettings);
  };

  const currentValue = localSettings?.allowEmployeeViewOtherShifts !== false;

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <div className="animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-3/4 mb-2"></div>
            <div className="h-4 bg-gray-200 rounded w-full"></div>
          </div>
        </CardHeader>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Eye className="h-5 w-5" />
          <span>Employee Schedule Visibility</span>
        </CardTitle>
        <CardDescription>
          Control what shift information employees can see in their schedule view
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="space-y-1">
              <Label className="text-base font-medium">
                Allow employees to view other employees' shifts
              </Label>
              <p className="text-sm text-muted-foreground">
                When enabled, employees can see all scheduled shifts in the calendar view. 
                When disabled, employees can only see their own assigned shifts.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="allowEmployeeViewOtherShifts"
                checked={currentValue}
                onCheckedChange={(checked) => 
                  handleSettingChange('allowEmployeeViewOtherShifts', checked)
                }
              />
              {currentValue ? (
                <Eye className="h-4 w-4 text-green-600" />
              ) : (
                <EyeOff className="h-4 w-4 text-gray-400" />
              )}
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <div className="flex-shrink-0">
                <div className="w-2 h-2 bg-blue-400 rounded-full mt-2"></div>
              </div>
              <div>
                <h4 className="text-sm font-medium text-blue-900">
                  Privacy & Visibility Impact
                </h4>
                <div className="mt-1 text-sm text-blue-800">
                  <p className="mb-2">
                    <strong>When enabled:</strong> Employees can see all shifts, including who is working when. 
                    This promotes transparency and helps with shift coordination.
                  </p>
                  <p>
                    <strong>When disabled:</strong> Employees only see their own shifts for privacy. 
                    They won't be able to see other employees' schedules or shift assignments.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {hasChanges && (
          <div className="flex items-center justify-between p-4 bg-orange-50 border border-orange-200 rounded-lg">
            <div>
              <p className="text-sm font-medium text-orange-900">
                You have unsaved changes
              </p>
              <p className="text-xs text-orange-700">
                Click save to apply your changes to all employee users.
              </p>
            </div>
            <Button
              onClick={handleSave}
              disabled={updateSettingsMutation.isPending}
              className="bg-orange-600 hover:bg-orange-700"
            >
              <Save className="h-4 w-4 mr-2" />
              {updateSettingsMutation.isPending ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}