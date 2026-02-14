import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ApiService, { Employee } from '../services/ApiService';

interface PinAuthComponentProps {
  workplaceId: number;
  onSuccess: (employee: Employee) => void;
  onFailed: () => void;
  onSetupRequired: (employee: Employee) => void;
  onCancel: () => void;
}

const PinAuthComponent: React.FC<PinAuthComponentProps> = ({
  workplaceId,
  onSuccess,
  onFailed,
  onSetupRequired,
  onCancel,
}) => {
  const [pin, setPin] = useState('');
  const [loading, setLoading] = useState(false);

  const handlePinEntry = (digit: string) => {
    if (pin.length < 4) {
      const newPin = pin + digit;
      setPin(newPin);
      
      if (newPin.length === 4) {
        authenticateWithPin(newPin);
      }
    }
  };

  const handleBackspace = () => {
    setPin(pin.slice(0, -1));
  };

  const handleClear = () => {
    setPin('');
  };

  const authenticateWithPin = async (pinCode: string) => {
    setLoading(true);
    try {
      const employee = await ApiService.authenticateByPin(workplaceId, pinCode);
      onSuccess(employee);
    } catch (error: any) {
      console.error('PIN authentication error:', error);
      
      // Check if error indicates PIN not set up
      if (error.response?.status === 404 || error.response?.data?.message?.includes('PIN not set')) {
        // Try to get employee by credentials first
        Alert.alert(
          'PIN Not Set',
          'Your PIN is not configured. Please enter your login credentials to set up authentication.',
          [
            { text: 'Cancel', onPress: onCancel },
            {
              text: 'Setup',
              onPress: () => {
                // For now, we'll need to implement a way to get employee data
                // This might require additional API calls or different flow
                onFailed();
              },
            },
          ]
        );
      } else {
        setPin('');
        Alert.alert(
          'Authentication Failed',
          'Invalid PIN. Please try again.',
          [{ text: 'OK' }]
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const renderPinDots = () => {
    return (
      <View style={styles.pinDotsContainer}>
        {[0, 1, 2, 3].map((index) => (
          <View
            key={index}
            style={[
              styles.pinDot,
              index < pin.length && styles.pinDotFilled,
            ]}
          />
        ))}
      </View>
    );
  };

  const renderKeypad = () => {
    const keys = [
      ['1', '2', '3'],
      ['4', '5', '6'],
      ['7', '8', '9'],
      ['clear', '0', 'backspace'],
    ];

    return (
      <View style={styles.keypad}>
        {keys.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.keypadRow}>
            {row.map((key) => (
              <TouchableOpacity
                key={key}
                style={[
                  styles.keypadButton,
                  (key === 'clear' || key === 'backspace') && styles.keypadButtonAction,
                ]}
                onPress={() => {
                  if (key === 'backspace') {
                    handleBackspace();
                  } else if (key === 'clear') {
                    handleClear();
                  } else {
                    handlePinEntry(key);
                  }
                }}
                disabled={loading}
              >
                {key === 'backspace' ? (
                  <Ionicons name="backspace" size={24} color="#1f2937" />
                ) : key === 'clear' ? (
                  <Text style={styles.keypadButtonTextAction}>Clear</Text>
                ) : (
                  <Text style={styles.keypadButtonText}>{key}</Text>
                )}
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.closeButton} onPress={onCancel}>
          <Ionicons name="close" size={24} color="#6b7280" />
        </TouchableOpacity>
        <Text style={styles.title}>Enter PIN</Text>
        <View style={styles.placeholder} />
      </View>

      <View style={styles.content}>
        <Ionicons name="keypad" size={64} color="#2563eb" />
        <Text style={styles.subtitle}>Enter your 4-digit PIN</Text>

        {renderPinDots()}
        {renderKeypad()}

        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color="#2563eb" />
            <Text style={styles.loadingText}>Authenticating...</Text>
          </View>
        )}

        <TouchableOpacity style={styles.setupButton} onPress={() => {
          Alert.alert(
            'Need Help?',
            'If you haven\'t set up your PIN yet, please contact your manager or use your login credentials.',
            [
              { text: 'Cancel' },
              { text: 'Use Credentials', onPress: onFailed },
            ]
          );
        }}>
          <Text style={styles.setupButtonText}>Haven't set up PIN?</Text>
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
    padding: 24,
    alignItems: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    marginTop: 12,
    marginBottom: 32,
  },
  pinDotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 32,
  },
  pinDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#e5e7eb',
    marginHorizontal: 8,
  },
  pinDotFilled: {
    backgroundColor: '#2563eb',
  },
  keypad: {
    marginBottom: 24,
  },
  keypadRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 12,
  },
  keypadButton: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#f3f4f6',
    justifyContent: 'center',
    alignItems: 'center',
    marginHorizontal: 12,
  },
  keypadButtonAction: {
    backgroundColor: '#e5e7eb',
  },
  keypadButtonText: {
    fontSize: 24,
    fontWeight: '600',
    color: '#1f2937',
  },
  keypadButtonTextAction: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  loadingText: {
    fontSize: 14,
    color: '#6b7280',
    marginLeft: 8,
  },
  setupButton: {
    padding: 12,
  },
  setupButtonText: {
    fontSize: 14,
    color: '#2563eb',
    textDecorationLine: 'underline',
  },
});

export default PinAuthComponent;