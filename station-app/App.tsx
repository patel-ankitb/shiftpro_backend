import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import StationActivationScreen from './src/screens/StationActivationScreen';
import EmployeeClockScreen from './src/screens/EmployeeClockScreen';
import AdminLoginScreen from './src/screens/AdminLoginScreen';
import EmployeeSetupScreen from './src/screens/EmployeeSetupScreen';
import { StationProvider } from './src/context/StationContext';

export type RootStackParamList = {
  StationActivation: undefined;
  AdminLogin: undefined;
  EmployeeClock: undefined;
  EmployeeSetup: { employeeId: number };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  return (
    <SafeAreaProvider>
      <StationProvider>
        <NavigationContainer>
          <StatusBar style="auto" />
          <Stack.Navigator
            initialRouteName="StationActivation"
            screenOptions={{
              headerStyle: {
                backgroundColor: '#2563eb',
              },
              headerTintColor: '#fff',
              headerTitleStyle: {
                fontWeight: 'bold',
              },
            }}
          >
            <Stack.Screen 
              name="StationActivation" 
              component={StationActivationScreen}
              options={{ 
                title: 'ShiftPro Station',
                headerLeft: () => null // Prevent going back
              }}
            />
            <Stack.Screen 
              name="AdminLogin" 
              component={AdminLoginScreen}
              options={{ title: 'Station Setup' }}
            />
            <Stack.Screen 
              name="EmployeeClock" 
              component={EmployeeClockScreen}
              options={{ 
                title: 'Employee Time Clock',
                headerLeft: () => null // Prevent going back
              }}
            />
            <Stack.Screen 
              name="EmployeeSetup" 
              component={EmployeeSetupScreen}
              options={{ title: 'Setup Authentication' }}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </StationProvider>
    </SafeAreaProvider>
  );
}
