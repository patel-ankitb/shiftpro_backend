import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../../App';
import ApiService, { Employee } from '../services/ApiService';
import BiometricSetupComponent from '../components/BiometricSetupComponent';


type EmployeeSetupScreenRouteProp = RouteProp<RootStackParamList, 'EmployeeSetup'>;

type SetupStep = 'pin' | 'fingerprint' | 'face_id' | 'complete';

const EmployeeSetupScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<EmployeeSetupScreenRouteProp>();
  const { employeeId } = route.params;

  const [employee, setEmployee] = useState<Employee | null>(null);
  const [currentStep, setCurrentStep] = useState<SetupStep>('pin');
  const [loading, setLoading] = useState(false);
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  useEffect(() => {
    loadEmployee();
  }, [employeeId]);

  const loadEmployee = async () => {
    if (!employeeId) {
      Alert.alert('Error', 'No employee ID provided');
      navigation.goBack();
      return;
    }

    try {
      setLoading(true);
      const employeeData = await ApiService.getEmployee(employeeId);
      console.log('Loaded employee data:', employeeData);
      setEmployee(employeeData);
      setCurrentStep('pin');
      // Determine which step to start with based on what's already set up
      // if (!employeeData.clockInPin) {
      //   setCurrentStep('pin');
      // } else if (!employeeData.fingerprintData) {
      //   setCurrentStep('fingerprint');
      // } else if (!employeeData.faceIdData) {
      //   setCurrentStep('face_id');
      // } else {
      //   setCurrentStep('complete');
      // }

    } catch (error) {
      console.error('Error loading employee:', error);
      Alert.alert('Error', 'Failed to load employee data');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const handlePinSetup = async () => {
    if (pin.length !== 4) {
      Alert.alert('Invalid PIN', 'PIN must be exactly 4 digits');
      return;
    }

    if (pin !== confirmPin) {
      Alert.alert('PIN Mismatch', 'PIN and confirmation do not match');
      return;
    }

    if (!employeeId || !employee) {
      Alert.alert('Error', 'Employee information not loaded. Please restart the setup process.');
      return;
    }

    try {
      setLoading(true);
      console.log(`Setting PIN for employee ${employeeId}`);
      await ApiService.updateEmployeePin(employeeId, pin);
      
      setEmployee({ ...employee, clockInPin: pin });
      
      Alert.alert('Success', 'PIN has been set successfully');
      //setCurrentStep('fingerprint');
      setCurrentStep('complete');
    } catch (error: any) {
      console.error('Error setting PIN:', error);
      const errorMessage = error?.response?.data?.error || error?.message || 'Failed to set PIN';
      Alert.alert('Error', `${errorMessage}. Please try again.`);
    } finally {
      setLoading(false);
    }
  };

  const handleBiometricSetup = async (type: 'fingerprint' | 'face_id', data: string) => {
    if (!employeeId || !employee) {
      Alert.alert('Error', 'Employee information not loaded. Please restart the setup process.');
      return;
    }

    try {
      setLoading(true);
      console.log(`Setting up ${type} for employee ${employeeId} with data: ${data.substring(0, 20)}...`);
      
      if (type === 'fingerprint') {
        await ApiService.updateEmployeeFingerprint(employeeId, data);
        setEmployee({ ...employee, fingerprintData: data });
        Alert.alert('Success', 'Fingerprint has been set successfully');
        setCurrentStep('face_id');
      } else {
        await ApiService.updateEmployeeFaceId(employeeId, data);
        setEmployee({ ...employee, faceIdData: data });
        Alert.alert('Success', 'Face ID has been set successfully');
        setCurrentStep('complete');
      }
    } catch (error: any) {
      console.error(`Error setting ${type}:`, error);
      const errorMessage = error?.response?.data?.error || error?.message || `Failed to set ${type}`;
      Alert.alert('Error', `${errorMessage}. Please try again.`);
    } finally {
      setLoading(false);
    }
  };

  const handleSkipStep = () => {
    switch (currentStep) {
      case 'pin':
        setCurrentStep('fingerprint');
        break;
      case 'fingerprint':
        setCurrentStep('face_id');
        break;
      case 'face_id':
        setCurrentStep('complete');
        break;
    }
  };

  const handleComplete = () => {
    Alert.alert(
      'Setup Complete',
      'Authentication methods have been configured. You can now use this device for time tracking.',
      [
        {
          text: 'OK',
          onPress: () => navigation.goBack(),
        },
      ]
    );
  };

  const renderStepIndicator = () => {
    const steps = ['pin', 'fingerprint', 'face_id', 'complete'];
    const currentIndex = steps.indexOf(currentStep);

    return (
      <View style={styles.stepIndicator}>
        {steps.map((step, index) => (
          <View key={step} style={styles.stepContainer}>
            <View
              style={[
                styles.stepCircle,
                index <= currentIndex && styles.stepCircleActive,
              ]}
            >
              <Text
                style={[
                  styles.stepNumber,
                  index <= currentIndex && styles.stepNumberActive,
                ]}
              >
                {index + 1}
              </Text>
            </View>
            {index < steps.length - 1 && (
              <View
                style={[
                  styles.stepLine,
                  index < currentIndex && styles.stepLineActive,
                ]}
              />
            )}
          </View>
        ))}
      </View>
    );
  };

  const renderCurrentStep = () => {
    if (loading && !employee) {
      return (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Loading employee data...</Text>
        </View>
      );
    }

    switch (currentStep) {
      case 'pin':
        return (
          <View style={styles.stepContent}>
            <Ionicons name="keypad" size={64} color="#2563eb" />
            <Text style={styles.stepTitle}>Set Up PIN</Text>
            <Text style={styles.stepDescription}>
              Create a 4-digit PIN for quick clock in/out
            </Text>

            <View style={styles.pinContainer}>
              <TextInput
                style={styles.pinInput}
                placeholder="Enter 4-digit PIN"
                placeholderTextColor="#888"
                value={pin}
                onChangeText={setPin}
                keyboardType="numeric"
                maxLength={4}
                secureTextEntry
              />
              <TextInput
                style={styles.pinInput}
                placeholder="Confirm PIN"
                placeholderTextColor="#888"
                value={confirmPin}
                onChangeText={setConfirmPin}
                keyboardType="numeric"
                maxLength={4}
                secureTextEntry
              />
            </View>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={handlePinSetup}
              disabled={loading || pin.length !== 4 || pin !== confirmPin}
            >
              <Text style={styles.primaryButtonText}>Set PIN</Text>
            </TouchableOpacity>

            {/* <TouchableOpacity style={styles.skipButton} onPress={handleSkipStep}>
              <Text style={styles.skipButtonText}>Skip for now</Text>
            </TouchableOpacity> */}
          </View>
        );

      case 'fingerprint':
        return (
          <View style={styles.stepContent}>
            <Ionicons name="finger-print" size={64} color="#2563eb" />
            <Text style={styles.stepTitle}>Set Up Fingerprint</Text>
            <Text style={styles.stepDescription}>
              Register your fingerprint for secure authentication
            </Text>

            <BiometricSetupComponent
              type="fingerprint"
              onSetupComplete={(data) => {
                console.log('BiometricSetupComponent onSetupComplete called with data:', data?.substring(0, 20));
                handleBiometricSetup('fingerprint', data);
              }}
              onSkip={handleSkipStep}
            />
          </View>
        );

      case 'face_id':
        return (
          <View style={styles.stepContent}>
            <Ionicons name="scan" size={64} color="#2563eb" />
            <Text style={styles.stepTitle}>Set Up Face ID</Text>
            <Text style={styles.stepDescription}>
              Register your face for quick and secure authentication
            </Text>

            <BiometricSetupComponent
              type="face_id"
              onSetupComplete={(data) => {
                console.log('BiometricSetupComponent onSetupComplete called for face_id with data:', data?.substring(0, 20));
                handleBiometricSetup('face_id', data);
              }}
              onSkip={handleSkipStep}
            />
          </View>
        );

      case 'complete':
        return (
          <View style={styles.stepContent}>
            <Ionicons name="checkmark-circle" size={64} color="#10b981" />
            <Text style={styles.stepTitle}>Setup Complete!</Text>
            <Text style={styles.stepDescription}>
              Your authentication methods have been configured successfully.
            </Text>

            <View style={styles.summaryContainer}>
              <View style={styles.summaryItem}>
                <Ionicons
                  name="keypad"
                  size={20}
                  color={employee?.clockInPin ? '#10b981' : '#6b7280'}
                />
                <Text style={styles.summaryText}>
                  PIN: {employee?.clockInPin ? 'Configured' : 'Not set'}
                </Text>
              </View>
              {/* <View style={styles.summaryItem}>
                <Ionicons
                  name="finger-print"
                  size={20}
                  color={employee?.fingerprintData ? '#10b981' : '#6b7280'}
                />
                <Text style={styles.summaryText}>
                  Fingerprint: {employee?.fingerprintData ? 'Configured' : 'Not set'}
                </Text>
              </View>
              <View style={styles.summaryItem}>
                <Ionicons
                  name="scan"
                  size={20}
                  color={employee?.faceIdData ? '#10b981' : '#6b7280'}
                />
                <Text style={styles.summaryText}>
                  Face ID: {employee?.faceIdData ? 'Configured' : 'Not set'}
                </Text>
              </View> */}
            </View>

            <TouchableOpacity style={styles.primaryButton} onPress={handleComplete}>
              <Text style={styles.primaryButtonText}>Complete Setup</Text>
            </TouchableOpacity>
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.employeeName}>
          {employee ? `${employee.firstName} ${employee.lastName}` : 'Loading...'}
        </Text>
        <Text style={styles.headerSubtitle}>Authentication Setup</Text>
      </View>

      {/* {renderStepIndicator()} */}
      {renderCurrentStep()}

      {loading && currentStep !== 'pin' && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Setting up authentication...</Text>
        </View>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  header: {
    backgroundColor: '#fff',
    padding: 20,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  employeeName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 4,
  },
  stepIndicator: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
  },
  stepContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#e5e7eb',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepCircleActive: {
    backgroundColor: '#2563eb',
  },
  stepNumber: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  stepNumberActive: {
    color: '#fff',
  },
  stepLine: {
    width: 40,
    height: 2,
    backgroundColor: '#e5e7eb',
    marginHorizontal: 8,
  },
  stepLineActive: {
    backgroundColor: '#2563eb',
  },
  stepContent: {
    flex: 1,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1f2937',
    marginTop: 16,
    textAlign: 'center',
  },
  stepDescription: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 32,
    lineHeight: 22,
  },
  pinContainer: {
    width: '100%',
    maxWidth: 280,
    marginBottom: 32,
  },
  pinInput: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    fontSize: 18,
    textAlign: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    color:"#6b7280"
  },
  primaryButton: {
    backgroundColor: '#2563eb',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  primaryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  skipButton: {
    padding: 12,
  },
  skipButtonText: {
    color: '#6b7280',
    fontSize: 14,
  },
  summaryContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 32,
    width: '100%',
    maxWidth: 300,
  },
  summaryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  summaryText: {
    fontSize: 16,
    color: '#1f2937',
    marginLeft: 12,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 12,
  },
});

export default EmployeeSetupScreen;
