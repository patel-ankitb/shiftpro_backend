import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import ScheduleScreen from '../screens/ScheduleScreen';
import TimeEntriesScreen from '../screens/TimeEntriesScreen';
import LeaveManagementScreen from '../screens/LeaveManagementScreen';
import ProfileScreen from '../screens/ProfileScreen';
import CalendarIcon from '../../assets/calendar.svg';
import TimeIcon from '../../assets/time.svg';
import LeaveIcon from '../../assets/leave.svg';
import UserIcon from '../../assets/profile.svg';

const Tab = createBottomTabNavigator();

export default function AppNavigator() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        tabBarIcon: ({ color, size }) => {
          switch (route.name) {
            case "Schedule":
              return <CalendarIcon width={size} height={size} stroke={color} />;
            case "TimeEntries":
              return <TimeIcon width={size} height={size} stroke={color} />;
            case "Leave":
              return <LeaveIcon width={size} height={size} stroke={color} />;
            case "Profile":
              return <UserIcon width={size} height={size} stroke={color} />;
          }
        },
        tabBarActiveTintColor: '#2563eb',
        tabBarInactiveTintColor: 'gray',
        headerShown: false,
      })}
    >
      <Tab.Screen 
        name="Schedule" 
        component={ScheduleScreen}
        options={{ title: 'Schedule' }}
      />
      <Tab.Screen 
        name="TimeEntries" 
        component={TimeEntriesScreen}
        options={{ title: 'Time Entries' }}
      />
      <Tab.Screen 
        name="Leave" 
        component={LeaveManagementScreen}
        options={{ title: 'Leave' }}
      />
      <Tab.Screen 
        name="Profile" 
        component={ProfileScreen}
        options={{ title: 'Profile' }}
      />
    </Tab.Navigator>
  );
}
