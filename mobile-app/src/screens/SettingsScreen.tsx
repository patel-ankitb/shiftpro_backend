import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Alert,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import ApiService from '../services/ApiService';

interface AppSettings {
  notifications: boolean;
  faceRecognition: boolean;
  autoClockOut: boolean;
  soundEffects: boolean;
  hapticFeedback: boolean;
  serverUrl: string;
}

const SettingsScreen: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>({
    notifications: true,
    faceRecognition: true,
    autoClockOut: false,
    soundEffects: true,
    hapticFeedback: true,
    serverUrl: 'http://localhost:5000',
  });

  const [currentEmployee, setCurrentEmployee] = useState<any>(null);

  useEffect(() => {
    loadSettings();
    loadEmployeeData();
  }, []);

  const loadSettings = async () => {
    try {
      const storedSettings = await AsyncStorage.getItem('appSettings');
      if (storedSettings) {
        setSettings(JSON.parse(storedSettings));
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const loadEmployeeData = async () => {
    const employeeId = ApiService.getCurrentEmployeeId();
    if (employeeId) {
      try {
        const employee = await ApiService.getEmployeeProfile(employeeId);
        setCurrentEmployee(employee);
      } catch (error) {
        console.error('Error loading employee data:', error);
      }
    }
  };

  const saveSettings = async (newSettings: AppSettings) => {
    try {
      await AsyncStorage.setItem('appSettings', JSON.stringify(newSettings));
      setSettings(newSettings);
    } catch (error) {
      console.error('Error saving settings:', error);
      Alert.alert('Error', 'Failed to save settings');
    }
  };

  const updateSetting = <K extends keyof AppSettings>(
    key: K,
    value: AppSettings[K]
  ) => {
    const newSettings = { ...settings, [key]: value };
    saveSettings(newSettings);
  };

  const handleLogout = () => {
    Alert.alert(
      'Confirm Logout',
      'Are you sure you want to logout? You will need to authenticate again.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: () => {
            ApiService.clearEmployeeId();
            setCurrentEmployee(null);
            Alert.alert('Success', 'Logged out successfully');
          }
        }
      ]
    );
  };

  const clearCache = () => {
    Alert.alert(
      'Clear Cache',
      'This will clear all local data including settings. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              await AsyncStorage.clear();
              setSettings({
                notifications: true,
                faceRecognition: true,
                autoClockOut: false,
                soundEffects: true,
                hapticFeedback: true,
                serverUrl: 'http://localhost:5000',
              });
              Alert.alert('Success', 'Cache cleared successfully');
            } catch (error) {
              Alert.alert('Error', 'Failed to clear cache');
            }
          }
        }
      ]
    );
  };

  const testConnection = async () => {
    try {
      await ApiService.getActiveTimeEntries();
      Alert.alert('Success', 'Connection to server is working properly');
    } catch (error) {
      Alert.alert('Connection Error', 'Failed to connect to server. Please check your network connection and server URL.');
    }
  };

  const SettingRow: React.FC<{
    title: string;
    subtitle?: string;
    icon: string;
    onPress?: () => void;
    rightElement?: React.ReactNode;
    isLast?: boolean;
  }> = ({ title, subtitle, icon, onPress, rightElement, isLast }) => (
    <TouchableOpacity
      style={[styles.settingRow, isLast && styles.settingRowLast]}
      onPress={onPress}
      disabled={!onPress}
    >
      <View style={styles.settingLeft}>
        <Ionicons name={icon as any} size={20} color="#6b7280" />
        <View style={styles.settingText}>
          <Text style={styles.settingTitle}>{title}</Text>
          {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      {rightElement || (onPress && <Ionicons name="chevron-forward" size={20} color="#9ca3af" />)}
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        {currentEmployee && (
          <View style={styles.profileSection}>
            <View style={styles.profileInfo}>
              <Ionicons name="person-circle" size={48} color="#2563eb" />
              <View style={styles.profileDetails}>
                <Text style={styles.profileName}>
                  {currentEmployee.firstName} {currentEmployee.lastName}
                </Text>
                <Text style={styles.profilePosition}>{currentEmployee.position}</Text>
              </View>
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          <View style={styles.sectionContent}>
            <SettingRow
              title="Push Notifications"
              subtitle="Receive alerts for schedule changes"
              icon="notifications"
              rightElement={
                <Switch
                  value={settings.notifications}
                  onValueChange={(value) => updateSetting('notifications', value)}
                  trackColor={{ false: '#d1d5db', true: '#93c5fd' }}
                  thumbColor={settings.notifications ? '#2563eb' : '#f4f3f4'}
                />
              }
            />
            <SettingRow
              title="Sound Effects"
              subtitle="Play sounds for actions"
              icon="volume-high"
              rightElement={
                <Switch
                  value={settings.soundEffects}
                  onValueChange={(value) => updateSetting('soundEffects', value)}
                  trackColor={{ false: '#d1d5db', true: '#93c5fd' }}
                  thumbColor={settings.soundEffects ? '#2563eb' : '#f4f3f4'}
                />
              }
            />
            <SettingRow
              title="Haptic Feedback"
              subtitle="Feel vibrations for interactions"
              icon="phone-portrait"
              rightElement={
                <Switch
                  value={settings.hapticFeedback}
                  onValueChange={(value) => updateSetting('hapticFeedback', value)}
                  trackColor={{ false: '#d1d5db', true: '#93c5fd' }}
                  thumbColor={settings.hapticFeedback ? '#2563eb' : '#f4f3f4'}
                />
              }
              isLast
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Authentication</Text>
          <View style={styles.sectionContent}>
            <SettingRow
              title="Face Recognition"
              subtitle="Use face ID for authentication"
              icon="scan"
              rightElement={
                <Switch
                  value={settings.faceRecognition}
                  onValueChange={(value) => updateSetting('faceRecognition', value)}
                  trackColor={{ false: '#d1d5db', true: '#93c5fd' }}
                  thumbColor={settings.faceRecognition ? '#2563eb' : '#f4f3f4'}
                />
              }
              isLast
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Time Tracking</Text>
          <View style={styles.sectionContent}>
            <SettingRow
              title="Auto Clock Out"
              subtitle="Automatically clock out after 12 hours"
              icon="time"
              rightElement={
                <Switch
                  value={settings.autoClockOut}
                  onValueChange={(value) => updateSetting('autoClockOut', value)}
                  trackColor={{ false: '#d1d5db', true: '#93c5fd' }}
                  thumbColor={settings.autoClockOut ? '#2563eb' : '#f4f3f4'}
                />
              }
              isLast
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Connection</Text>
          <View style={styles.sectionContent}>
            <SettingRow
              title="Test Connection"
              subtitle="Check server connectivity"
              icon="wifi"
              onPress={testConnection}
              isLast
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data & Privacy</Text>
          <View style={styles.sectionContent}>
            <SettingRow
              title="Clear Cache"
              subtitle="Remove all local data"
              icon="trash"
              onPress={clearCache}
              isLast
            />
          </View>
        </View>

        {currentEmployee && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Account</Text>
            <View style={styles.sectionContent}>
              <SettingRow
                title="Logout"
                subtitle="Sign out of your account"
                icon="log-out"
                onPress={handleLogout}
                isLast
              />
            </View>
          </View>
        )}

        <View style={styles.appInfo}>
          <Text style={styles.appVersion}>ShiftPro Mobile v1.0.0</Text>
          <Text style={styles.appBuild}>Build 2025.07.08</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  scrollContainer: {
    flexGrow: 1,
    paddingBottom: 40,
  },
  profileSection: {
    backgroundColor: '#ffffff',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  profileInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  profileDetails: {
    marginLeft: 16,
    flex: 1,
  },
  profileName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  profilePosition: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  section: {
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
    marginHorizontal: 20,
  },
  sectionContent: {
    backgroundColor: '#ffffff',
    marginHorizontal: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  settingRowLast: {
    borderBottomWidth: 0,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingText: {
    marginLeft: 12,
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#1f2937',
  },
  settingSubtitle: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  appInfo: {
    alignItems: 'center',
    marginTop: 40,
    paddingHorizontal: 20,
  },
  appVersion: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  appBuild: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 4,
  },
});

export default SettingsScreen;