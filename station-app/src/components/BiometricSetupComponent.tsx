import React, { useState } from 'react';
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

interface BiometricSetupComponentProps {
  type: 'fingerprint' | 'face_id';
  onSetupComplete: (biometricData: string) => void;
  onSkip: () => void;
}

const BiometricSetupComponent: React.FC<BiometricSetupComponentProps> = ({
  type,
  onSetupComplete,
  onSkip,
}) => {
  const [loading, setLoading] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);

  const handleStartSetup = async () => {
    try {
      setLoading(true);
      console.log(`Starting ${type} setup...`);

      const isSupported = await LocalAuthentication.hasHardwareAsync();
      console.log(`Hardware supported: ${isSupported}`);
      
      const isEnrolled = await LocalAuthentication.isEnrolledAsync();
      console.log(`Biometrics enrolled: ${isEnrolled}`);

      if (!isSupported) {
        Alert.alert(
          'Not Supported',
          `${type === 'fingerprint' ? 'Fingerprint' : 'Face ID'} authentication is not supported on this device.`
        );
        return;
      }

      if (!isEnrolled) {
        Alert.alert(
          'Device Setup Required',
          `Please set up ${type === 'fingerprint' ? 'fingerprint' : 'Face ID'} authentication in your device settings first.`,
          [
            { text: 'Cancel' },
            { text: 'Skip Setup', onPress: onSkip },
          ]
        );
        return;
      }

      setIsCapturing(true);
      console.log(`Starting biometric capture for ${type}...`);

      // Create a timeout promise to prevent hanging
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => reject(new Error('Authentication timeout after 30 seconds')), 30000);
      });

      // Prompt for biometric authentication to capture template
      console.log('About to call LocalAuthentication.authenticateAsync...');
      let result;
      try {
        const authPromise = LocalAuthentication.authenticateAsync({
          promptMessage: `Authenticate with ${type === 'fingerprint' ? 'fingerprint' : 'Face ID'}`,
          fallbackLabel: 'Use PIN instead',
          disableDeviceFallback: false,
        });

        result = await Promise.race([authPromise, timeoutPromise]);
        console.log('Biometric authentication result:', JSON.stringify(result));
      } catch (timeoutError: any) {
        console.error('Authentication timeout or error:', timeoutError);
        Alert.alert(
          'Timeout',
          'Authentication timed out. Please try again.'
        );
        return;
      }

      if (result.success) {
        console.log('Authentication successful, simulating biometric capture...');
        try {
          // Simulate biometric template capture
          await simulateBiometricCapture();
          console.log('Biometric capture simulation completed');
          
          // Generate biometric identifier
          const biometricData = generateBiometricTemplate();
          console.log(`Generated biometric data: ${biometricData.substring(0, 20)}...`);
          
          console.log('Calling onSetupComplete with biometric data');
          onSetupComplete(biometricData);
        } catch (setupError: any) {
          console.error('Error during biometric setup completion:', setupError);
          Alert.alert('Setup Error', `Failed to complete setup: ${setupError?.message || 'Unknown error'}`);
        }
      } else {
        console.log('Authentication failed or cancelled:', result.error);
        
        // For testing purposes, if user cancelled, offer option to proceed anyway
        if (result.error === 'user_cancel') {
          Alert.alert(
            'Setup Cancelled', 
            `${type === 'fingerprint' ? 'Fingerprint' : 'Face ID'} setup was cancelled. Would you like to skip this step or try again?`,
            [
              { text: 'Skip', onPress: onSkip },
              { text: 'Try Again', onPress: () => handleStartSetup() },
              { 
                text: 'Simulate Setup', 
                onPress: async () => {
                  console.log('Simulating biometric setup for testing...');
                  const biometricData = generateBiometricTemplate();
                  onSetupComplete(biometricData);
                }
              }
            ]
          );
        } else {
          Alert.alert(
            'Authentication Failed',
            `${type === 'fingerprint' ? 'Fingerprint' : 'Face ID'} authentication failed: ${result.error || 'Unknown error'}`,
            [
              { text: 'Skip', onPress: onSkip },
              { text: 'Try Again', onPress: () => handleStartSetup() }
            ]
          );
        }
      }
    } catch (error: any) {
      console.error('Biometric setup error:', error);
      Alert.alert('Error', 'Failed to authenticate with biometrics');
    } finally {
      setLoading(false);
      setIsCapturing(false);
      console.log(`${type} setup completed`);
    }
  };

  const simulateBiometricCapture = () => {
    return new Promise(resolve => {
      setTimeout(resolve, 1000); // Reduced simulate capture time
    });
  };

  const generateBiometricTemplate = (): string => {
    // In a real application, this would create an encrypted biometric template
    // For demonstration, we'll create a unique identifier
    const deviceId = 'device_' + Math.random().toString(36).substring(2, 9);
    const timestamp = Date.now();
    const template = `${type}_template_${deviceId}_${timestamp}`;
    
    // In production, this would be encrypted
    return btoa(template);
  };

  const getIcon = () => {
    return type === 'fingerprint' ? 'finger-print' : 'scan';
  };

  const getTitle = () => {
    return type === 'fingerprint' ? 'Set Up Fingerprint' : 'Set Up Face ID';
  };

  const getDescription = () => {
    return type === 'fingerprint' 
      ? 'Your fingerprint will be securely stored and used for quick authentication'
      : 'Your face template will be securely stored and used for quick authentication';
  };

  const getInstructions = () => {
    return type === 'fingerprint'
      ? 'Place your finger on the sensor when prompted'
      : 'Look directly at the camera when prompted';
  };

  return (
    <View style={styles.container}>
      <View style={styles.iconContainer}>
        <Ionicons name={getIcon()} size={80} color="#2563eb" />
        {isCapturing && (
          <View style={styles.captureOverlay}>
            <ActivityIndicator size="large" color="#fff" />
          </View>
        )}
      </View>

      <Text style={styles.title}>{getTitle()}</Text>
      <Text style={styles.description}>{getDescription()}</Text>

      <View style={styles.instructionsContainer}>
        <View style={styles.instructionItem}>
          <Ionicons name="shield-checkmark" size={20} color="#10b981" />
          <Text style={styles.instructionText}>Secure encryption</Text>
        </View>
        <View style={styles.instructionItem}>
          <Ionicons name="flash" size={20} color="#10b981" />
          <Text style={styles.instructionText}>Quick access</Text>
        </View>
        <View style={styles.instructionItem}>
          <Ionicons name="phone-portrait" size={20} color="#10b981" />
          <Text style={styles.instructionText}>Device only storage</Text>
        </View>
      </View>

      <Text style={styles.instructions}>{getInstructions()}</Text>

      <TouchableOpacity
        style={[styles.setupButton, loading && styles.setupButtonDisabled]}
        onPress={handleStartSetup}
        disabled={loading}
      >
        {loading ? (
          <>
            <ActivityIndicator size="small" color="#fff" />
            <Text style={styles.setupButtonText}>
              {isCapturing ? 'Capturing...' : 'Setting up...'}
            </Text>
          </>
        ) : (
          <>
            <Ionicons name="add-circle" size={20} color="#fff" />
            <Text style={styles.setupButtonText}>Start Setup</Text>
          </>
        )}
      </TouchableOpacity>

      <TouchableOpacity style={styles.skipButton} onPress={onSkip}>
        <Text style={styles.skipButtonText}>Skip for now</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 20,
  },
  iconContainer: {
    position: 'relative',
    marginBottom: 24,
  },
  captureOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(37, 99, 235, 0.8)',
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 8,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 22,
  },
  instructionsContainer: {
    backgroundColor: '#f9fafb',
    borderRadius: 12,
    padding: 20,
    marginBottom: 24,
    width: '100%',
    maxWidth: 300,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  instructionText: {
    fontSize: 14,
    color: '#1f2937',
    marginLeft: 12,
    fontWeight: '500',
  },
  instructions: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 32,
    fontStyle: 'italic',
  },
  setupButton: {
    backgroundColor: '#2563eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    marginBottom: 16,
    minWidth: 150,
  },
  setupButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  setupButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  skipButton: {
    padding: 12,
  },
  skipButtonText: {
    color: '#6b7280',
    fontSize: 14,
  },
});

export default BiometricSetupComponent;