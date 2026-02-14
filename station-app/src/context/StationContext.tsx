import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface StationContextType {
  workplaceId: number | null;
  isStationActivated: boolean;
  stationName: string;
  activateStation: (workplaceId: number, stationName: string) => Promise<void>;
  deactivateStation: () => Promise<void>;
}

const StationContext = createContext<StationContextType | undefined>(undefined);

export const useStation = () => {
  const context = useContext(StationContext);
  if (context === undefined) {
    throw new Error('useStation must be used within a StationProvider');
  }
  return context;
};

export const StationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [workplaceId, setWorkplaceId] = useState<number | null>(null);
  const [isStationActivated, setIsStationActivated] = useState(false);
  const [stationName, setStationName] = useState('');

  useEffect(() => {
    loadStationData();
  }, []);

  const loadStationData = async () => {
    try {
      const savedWorkplaceId = await AsyncStorage.getItem('station_workplace_id');
      const savedStationName = await AsyncStorage.getItem('station_name');
      
      if (savedWorkplaceId && savedStationName) {
        setWorkplaceId(parseInt(savedWorkplaceId));
        setStationName(savedStationName);
        setIsStationActivated(true);
      }
    } catch (error) {
      console.error('Error loading station data:', error);
    }
  };

  const activateStation = async (newWorkplaceId: number, newStationName: string) => {
    try {
      await AsyncStorage.setItem('station_workplace_id', newWorkplaceId.toString());
      await AsyncStorage.setItem('station_name', newStationName);
      
      setWorkplaceId(newWorkplaceId);
      setStationName(newStationName);
      setIsStationActivated(true);
    } catch (error) {
      console.error('Error activating station:', error);
      throw new Error('Failed to activate station');
    }
  };

  const deactivateStation = async () => {
    try {
      await AsyncStorage.removeItem('station_workplace_id');
      await AsyncStorage.removeItem('station_name');
      
      setWorkplaceId(null);
      setStationName('');
      setIsStationActivated(false);
    } catch (error) {
      console.error('Error deactivating station:', error);
      throw new Error('Failed to deactivate station');
    }
  };

  return (
    <StationContext.Provider
      value={{
        workplaceId,
        isStationActivated,
        stationName,
        activateStation,
        deactivateStation,
      }}
    >
      {children}
    </StationContext.Provider>
  );
};