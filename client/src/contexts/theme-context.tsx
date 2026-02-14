import React, { createContext, useContext, useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/hooks/use-auth';

interface AppearanceSettings {
  theme: 'light' | 'dark' | 'system';
  primaryColor?: string;
  secondaryColor?: string;
  compactView?: boolean;
  showEmployeePhotos?: boolean;
  showWeekendInSchedule?: boolean;
  dashboardWidgetStats?: boolean;
  dashboardWidgetSchedule?: boolean;
  dashboardWidgetNotifications?: boolean;
  dashboardWidgetQuickActions?: boolean;
  dashboardWidgetRecentActivity?: boolean;
  dashboardWidgetCompliance?: boolean;
}

interface ThemeContextType {
  settings: AppearanceSettings;
  isDarkMode: boolean;
  isLoading: boolean;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

interface ThemeProviderProps {
  children: React.ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const { user } = useAuth();
  const [isDarkMode, setIsDarkMode] = useState(false);

  // Fetch appearance settings for the current workplace
  const { data: settingsArray = [], isLoading } = useQuery<any[]>({
    queryKey: ['/api/settings'],
    enabled: !!user,
  });

  // Extract appearance settings from the settings array
  const appearanceSettings: AppearanceSettings = React.useMemo(() => {
    const appearanceData = settingsArray
      .filter(setting => setting.category === 'appearance')
      .reduce((acc, setting) => {
        let value = setting.settingValue;
        
        // Parse JSON strings and handle boolean conversion
        if (typeof value === 'string') {
          try {
            value = JSON.parse(value);
          } catch {
            // If JSON parsing fails, keep the original value
          }
        }
        
        // Convert string booleans to actual booleans
        if (value === 'true') value = true;
        if (value === 'false') value = false;
        
        acc[setting.settingKey as keyof AppearanceSettings] = value;
        return acc;
      }, {} as AppearanceSettings);

    return {
      theme: appearanceData.theme || 'system',
      primaryColor: appearanceData.primaryColor || '#2563eb',
      secondaryColor: appearanceData.secondaryColor || '#64748b',
      compactView: appearanceData.compactView || false,
      showEmployeePhotos: appearanceData.show_employee_photos ?? true,
      showWeekendInSchedule: appearanceData.showWeekendInSchedule ?? true,
      dashboardWidgetStats: appearanceData.dashboard_widget_stats ?? true,
      dashboardWidgetSchedule: appearanceData.dashboard_widget_schedule ?? true,
      dashboardWidgetNotifications: appearanceData.dashboard_widget_notifications ?? true,
      dashboardWidgetQuickActions: appearanceData.dashboard_widget_quick_actions ?? true,
      dashboardWidgetRecentActivity: appearanceData.dashboard_widget_recent_activity ?? true,
      dashboardWidgetCompliance: appearanceData.dashboard_widget_compliance ?? true,
      dashboardEmployeeStatus:appearanceData.dashboard_widget_employeStatus ?? true,
      dashboardLocationStatus:appearanceData.dashboard_widget_locationstatus ?? true
    };
  }, [settingsArray]);

  // Apply theme to document
  useEffect(() => {
    if (!appearanceSettings) return;
    
    const applyTheme = () => {
      const root = document.documentElement;
      
      // Determine if we should use dark mode
      let shouldUseDark = false;
      
      if (appearanceSettings.theme === 'dark') {
        shouldUseDark = true;
      } else if (appearanceSettings.theme === 'system') {
        shouldUseDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      }
      
      // Apply or remove dark class
      if (shouldUseDark) {
        root.classList.add('dark');
      } else {
        root.classList.remove('dark');
      }
      
      setIsDarkMode(shouldUseDark);
    };

    applyTheme();

    // Listen for system theme changes if using system theme
    if (appearanceSettings.theme === 'system') {
      const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
      const handleChange = () => applyTheme();
      
      mediaQuery.addEventListener('change', handleChange);
      return () => mediaQuery.removeEventListener('change', handleChange);
    }
  }, [appearanceSettings]);

  // Apply custom colors
  useEffect(() => {
    if (!appearanceSettings) return;
    
    const root = document.documentElement;
    
    if (appearanceSettings.primaryColor && appearanceSettings.primaryColor !== '#2563eb') {
      // Convert hex to HSL for CSS custom properties
      const primaryHsl = hexToHsl(appearanceSettings.primaryColor);
      if (primaryHsl) {
        root.style.setProperty('--primary', primaryHsl);
        root.style.setProperty('--ring', primaryHsl);
      }
    } else {
      // Reset to default
      root.style.removeProperty('--primary');
      root.style.removeProperty('--ring');
    }
    
    if (appearanceSettings.secondaryColor && appearanceSettings.secondaryColor !== '#64748b') {
      const secondaryHsl = hexToHsl(appearanceSettings.secondaryColor);
      if (secondaryHsl) {
        root.style.setProperty('--secondary', secondaryHsl);
      }
    } else {
      // Reset to default
      root.style.removeProperty('--secondary');
    }
  }, [appearanceSettings]);

  const contextValue: ThemeContextType = {
    settings: appearanceSettings,
    isDarkMode,
    isLoading,
  };

  return <ThemeContext.Provider value={contextValue}>{children}</ThemeContext.Provider>;
}

// Helper function to convert hex to HSL
function hexToHsl(hex: string): string | null {
  // Remove # if present
  hex = hex.replace('#', '');
  
  // Parse RGB values
  const r = parseInt(hex.substr(0, 2), 16) / 255;
  const g = parseInt(hex.substr(2, 2), 16) / 255;
  const b = parseInt(hex.substr(4, 2), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h, s, l = (max + min) / 2;

  if (max === min) {
    h = s = 0; // achromatic
  } else {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = (g - b) / d + (g < b ? 6 : 0); break;
      case g: h = (b - r) / d + 2; break;
      case b: h = (r - g) / d + 4; break;
      default: h = 0;
    }
    h /= 6;
  }

  // Convert to CSS HSL format
  const hDeg = Math.round(h * 360);
  const sPercent = Math.round(s * 100);
  const lPercent = Math.round(l * 100);

  return `${hDeg} ${sPercent}% ${lPercent}%`;
}