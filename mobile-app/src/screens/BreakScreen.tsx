import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import * as Haptics from 'expo-haptics';

import ApiService, { Employee, TimeEntry } from '../services/ApiService';
import FaceRecognition from '../components/FaceRecognition';

const BreakScreen: React.FC = () => {
  const [currentEmployee, setCurrentEmployee] = useState<Employee | null>(null);
  const [activeTimeEntry, setActiveTimeEntry] = useState<TimeEntry | null>(null);
  const [loading, setLoading] = useState(false);
  const [showFaceRecognition, setShowFaceRecognition] = useState(false);
  const [breakAction, setBreakAction] = useState<'start' | 'end'>('start');
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    loadEmployeeData();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadEmployeeData();
    }, [])
  );

  const loadEmployeeData = async () => {
    try {
      // Ensure employee ID is loaded from storage
      await ApiService.ensureEmployeeIdLoaded();
      
      // Wait for authentication check to complete
      const isAuthenticated = await ApiService.isEmployeeAuthenticated();
      if (!isAuthenticated) {
        setCurrentEmployee(null);
        setActiveTimeEntry(null);
        return;
      }

      const employeeId = ApiService.getCurrentEmployeeId();
      if (employeeId) {
        const employee = await ApiService.getEmployeeProfile(employeeId);
        setCurrentEmployee(employee);
        await checkActiveTimeEntry();
      } else {
        setCurrentEmployee(null);
        setActiveTimeEntry(null);
      }
    } catch (error) {
      console.error('Error loading employee data:', error);
      setCurrentEmployee(null);
      setActiveTimeEntry(null);
    }
  };

  const checkActiveTimeEntry = async () => {
    try {
      const activeEntries = await ApiService.getActiveTimeEntries();
      const employeeId = ApiService.getCurrentEmployeeId();
      
      if (employeeId) {
        const myActiveEntry = activeEntries.find(entry => entry.employeeId === employeeId);
        setActiveTimeEntry(myActiveEntry || null);
      }
    } catch (error) {
      console.error('Error checking active time entry:', error);
    }
  };

  const handleBreakStart = async (authMethod: string = 'pin') => {
    if (!currentEmployee) {
      Alert.alert('Error', 'Please authenticate first');
      return;
    }

    if (!activeTimeEntry) {
      Alert.alert('Error', 'You must be clocked in to start a break');
      return;
    }

    if (activeTimeEntry.breakStart && !activeTimeEntry.breakEnd) {
      Alert.alert('Error', 'You are already on a break');
      return;
    }

    setLoading(true);
    try {
      const timeEntry = await ApiService.breakStart(currentEmployee.id, authMethod);
      setActiveTimeEntry(timeEntry);
      Alert.alert('Success', `Break started at ${new Date().toLocaleTimeString()}`);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Break start failed');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const handleBreakEnd = async (authMethod: string = 'pin') => {
    if (!currentEmployee) {
      Alert.alert('Error', 'Please authenticate first');
      return;
    }

    if (!activeTimeEntry || !activeTimeEntry.breakStart) {
      Alert.alert('Error', 'You are not currently on a break');
      return;
    }

    setLoading(true);
    try {
      const timeEntry = await ApiService.breakEnd(currentEmployee.id, authMethod);
      setActiveTimeEntry(timeEntry);
      Alert.alert('Success', `Break ended at ${new Date().toLocaleTimeString()}`);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Break end failed');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const handleFaceAuthentication = (action: 'start' | 'end') => {
    setBreakAction(action);
    setShowFaceRecognition(true);
  };

  const handleFaceRecognitionComplete = async (faceData: string) => {
    setShowFaceRecognition(false);
    
    try {
      // Verify face matches current employee
      const employee = await ApiService.lookupEmployeeByFace({
        faceData,
        confidence: 0.8
      });
      
      if (employee.id !== currentEmployee?.id) {
        Alert.alert('Error', 'Face does not match current employee');
        return;
      }

      if (breakAction === 'start') {
        await handleBreakStart('face');
      } else {
        await handleBreakEnd('face');
      }
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Face recognition failed');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  };

  const getBreakDuration = () => {
    if (!activeTimeEntry || !activeTimeEntry.breakStart) return null;
    
    const breakStartTime = new Date(activeTimeEntry.breakStart);
    const now = new Date();
    const diffMs = now.getTime() - breakStartTime.getTime();
    const minutes = Math.floor(diffMs / (1000 * 60));
    const seconds = Math.floor((diffMs % (1000 * 60)) / 1000);
    
    return `${minutes}m ${seconds}s`;
  };

  const getTotalWorkingTime = () => {
    if (!activeTimeEntry) return null;
    
    const clockInTime = new Date(activeTimeEntry.clockIn);
    const now = new Date();
    
    let totalMs = now.getTime() - clockInTime.getTime();
    
    // Subtract break time if currently on break
    if (activeTimeEntry.breakStart && !activeTimeEntry.breakEnd) {
      const breakStartTime = new Date(activeTimeEntry.breakStart);
      totalMs -= (now.getTime() - breakStartTime.getTime());
    }
    
    const hours = Math.floor(totalMs / (1000 * 60 * 60));
    const minutes = Math.floor((totalMs % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h ${minutes}m`;
  };

  const isOnBreak = activeTimeEntry?.breakStart && !activeTimeEntry?.breakEnd;

  if (!currentEmployee) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.notAuthenticatedContainer}>
          <Ionicons name="person-circle-outline" size={64} color="#9ca3af" />
          <Text style={styles.notAuthenticatedText}>Please authenticate on the Clock tab first</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (!activeTimeEntry) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.notClockedInContainer}>
          <Ionicons name="time-outline" size={64} color="#9ca3af" />
          <Text style={styles.notClockedInText}>You must be clocked in to manage breaks</Text>
          <Text style={styles.instructionText}>Go to the Clock tab to clock in first</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.timeContainer}>
          <Text style={styles.currentTime}>{formatTime(currentTime)}</Text>
          <Text style={styles.currentDate}>{formatDate(currentTime)}</Text>
        </View>

        <View style={styles.employeeContainer}>
          <View style={styles.employeeInfo}>
            <Ionicons name="person-circle" size={48} color="#2563eb" />
            <View style={styles.employeeDetails}>
              <Text style={styles.employeeName}>{currentEmployee.firstName} {currentEmployee.lastName}</Text>
              <Text style={styles.employeePosition}>{currentEmployee.position}</Text>
            </View>
          </View>
        </View>

        <View style={styles.statusContainer}>
          <View style={styles.workStatusContainer}>
            <View style={styles.statusIndicator}>
              <View style={[styles.statusDot, { backgroundColor: '#10b981' }]} />
              <Text style={styles.statusText}>Currently Working</Text>
            </View>
            <Text style={styles.workingTime}>Total Working Time: {getTotalWorkingTime()}</Text>
          </View>

          {isOnBreak && (
            <View style={styles.breakStatusContainer}>
              <View style={styles.statusIndicator}>
                <View style={[styles.statusDot, { backgroundColor: '#f59e0b' }]} />
                <Text style={[styles.statusText, { color: '#92400e' }]}>On Break</Text>
              </View>
              <Text style={styles.breakTime}>Break Duration: {getBreakDuration()}</Text>
            </View>
          )}
        </View>

        <View style={styles.actionContainer}>
          <Text style={styles.sectionTitle}>Break Management</Text>
          
          {!isOnBreak ? (
            <View style={styles.breakActions}>
              <TouchableOpacity
                style={[styles.actionButton, styles.breakStartButton]}
                onPress={() => handleBreakStart('pin')}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <>
                    <Ionicons name="cafe" size={24} color="#ffffff" />
                    <Text style={styles.actionButtonText}>Start Break</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, styles.faceActionButton]}
                onPress={() => handleFaceAuthentication('start')}
                disabled={loading}
              >
                <Ionicons name="scan" size={20} color="#2563eb" />
                <Text style={styles.faceActionButtonText}>Start with Face ID</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={styles.breakActions}>
              <TouchableOpacity
                style={[styles.actionButton, styles.breakEndButton]}
                onPress={() => handleBreakEnd('pin')}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#ffffff" />
                ) : (
                  <>
                    <Ionicons name="checkmark-circle" size={24} color="#ffffff" />
                    <Text style={styles.actionButtonText}>End Break</Text>
                  </>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.actionButton, styles.faceActionButton]}
                onPress={() => handleFaceAuthentication('end')}
                disabled={loading}
              >
                <Ionicons name="scan" size={20} color="#2563eb" />
                <Text style={styles.faceActionButtonText}>End with Face ID</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.tipsContainer}>
          <Text style={styles.tipsTitle}>Break Guidelines</Text>
          <Text style={styles.tip}>• 15-minute breaks for every 4 hours worked</Text>
          <Text style={styles.tip}>• 30-minute lunch break for shifts over 6 hours</Text>
          <Text style={styles.tip}>• Always clock out for breaks to ensure accurate tracking</Text>
          <Text style={styles.tip}>• Notify your supervisor for extended breaks</Text>
        </View>
      </ScrollView>

      <Modal visible={showFaceRecognition} animationType="slide">
        <FaceRecognition
          mode="recognition"
          title={`Face Authentication - ${breakAction === 'start' ? 'Start' : 'End'} Break`}
          onFaceDetected={handleFaceRecognitionComplete}
          onCancel={() => setShowFaceRecognition(false)}
        />
      </Modal>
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
    padding: 20,
  },
  timeContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  currentTime: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  currentDate: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 5,
  },
  employeeContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  employeeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  employeeDetails: {
    marginLeft: 16,
    flex: 1,
  },
  employeeName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  employeePosition: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 2,
  },
  statusContainer: {
    marginBottom: 24,
  },
  workStatusContainer: {
    backgroundColor: '#ecfdf5',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#10b981',
  },
  breakStatusContainer: {
    backgroundColor: '#fffbeb',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b',
  },
  statusIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#065f46',
  },
  workingTime: {
    fontSize: 14,
    color: '#047857',
    fontWeight: '500',
  },
  breakTime: {
    fontSize: 14,
    color: '#92400e',
    fontWeight: '500',
  },
  actionContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 16,
  },
  breakActions: {
    gap: 12,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 12,
    gap: 12,
  },
  breakStartButton: {
    backgroundColor: '#f59e0b',
  },
  breakEndButton: {
    backgroundColor: '#10b981',
  },
  faceActionButton: {
    backgroundColor: '#ffffff',
    borderWidth: 1,
    borderColor: '#2563eb',
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  faceActionButtonText: {
    color: '#2563eb',
    fontSize: 16,
    fontWeight: '600',
  },
  tipsContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  tipsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 12,
  },
  tip: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 6,
    lineHeight: 20,
  },
  notAuthenticatedContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  notAuthenticatedText: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 16,
  },
  notClockedInContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  notClockedInText: {
    fontSize: 18,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 16,
    fontWeight: '600',
  },
  instructionText: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    marginTop: 8,
  },
});

export default BreakScreen;