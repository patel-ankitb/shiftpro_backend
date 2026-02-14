import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import ApiService from '../services/ApiService';
import type { Employee } from '../services/ApiService';

interface BiometricAuthComponentProps {
  workplaceId: number;
  authMethod: 'fingerprint' | 'face_id';
  onSuccess: (employee: Employee) => void;
  onFailed: () => void;
  onSetupRequired: (employee: Employee) => void;
  onCancel: () => void;
}

const BiometricAuthComponent: React.FC<BiometricAuthComponentProps> = ({
  workplaceId,
  authMethod,
  onSuccess,
  onFailed,
  onSetupRequired,
  onCancel,
}) => {
  const [loading, setLoading] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [isEnrolled, setIsEnrolled] = useState(false);

  useEffect(() => {
    checkBiometricSupport();
  }, []);

  const checkBiometricSupport = async () => {
    try {
      const compatible = await LocalAuthentication.hasHardwareAsync();
      const enrolled = await LocalAuthentication.isEnrolledAsync();
      const supportedTypes = await LocalAuthentication.supportedAuthenticationTypesAsync();
      
      setIsSupported(compatible);
      setIsEnrolled(enrolled);

      if (!compatible) {
        Alert.alert(
          'Not Supported',
          `${authMethod === 'fingerprint' ? 'Fingerprint' : 'Face ID'} authentication is not supported on this device.`,
          [{ text: 'OK', onPress: onCancel }]
        );
        return;
      }

      if (!enrolled) {
        Alert.alert(
          'Not Set Up',
          `No ${authMethod === 'fingerprint' ? 'fingerprints' : 'face'} enrolled on this device. Please set up biometric authentication in device settings first.`,
          [{ text: 'OK', onPress: onCancel }]
        );
        return;
      }

      // Auto-start authentication when component loads
      handleBiometricAuth();
    } catch (error) {
      console.error('Error checking biometric support:', error);
      Alert.alert('Error', 'Failed to check biometric authentication support');
      onCancel();
    }
  };

  const handleBiometricAuth = async () => {
    if (!isSupported || !isEnrolled) {
      return;
    }

    setLoading(true);
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: `Authenticate with ${authMethod === 'fingerprint' ? 'fingerprint' : 'Face ID'}`,
        fallbackLabel: 'Use PIN instead',
        disableDeviceFallback: false,
      });

      if (result.success) {
        // Generate a simple biometric identifier (in real app, this would be more sophisticated)
        const biometricData = generateBiometricIdentifier();
        
        try {
          let employee: Employee;
          if (authMethod === 'fingerprint') {
            employee = await ApiService.authenticateByFingerprint(workplaceId, biometricData);
          } else {
            employee = await ApiService.authenticateByFaceId(workplaceId, biometricData);
          }
          
          // Validate employee data before proceeding
          if (!employee || !employee.id) {
            throw new Error('Invalid employee data received from authentication');
          }
          
          onSuccess(employee);
        } catch (apiError: any) {
          console.error('Biometric API authentication error:', apiError);
          
          if (apiError.response?.status === 404) {
            Alert.alert(
              'Not Registered',
              `Your ${authMethod === 'fingerprint' ? 'fingerprint' : 'Face ID'} is not registered. Would you like to set it up?`,
              [
                { text: 'Cancel', onPress: onCancel },
                {
                  text: 'Setup',
                  onPress: () => {
                    // For setup, we'd need to get employee info first
                    onFailed();
                  },
                },
              ]
            );
          } else {
            Alert.alert(
              'Authentication Failed',
              `${authMethod === 'fingerprint' ? 'Fingerprint' : 'Face ID'} authentication failed. Please try again.`
            );
            onFailed();
          }
        }
      } else {
        if (result.error === 'user_cancel') {
          onCancel();
        } else {
          Alert.alert(
            'Authentication Failed',
            result.error || 'Biometric authentication failed'
          );
          onFailed();
        }
      }
    } catch (error) {
      console.error('Biometric authentication error:', error);
      Alert.alert('Error', 'Failed to authenticate with biometrics');
      onFailed();
    } finally {
      setLoading(false);
    }
  };

  const generateBiometricIdentifier = (): string => {
    // In a real application, this would generate a proper biometric template
    // For now, we'll create a simple identifier based on device and timestamp
    const deviceId = 'device_' + Math.random().toString(36).substring(2, 9);
    const timestamp = Date.now();
    return `${authMethod}_${deviceId}_${timestamp}`;
  };

  const getIcon = () => {
    return authMethod === 'fingerprint' ? 'finger-print' : 'scan';
  };

  const getTitle = () => {
    return authMethod === 'fingerprint' ? 'Fingerprint Authentication' : 'Face ID Authentication';
  };

  const getDescription = () => {
    return authMethod === 'fingerprint' 
      ? 'Place your finger on the sensor'
      : 'Look at the camera to authenticate';
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.closeButton} onPress={onCancel}>
          <Ionicons name="close" size={24} color="#6b7280" />
        </TouchableOpacity>
        <Text style={styles.title}>{getTitle()}</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.content}>
        <View style={styles.iconContainer}>
          <Ionicons name={getIcon()} size={80} color="#2563eb" />
          {loading && (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color="#2563eb" />
            </View>
          )}
        </View>

        <Text style={styles.subtitle}>{getDescription()}</Text>

        {loading ? (
          <Text style={styles.statusText}>Authenticating...</Text>
        ) : (
          <TouchableOpacity
            style={styles.retryButton}
            onPress={handleBiometricAuth}
          >
            <Ionicons name="refresh" size={20} color="#2563eb" />
            <Text style={styles.retryButtonText}>Try Again</Text>
          </TouchableOpacity>
        )}

        <View style={styles.helpContainer}>
          <Text style={styles.helpText}>
            Having trouble? Make sure your {authMethod === 'fingerprint' ? 'finger is clean and dry' : 'face is well lit and visible'}
          </Text>
        </View>

        <TouchableOpacity style={styles.setupButton} onPress={() => {
          Alert.alert(
            'Need Help?',
            `If you haven't registered your ${authMethod === 'fingerprint' ? 'fingerprint' : 'Face ID'} yet, please contact your manager.`,
            [
              { text: 'Cancel' },
              { text: 'Use Different Method', onPress: onFailed },
            ]
          );
        }}>
          <Text style={styles.setupButtonText}>
            Haven't set up {authMethod === 'fingerprint' ? 'fingerprint' : 'PIN'}?
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderRadius: 16,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  closeButton: {
    padding: 4,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1f2937',
  },
  placeholder: {
    width: 32,
  },
  content: {
    padding: 32,
    alignItems: 'center',
    minHeight: 300,
  },
  iconContainer: {
    position: 'relative',
    marginBottom: 24,
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
  },
  statusText: {
    fontSize: 14,
    color: '#2563eb',
    marginBottom: 24,
  },
  retryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    marginBottom: 24,
  },
  retryButtonText: {
    fontSize: 14,
    color: '#2563eb',
    marginLeft: 8,
    fontWeight: '600',
  },
  helpContainer: {
    backgroundColor: '#f9fafb',
    padding: 16,
    borderRadius: 8,
    marginBottom: 24,
    maxWidth: 280,
  },
  helpText: {
    fontSize: 12,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 16,
  },
  setupButton: {
    padding: 12,
  },
  setupButtonText: {
    fontSize: 14,
    color: '#2563eb',
    textDecorationLine: 'underline',
    textAlign: 'center',
  },
});

export default BiometricAuthComponent;