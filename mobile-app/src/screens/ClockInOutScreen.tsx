import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  TextInput,
  ScrollView,
  SafeAreaView,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import ApiService, { Employee, TimeEntry } from '../services/ApiService';
import FaceRecognition from '../components/FaceRecognition';

type AuthMethod = 'pin' | 'face';

const ClockInOutScreen: React.FC = () => {
  const [currentEmployee, setCurrentEmployee] = useState<Employee | null>(null);
  const [activeTimeEntry, setActiveTimeEntry] = useState<TimeEntry | null>(null);
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);
  const [authMethod, setAuthMethod] = useState<AuthMethod>('pin');
  const [showFaceRecognition, setShowFaceRecognition] = useState(false);
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    checkActiveTimeEntry();
  }, []);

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

  const handlePinAuthentication = async () => {
    if (pin.length < 4) {
      Alert.alert('Error', 'Please enter a valid PIN');
      return;
    }

    setLoading(true);
    try {
      const employee = await ApiService.lookupEmployeeByPin(pin);
      setCurrentEmployee(employee);
      await ApiService.setEmployeeId(employee.id);
      await checkActiveTimeEntry();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Authentication failed');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const handleFaceAuthentication = () => {
    setShowFaceRecognition(true);
  };

  const handleFaceRecognitionComplete = async (faceData: string) => {
    setShowFaceRecognition(false);
    setLoading(true);
    
    try {
      const employee = await ApiService.lookupEmployeeByFace({
        faceData,
        confidence: 0.8
      });
      setCurrentEmployee(employee);
      await ApiService.setEmployeeId(employee.id);
      await checkActiveTimeEntry();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Face recognition failed');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const handleClockIn = async () => {
    if (!currentEmployee) return;

    setLoading(true);
    try {
      const timeEntry = await ApiService.clockIn(currentEmployee.id, authMethod);
      setActiveTimeEntry(timeEntry);
      Alert.alert('Success', `Clocked in at ${new Date(timeEntry.clockIn).toLocaleTimeString()}`);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Clock in failed');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    } finally {
      setLoading(false);
    }
  };

  const handleClockOut = async () => {
    if (!currentEmployee) return;

    Alert.alert(
      'Confirm Clock Out',
      'Are you sure you want to clock out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clock Out',
          onPress: async () => {
            setLoading(true);
            try {
              const timeEntry = await ApiService.clockOut(currentEmployee.id, authMethod);
              setActiveTimeEntry(null);
              Alert.alert('Success', `Clocked out at ${new Date().toLocaleTimeString()}`);
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
            } catch (error) {
              Alert.alert('Error', error instanceof Error ? error.message : 'Clock out failed');
              Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const handleLogout = () => {
    Alert.alert(
      'Confirm Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          onPress: () => {
            setCurrentEmployee(null);
            setActiveTimeEntry(null);
            setPin('');
            ApiService.clearEmployeeId();
          }
        }
      ]
    );
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString([], { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  };

  const getWorkingHours = () => {
    if (!activeTimeEntry) return null;
    
    const clockInTime = new Date(activeTimeEntry.clockIn);
    const now = new Date();
    const diffMs = now.getTime() - clockInTime.getTime();
    const hours = Math.floor(diffMs / (1000 * 60 * 60));
    const minutes = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h ${minutes}m`;
  };

  if (!currentEmployee) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView contentContainerStyle={styles.scrollContainer}>
          <View style={styles.timeContainer}>
            <Text style={styles.currentTime}>{formatTime(currentTime)}</Text>
            <Text style={styles.currentDate}>{formatDate(currentTime)}</Text>
          </View>

          <View style={styles.loginContainer}>
            <Text style={styles.title}>Employee Authentication</Text>
            
            <View style={styles.authMethodContainer}>
              <TouchableOpacity
                style={[styles.authMethodButton, authMethod === 'pin' && styles.authMethodActive]}
                onPress={() => setAuthMethod('pin')}
              >
                <Ionicons name="keypad" size={24} color={authMethod === 'pin' ? '#ffffff' : '#2563eb'} />
                <Text style={[styles.authMethodText, authMethod === 'pin' && styles.authMethodTextActive]}>
                  PIN
                </Text>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.authMethodButton, authMethod === 'face' && styles.authMethodActive]}
                onPress={() => setAuthMethod('face')}
              >
                <Ionicons name="person" size={24} color={authMethod === 'face' ? '#ffffff' : '#2563eb'} />
                <Text style={[styles.authMethodText, authMethod === 'face' && styles.authMethodTextActive]}>
                  Face ID
                </Text>
              </TouchableOpacity>
            </View>

            {authMethod === 'pin' ? (
              <View style={styles.pinContainer}>
                <TextInput
                  style={styles.pinInput}
                  value={pin}
                  onChangeText={setPin}
                  placeholder="Enter your PIN"
                  keyboardType="numeric"
                  maxLength={6}
                  secureTextEntry
                  autoFocus
                />
                <TouchableOpacity
                  style={[styles.authButton, pin.length < 4 && styles.authButtonDisabled]}
                  onPress={handlePinAuthentication}
                  disabled={loading || pin.length < 4}
                >
                  {loading ? (
                    <ActivityIndicator color="#ffffff" />
                  ) : (
                    <>
                      <Ionicons name="log-in" size={20} color="#ffffff" />
                      <Text style={styles.authButtonText}>Authenticate</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.faceContainer}>
                <TouchableOpacity
                  style={styles.faceButton}
                  onPress={handleFaceAuthentication}
                  disabled={loading}
                >
                  {loading ? (
                    <ActivityIndicator color="#2563eb" size="large" />
                  ) : (
                    <>
                      <Ionicons name="scan" size={48} color="#2563eb" />
                      <Text style={styles.faceButtonText}>Tap to scan your face</Text>
                    </>
                  )}
                </TouchableOpacity>
              </View>
            )}
          </View>
        </ScrollView>

        <Modal visible={showFaceRecognition} animationType="slide">
          <FaceRecognition
            mode="recognition"
            title="Face Authentication"
            onFaceDetected={handleFaceRecognitionComplete}
            onCancel={() => setShowFaceRecognition(false)}
          />
        </Modal>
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
              <Text style={styles.employeeDepartment}>{currentEmployee.department}</Text>
            </View>
          </View>
          
          <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
            <Ionicons name="log-out" size={20} color="#ef4444" />
          </TouchableOpacity>
        </View>

        {activeTimeEntry && (
          <View style={styles.statusContainer}>
            <View style={styles.statusIndicator}>
              <View style={styles.statusDot} />
              <Text style={styles.statusText}>Currently Working</Text>
            </View>
            <Text style={styles.clockInTime}>
              Started: {new Date(activeTimeEntry.clockIn).toLocaleTimeString()}
            </Text>
            <Text style={styles.workingHours}>Working Time: {getWorkingHours()}</Text>
          </View>
        )}

        <View style={styles.actionContainer}>
          {!activeTimeEntry ? (
            <TouchableOpacity
              style={[styles.actionButton, styles.clockInButton]}
              onPress={handleClockIn}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <>
                  <Ionicons name="play" size={24} color="#ffffff" />
                  <Text style={styles.actionButtonText}>Clock In</Text>
                </>
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.actionButton, styles.clockOutButton]}
              onPress={handleClockOut}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <>
                  <Ionicons name="stop" size={24} color="#ffffff" />
                  <Text style={styles.actionButtonText}>Clock Out</Text>
                </>
              )}
            </TouchableOpacity>
          )}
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
    padding: 20,
  },
  timeContainer: {
    alignItems: 'center',
    marginBottom: 30,
  },
  currentTime: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  currentDate: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 5,
  },
  loginContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    textAlign: 'center',
    marginBottom: 24,
  },
  authMethodContainer: {
    flexDirection: 'row',
    marginBottom: 24,
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    padding: 4,
  },
  authMethodButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 6,
  },
  authMethodActive: {
    backgroundColor: '#2563eb',
  },
  authMethodText: {
    marginLeft: 8,
    fontSize: 16,
    fontWeight: '600',
    color: '#2563eb',
  },
  authMethodTextActive: {
    color: '#ffffff',
  },
  pinContainer: {
    gap: 16,
  },
  pinInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    textAlign: 'center',
    letterSpacing: 2,
  },
  authButton: {
    backgroundColor: '#2563eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    borderRadius: 8,
    gap: 8,
  },
  authButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  authButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
  },
  faceContainer: {
    alignItems: 'center',
  },
  faceButton: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 32,
    paddingHorizontal: 24,
    borderWidth: 2,
    borderColor: '#2563eb',
    borderStyle: 'dashed',
    borderRadius: 12,
    width: '100%',
  },
  faceButtonText: {
    marginTop: 12,
    fontSize: 16,
    color: '#2563eb',
    fontWeight: '500',
  },
  employeeContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  employeeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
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
  employeeDepartment: {
    fontSize: 14,
    color: '#6b7280',
  },
  logoutButton: {
    padding: 8,
  },
  statusContainer: {
    backgroundColor: '#ecfdf5',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#10b981',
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
    backgroundColor: '#10b981',
    marginRight: 8,
  },
  statusText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#065f46',
  },
  clockInTime: {
    fontSize: 14,
    color: '#047857',
    marginBottom: 4,
  },
  workingHours: {
    fontSize: 14,
    color: '#047857',
    fontWeight: '500',
  },
  actionContainer: {
    marginTop: 'auto',
    paddingTop: 20,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    gap: 12,
  },
  clockInButton: {
    backgroundColor: '#10b981',
  },
  clockOutButton: {
    backgroundColor: '#ef4444',
  },
  actionButtonText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default ClockInOutScreen;