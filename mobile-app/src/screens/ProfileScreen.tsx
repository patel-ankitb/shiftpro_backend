import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  SafeAreaView,
  Alert,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import ApiService, { Employee } from '../services/ApiService';
import FaceRecognition from '../components/FaceRecognition';

const ProfileScreen: React.FC = () => {
  const [currentEmployee, setCurrentEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [showFaceRegistration, setShowFaceRegistration] = useState(false);
  const [registering, setRegistering] = useState(false);

  useEffect(() => {
    loadEmployeeData();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      loadEmployeeData();
    }, [])
  );

  const loadEmployeeData = async () => {
    setLoading(true);
    try {
      // Ensure employee ID is loaded from storage
      await ApiService.ensureEmployeeIdLoaded();
      
      // Wait for authentication check to complete
      const isAuthenticated = await ApiService.isEmployeeAuthenticated();
      if (!isAuthenticated) {
        setCurrentEmployee(null);
        setLoading(false);
        return;
      }

      const employeeId = ApiService.getCurrentEmployeeId();
      if (employeeId) {
        const employee = await ApiService.getEmployeeProfile(employeeId);
        setCurrentEmployee(employee);
      } else {
        setCurrentEmployee(null);
      }
    } catch (error) {
      console.error('Error loading employee data:', error);
      setCurrentEmployee(null);
      Alert.alert('Error', 'Failed to load profile data');
    } finally {
      setLoading(false);
    }
  };

  const handleFaceRegistration = () => {
    setShowFaceRegistration(true);
  };

  const handleFaceRegistrationComplete = async (faceData: string) => {
    setShowFaceRegistration(false);
    setRegistering(true);

    try {
      if (currentEmployee) {
        const success = await ApiService.registerFaceData(currentEmployee.id, {
          faceData,
          confidence: 0.8
        });

        if (success) {
          Alert.alert('Success', 'Face data registered successfully! You can now use Face ID for authentication.');
          // Reload employee data to get updated auth methods
          await loadEmployeeData();
        } else {
          Alert.alert('Error', 'Failed to register face data');
        }
      }
    } catch (error) {
      Alert.alert('Error', error instanceof Error ? error.message : 'Face registration failed');
    } finally {
      setRegistering(false);
    }
  };

  const formatJoinDate = (dateString?: string) => {
    if (!dateString) return 'N/A';
    return new Date(dateString).toLocaleDateString([], { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const hasFaceAuth = currentEmployee?.authMethods?.includes('face') || false;

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </SafeAreaView>
    );
  }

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

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContainer}>
        <View style={styles.headerContainer}>
          <View style={styles.avatarContainer}>
            <Ionicons name="person-circle" size={80} color="#2563eb" />
          </View>
          <Text style={styles.employeeName}>
            {currentEmployee.firstName} {currentEmployee.lastName}
          </Text>
          <Text style={styles.employeePosition}>{currentEmployee.position}</Text>
        </View>

        <View style={styles.infoContainer}>
          <Text style={styles.sectionTitle}>Personal Information</Text>
          
          <View style={styles.infoRow}>
            <Ionicons name="mail" size={20} color="#6b7280" />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Email</Text>
              <Text style={styles.infoValue}>{currentEmployee.email || 'Not provided'}</Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="call" size={20} color="#6b7280" />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Phone</Text>
              <Text style={styles.infoValue}>{currentEmployee.phone || 'Not provided'}</Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="business" size={20} color="#6b7280" />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Department</Text>
              <Text style={styles.infoValue}>{currentEmployee.department || 'Not assigned'}</Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Ionicons name="calendar" size={20} color="#6b7280" />
            <View style={styles.infoContent}>
              <Text style={styles.infoLabel}>Employee ID</Text>
              <Text style={styles.infoValue}>#{currentEmployee.id}</Text>
            </View>
          </View>
        </View>

        <View style={styles.securityContainer}>
          <Text style={styles.sectionTitle}>Security & Authentication</Text>
          
          <View style={styles.authMethodsContainer}>
            <View style={styles.authMethod}>
              <View style={styles.authMethodInfo}>
                <Ionicons name="keypad" size={24} color="#10b981" />
                <View style={styles.authMethodDetails}>
                  <Text style={styles.authMethodTitle}>PIN Authentication</Text>
                  <Text style={styles.authMethodStatus}>Active</Text>
                </View>
              </View>
              <Ionicons name="checkmark-circle" size={20} color="#10b981" />
            </View>

            <View style={styles.authMethod}>
              <View style={styles.authMethodInfo}>
                <Ionicons name="scan" size={24} color={hasFaceAuth ? '#10b981' : '#6b7280'} />
                <View style={styles.authMethodDetails}>
                  <Text style={styles.authMethodTitle}>Face Recognition</Text>
                  <Text style={[styles.authMethodStatus, !hasFaceAuth && styles.authMethodInactive]}>
                    {hasFaceAuth ? 'Active' : 'Not Set Up'}
                  </Text>
                </View>
              </View>
              {hasFaceAuth ? (
                <Ionicons name="checkmark-circle" size={20} color="#10b981" />
              ) : (
                <TouchableOpacity
                  style={styles.setupButton}
                  onPress={handleFaceRegistration}
                  disabled={registering}
                >
                  {registering ? (
                    <ActivityIndicator size="small" color="#2563eb" />
                  ) : (
                    <Text style={styles.setupButtonText}>Set Up</Text>
                  )}
                </TouchableOpacity>
              )}
            </View>
          </View>
        </View>

        <View style={styles.quickStatsContainer}>
          <Text style={styles.sectionTitle}>Quick Stats</Text>
          
          <View style={styles.statsGrid}>
            <View style={styles.statCard}>
              <Ionicons name="time" size={24} color="#2563eb" />
              <Text style={styles.statValue}>8.5h</Text>
              <Text style={styles.statLabel}>Today's Hours</Text>
            </View>

            <View style={styles.statCard}>
              <Ionicons name="calendar" size={24} color="#10b981" />
              <Text style={styles.statValue}>40h</Text>
              <Text style={styles.statLabel}>This Week</Text>
            </View>

            <View style={styles.statCard}>
              <Ionicons name="cafe" size={24} color="#f59e0b" />
              <Text style={styles.statValue}>3</Text>
              <Text style={styles.statLabel}>Breaks Today</Text>
            </View>

            <View style={styles.statCard}>
              <Ionicons name="checkmark-circle" size={24} color="#8b5cf6" />
              <Text style={styles.statValue}>95%</Text>
              <Text style={styles.statLabel}>Attendance</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <Modal visible={showFaceRegistration} animationType="slide">
        <FaceRecognition
          mode="registration"
          title="Register Face ID"
          onFaceDetected={handleFaceRegistrationComplete}
          onCancel={() => setShowFaceRegistration(false)}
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6b7280',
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
  headerContainer: {
    alignItems: 'center',
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 24,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  avatarContainer: {
    marginBottom: 16,
  },
  employeeName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 4,
  },
  employeePosition: {
    fontSize: 16,
    color: '#6b7280',
  },
  infoContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 16,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f3f4f6',
  },
  infoContent: {
    marginLeft: 16,
    flex: 1,
  },
  infoLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 2,
  },
  infoValue: {
    fontSize: 16,
    color: '#1f2937',
    fontWeight: '500',
  },
  securityContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  authMethodsContainer: {
    gap: 16,
  },
  authMethod: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#f9fafb',
    borderRadius: 8,
  },
  authMethodInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  authMethodDetails: {
    marginLeft: 12,
  },
  authMethodTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  authMethodStatus: {
    fontSize: 14,
    color: '#10b981',
    marginTop: 2,
  },
  authMethodInactive: {
    color: '#6b7280',
  },
  setupButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 6,
  },
  setupButtonText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  quickStatsContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    backgroundColor: '#f9fafb',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1f2937',
    marginTop: 8,
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
  },
});

export default ProfileScreen;