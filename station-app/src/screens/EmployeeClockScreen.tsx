import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  Modal,
  TextInput,
  ScrollView,
  StyleProp,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

import { RootStackParamList } from '../../App';
import { useStation } from '../context/StationContext';
import ApiService, { Employee, TimeEntry } from '../services/ApiService';
import BiometricAuthComponent from '../components/BiometricAuthComponent';
import * as LocalAuthentication from 'expo-local-authentication';
import SettingsIcon from '../../assets/settings.svg';
import ClockInIcon from '../../assets/log-in.svg';
import ClockOutIcon from '../../assets/log-out.svg';
import BreakInIcon from '../../assets/pause.svg';
import BreakOutIcon from '../../assets/play.svg';

import CloseIcon from '../../assets/close.svg';
import PersonIcon from '../../assets/person.svg';
import LockIcon from '../../assets/lock.svg';
import PowerIcon from '../../assets/power.svg';


type AuthMethod = 'pin' | 'fingerprint' | 'face_id';
type ClockAction = 'clock_in' | 'clock_out' | 'break_in' | 'break_out';

const EmployeeClockScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { workplaceId, stationName, deactivateStation } = useStation();
  
  // Time state
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Authentication states
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showEmployeeLoginModal, setShowEmployeeLoginModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showBiometricAuth, setShowBiometricAuth] = useState(false);
  const [authMethod, setAuthMethod] = useState<AuthMethod>('pin');
  const [selectedAction, setSelectedAction] = useState<ClockAction>('clock_in');
  
  // Employee states
  const [currentEmployee, setCurrentEmployee] = useState<Employee | null>(null);
  const [currentTimeEntry, setCurrentTimeEntry] = useState<TimeEntry | null>(null);
  
  // Form states
  const [loading, setLoading] = useState(false);
  // const [pinInput, setPinInput] = useState('');
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  
  const [pin, setPin] = useState(['', '', '', '']);
  const inputsRef = useRef([]);

  const handleChange = (text, index) => {
    const newPin = [...pin];
    newPin[index] = text;
    setPin(newPin);

    // Move to next box automatically
    if (text && index < 3) {
      inputsRef.current[index + 1].focus();
    }
  };

  const handleBackspace = (e, index) => {
    if (e.nativeEvent.key === 'Backspace' && !pin[index] && index > 0) {
      inputsRef.current[index - 1].focus();
    }
  };

  // Format time and date
  const formatTime = (date: Date) => {
    return date.toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    });
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString([], { 
      weekday: 'long', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  // Handle action button press
  const handleActionPress = (action: ClockAction) => {
    setSelectedAction(action);
    setShowAuthModal(true);
  };

  // Handle authentication method selection
  // const handleAuthMethodSelect = (method: AuthMethod) => {
  //   setAuthMethod(method);
  //   if (method === 'pin') {
  //     setPinInput('');
  //   } else if (method === 'fingerprint' || method === 'face_id') {
  //     // Show biometric authentication
  //     setShowBiometricAuth(true);
  //   }
  // };

  // Handle biometric authentication success
  const handleBiometricSuccess = async (employee: Employee) => {
    setShowBiometricAuth(false);
    await performClockAction(employee);
  };

  // Handle biometric authentication failure
  const handleBiometricFailed = () => {
    setShowBiometricAuth(false);
    // Show employee login option after biometric failure
    setShowAuthModal(false);
    setShowEmployeeLoginModal(true);
  };

  // Handle biometric setup required
  const handleBiometricSetupRequired = (employee: Employee) => {
    setShowBiometricAuth(false);
    showSetupOptions(employee);
  };

  // Handle biometric auth cancel
  const handleBiometricCancel = () => {
    setShowBiometricAuth(false);
  };

  // Handle settings button press
  const handleSettingsPress = () => {
    setShowSettingsModal(true);
  };

  // Handle station deactivation
  const handleDeactivateStation = () => {
    Alert.alert(
      'Deactivate Station',
      'Are you sure you want to deactivate this station? This will require admin setup to reactivate.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Deactivate',
          style: 'destructive',
          onPress: async () => {
            try {
              await deactivateStation();
              setShowSettingsModal(false);
              navigation.replace('StationActivation');
            } catch (error) {
              Alert.alert('Error', 'Failed to deactivate station');
            }
          },
        },
      ]
    );
  };

  // Handle PIN authentication
  const handlePinAuth = async (pin) => {
    if (pin.length !== 4) {
      Alert.alert('Error', 'Please enter a 4-digit PIN');
      return;
    }

    setLoading(true);
    try {
      const employee = await ApiService.authenticateByPin(workplaceId, pin);
      await performClockAction(employee);
      setShowAuthModal(false);
    } catch (error: any) {
      // Show employee login option for setup
      setShowAuthModal(false);
      setShowEmployeeLoginModal(true);
    } finally {
      setLoading(false);
    }
  };

  // Handle employee credential login for setup
  const handleEmployeeLogin = async () => {
    if (!loginUsername.trim() || !loginPassword.trim()) {
      Alert.alert('Error', 'Please enter both username and password');
      return;
    }

    setLoading(true);
    try {
      const response = await ApiService.authenticateEmployee(workplaceId, {
        username: loginUsername.trim(),
        password: loginPassword.trim()
      });

      // Get employee data from response and verify it has a valid ID
      const employee = response.employee || response;
      if (!employee || !employee.id) {
        throw new Error('Invalid employee data received');
      }
      
      setCurrentEmployee(employee);
      setShowEmployeeLoginModal(false);
      
      // Show configuration options for the employee
      Alert.alert(
        'Authentication Setup',
        `Hello ${employee.firstName || 'Employee'}! Configure your authentication method to use this station.`,
        [
          { text: 'Setup Now', onPress: () => showSetupOptions(employee) },
          { text: 'Later', style: 'cancel' },
        ]
      );
    } catch (error: any) {
      Alert.alert('Authentication Failed', 'Invalid credentials. Please check your username and password.');
    } finally {
      setLoading(false);
    }
  };

  // Show setup options for PIN, fingerprint, face ID
  // const showSetupOptions = (employee: Employee) => {
  //   Alert.alert(
  //     'Setup Authentication',
  //     `Hello ${employee.firstName}! You need to set up your authentication method to use this station.`,
  //     [
  //       { text: 'Setup PIN', onPress: () => showPinSetup(employee) },
  //       { text: 'Setup Fingerprint', onPress: () => showFingerprintSetup(employee) },
  //       { text: 'Setup Face ID', onPress: () => showFaceIdSetup(employee) },
  //       { text: 'Cancel', style: 'cancel' },
  //     ]
  //   );
  // };

    const showSetupOptions = (employee: Employee) => {
        navigation.navigate('EmployeeSetup', { employeeId: employee.id });
        setShowAuthModal(false);
        setShowEmployeeLoginModal(false);
  };

  // PIN setup
  const showPinSetup = (employee: Employee) => {
    Alert.prompt(
      'Setup PIN',
      'Enter a 4-digit PIN for clocking in/out',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Save',
          onPress: async (pin: string) => {
            if (pin && pin.length === 4 && /^\d{4}$/.test(pin)) {
              await savePinSetup(employee, pin);
            } else {
              Alert.alert('Error', 'PIN must be exactly 4 digits');
            }
          },
        },
      ],
      'plain-text'
    );
  };

  // Save PIN setup
  const savePinSetup = async (employee: Employee, pin: string) => {
    try {
      await ApiService.updateEmployeePin(employee.id, pin);
      Alert.alert('Success', 'PIN setup completed! You can now use your PIN to clock in/out.');
      setCurrentEmployee({ ...employee, clockInPin: pin });
      // Now perform the original action
      await performClockAction({ ...employee, clockInPin: pin });
    } catch (error) {
      Alert.alert('Error', 'Failed to setup PIN. Please try again.');
    }
  };

  // Navigate to fingerprint setup
  const showFingerprintSetup = (employee: Employee) => {
    navigation.navigate('EmployeeSetup', { employeeId: employee.id });
    setShowAuthModal(false);
    setShowEmployeeLoginModal(false);
  };

  // Navigate to face ID setup
  const showFaceIdSetup = (employee: Employee) => {
    navigation.navigate('EmployeeSetup', { employeeId: employee.id });
    setShowAuthModal(false);
    setShowEmployeeLoginModal(false);
  };

  // Perform the selected clock action
  const performClockAction = async (employee: Employee) => {
    setLoading(true);
    try {
      let successMessage = '';
      let timeEntry: any;

      if (!workplaceId) {
        throw new Error('Station not properly configured. Please contact your administrator.');
      }

      switch (selectedAction) {
        case 'clock_in':
          timeEntry = await ApiService.clockIn(employee.id, authMethod, workplaceId);
          successMessage = `Welcome ${employee.firstName}! You are now clocked in.`;
          break;
        case 'clock_out':
          timeEntry = await ApiService.clockOut(employee.id, authMethod, workplaceId);
          successMessage = `Goodbye ${employee.firstName}! You are now clocked out.`;
          break;
        case 'break_in':
          timeEntry = await ApiService.breakStart(employee.id, workplaceId);
          successMessage = `${employee.firstName}, you are now on break.`;
          break;
        case 'break_out':
          timeEntry = await ApiService.breakEnd(employee.id, workplaceId);
          successMessage = `Welcome back ${employee.firstName}! Break ended.`;
          break;
        default:
          throw new Error('Invalid action');
      }

      Alert.alert('Success', successMessage);
      setShowAuthModal(false);
      // setPinInput('');
      setPin(['', '', '', '']);
      setCurrentEmployee(selectedAction === 'clock_out' ? null : employee);
    } catch (error: any) {
      setPin(['', '', '', '']);
      // Extract user-friendly error message
      let errorMessage = 'Failed to complete time tracking action. Please try again.';
      
      if (error.message) {
        // Check for specific error patterns and provide user-friendly messages
        const message = error.message.toLowerCase();
        
        if (message.includes('already clocked in')) {
          errorMessage = `${employee.firstName}, you are already clocked in. Please clock out first before clocking in again.`;
        } else if (message.includes('already clocked out') || message.includes('not clocked in')) {
          errorMessage = `${employee.firstName}, you need to clock in first before clocking out.`;
        } else if (message.includes('already on break')) {
          errorMessage = `${employee.firstName}, you are already on break. Please end your break first.`;
        } else if (message.includes('not on break')) {
          errorMessage = `${employee.firstName}, you are not currently on break. Please start a break first.`;
        } else if (message.includes('no active time entry')) {
          errorMessage = `${employee.firstName}, you don't have an active time entry. Please clock in first.`;
        } else {
          // Use the original error message if it's user-friendly
          errorMessage = error.message;
        }
      }
      
      Alert.alert('Clock Action Notice', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Focus first input when modal opens
    if (inputsRef.current[0]) {
      inputsRef.current[0].focus();
    }
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header with station info */}
      <View style={styles.header}>
        <Text style={styles.stationName}>ShiftPro Station</Text>
        <Text style={styles.stationLocation}>{stationName}</Text>
        <TouchableOpacity 
          style={styles.settingsButton} 
          onPress={handleSettingsPress}
        >
          <SettingsIcon width={24} height={24} fill="#6b7280" />

        </TouchableOpacity>
      </View>

      {/* Time and Date Display */}
      <Clock formatDate={formatDate} formatTime={formatTime} />


      {/* Action Buttons */}
      {/* <View style={styles.actionsContainer}>
        <TouchableOpacity 
          style={[styles.actionButton, styles.clockInButton]}
          onPress={() => handleActionPress('clock_in')}
        >
          <ClockInIcon width={28} height={28} fill="#f8f3f3ff" />

          <Text style={styles.actionButtonText}>Clock In</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.actionButton, styles.clockOutButton]}
          onPress={() => handleActionPress('clock_out')}
        >
          <ClockOutIcon width={28} height={28} fill="#fff" />

          <Text style={styles.actionButtonText}>Clock Out</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.actionButton, styles.breakInButton]}
          onPress={() => handleActionPress('break_in')}
        >
          <BreakInIcon width={28} height={28} fill="#f59e0b" />

          <Text style={styles.actionButtonText}>Break In</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.actionButton, styles.breakOutButton]}
          onPress={() => handleActionPress('break_out')}
        >
          <BreakOutIcon width={28} height={28} fill="#8b5cf6" />

          <Text style={styles.actionButtonText}>Break Out</Text>
        </TouchableOpacity>
      </View> */}

      <View style={styles.actionsContainer}>

  <ActionButton
    icon={ClockInIcon}
    iconColor="#f8f3f3ff"
    label="Clock In"
    buttonStyle={[styles.actionButton, styles.clockInButton]}
    textStyle={styles.actionButtonText}
    onPress={() => handleActionPress("clock_in")}
  />

  <ActionButton
    icon={ClockOutIcon}
    iconColor="#fff"
    label="Clock Out"
    buttonStyle={[styles.actionButton, styles.clockOutButton]}
    textStyle={styles.actionButtonText}
    onPress={() => handleActionPress("clock_out")}
  />

  <ActionButton
    icon={BreakInIcon}
    iconColor="#f59e0b"
    label="Break In"
    buttonStyle={[styles.actionButton, styles.breakInButton]}
    textStyle={styles.actionButtonText}
    onPress={() => handleActionPress("break_in")}
  />

  <ActionButton
    icon={BreakOutIcon}
    iconColor="#8b5cf6"
    label="Break Out"
    buttonStyle={[styles.actionButton, styles.breakOutButton]}
    textStyle={styles.actionButtonText}
    onPress={() => handleActionPress("break_out")}
  />

</View>

      {/* Authentication Modal */}
      <Modal
        visible={showAuthModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowAuthModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Enter 4-Digit Pin</Text>
              <TouchableOpacity 
                style={styles.closeButton}
                onPress={() => {
                  setShowAuthModal(false)
                  setPin(['', '', '', '']);
                }}
              >
                <CloseIcon width={24} height={24} fill="#6b7280" />

              </TouchableOpacity>
            </View>

            {/* <View style={styles.authMethodsContainer}> */}
              {/* <TouchableOpacity 
                style={[
                  styles.authMethodButton,
                  authMethod === 'pin' && styles.authMethodSelected
                ]}
                onPress={() => handleAuthMethodSelect('pin')}
              >
                <Ionicons name="keypad" size={32} color={authMethod === 'pin' ? '#fff' : '#4f46e5'} />
                <Text style={[
                  styles.authMethodText,
                  authMethod === 'pin' && styles.authMethodTextSelected
                ]}>PIN</Text>
              </TouchableOpacity> */}

              {/* <TouchableOpacity 
                style={[
                  styles.authMethodButton,
                  authMethod === 'fingerprint' && styles.authMethodSelected
                ]}
                onPress={() => handleAuthMethodSelect('fingerprint')}
              >
                <Ionicons name="finger-print" size={32} color={authMethod === 'fingerprint' ? '#fff' : '#4f46e5'} />
                <Text style={[
                  styles.authMethodText,
                  authMethod === 'fingerprint' && styles.authMethodTextSelected
                ]}>Fingerprint</Text>
              </TouchableOpacity> */}

              {/* <TouchableOpacity 
                style={[
                  styles.authMethodButton,
                  authMethod === 'face_id' && styles.authMethodSelected
                ]}
                onPress={() => handleAuthMethodSelect('face_id')}
              >
                <Ionicons name="scan" size={32} color={authMethod === 'face_id' ? '#fff' : '#4f46e5'} />
                <Text style={[
                  styles.authMethodText,
                  authMethod === 'face_id' && styles.authMethodTextSelected
                ]}>Face ID</Text>
              </TouchableOpacity> */}
            {/* </View> */}

            {authMethod === 'pin' && (
              <View style={styles.pinInputContainer}>
                <View style={styles.pinBoxes}>
                {pin.map((value, index) => (
                  <View key={index} style={styles.pinBoxWrapper}>
                    <TextInput
                      style={styles.pinBox}
                      value={value}
                      onChangeText={(text) => handleChange(text, index)}
                      onKeyPress={(e) => handleBackspace(e, index)}
                      keyboardType="numeric"
                      maxLength={1}
                      ref={(ref) => (inputsRef.current[index] = ref)}
                      autoFocus={index === 0}
                    />
                    {value ? (
                      <Text style={styles.dotOverlay}>●</Text>
                    ) : null}
                  </View>
                ))}
              </View>

                <TouchableOpacity
                  style={[styles.authButton, (loading || pin.some((digit) => digit === '')) && styles.authButtonDisabled]}
                  onPress={() => {
                     handlePinAuth(pin.join(''));
                    //setShowBiometricAuth(true);
                  }}
                  disabled={loading || pin.some((digit) => digit === '')}
                >
                  {loading ? (
                    <ActivityIndicator color="#fff" size="small" />
                  ) : (
                    <Text style={styles.authButtonText}>Authenticate</Text>
                  )}
                </TouchableOpacity>
                        <TouchableOpacity style={styles.setupButton} onPress={() => {
                          Alert.alert(
                            'Need Help?',
                            `If your PIN isn’t registered yet, please complete the setup now.`,
                            [
                              { text: 'Cancel' },
                              { text: 'set PIN', onPress: handleBiometricFailed },
                            ]
                          );
                        }}>
                          <Text style={styles.setupButtonText}>
                            Haven't set up {authMethod === 'fingerprint' ? 'fingerprint' : 'PIN'}?
                          </Text>
                        </TouchableOpacity>
              </View>
            )}

            {/* {(authMethod === 'fingerprint' || authMethod === 'face_id') && !showBiometricAuth && (
              <View style={styles.biometricContainer}>
                <Ionicons 
                  name={authMethod === 'fingerprint' ? 'finger-print' : 'scan'} 
                  size={64} 
                  color="#4f46e5" 
                />
                <Text style={styles.biometricText}>
                  {authMethod === 'fingerprint' ? 'Place your finger on the sensor' : 'Look at the camera for Face ID'}
                </Text>
                <TouchableOpacity 
                  style={styles.authButton}
                  onPress={() => setShowBiometricAuth(true)}
                >
                  <Text style={styles.authButtonText}>
                    {authMethod === 'fingerprint' ? 'Scan Fingerprint' : 'Start Face Scan'}
                  </Text>
                </TouchableOpacity>
              </View>
            )} */}
          </View>
        </View>
      </Modal>

      {/* Employee Login Modal */}
      <Modal
        visible={showEmployeeLoginModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowEmployeeLoginModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Employee Login</Text>
              <TouchableOpacity 
                style={styles.closeButton}
                onPress={() => setShowEmployeeLoginModal(false)}
              >
                <CloseIcon width={24} height={24} fill="#6b7280" />

              </TouchableOpacity>
            </View>

            <View style={styles.loginForm}>
              <Text style={styles.loginDescription}>
                Login with your credentials to set up authentication methods
              </Text>
              
              <View style={styles.inputContainer}>
                <PersonIcon width={20} height={20} fill="#6b7280" />
                <TextInput
                  style={styles.textInput}
                  placeholder="Username"
                  placeholderTextColor="#888"
                  value={loginUsername}
                  onChangeText={setLoginUsername}
                  autoCapitalize="none"
                />
              </View>

              <View style={styles.inputContainer}>
                <LockIcon width={20} height={20} fill="#6b7280" />

                <TextInput
                  style={styles.textInput}
                  placeholder="Password"
                  placeholderTextColor="#888"
                  value={loginPassword}
                  onChangeText={setLoginPassword}
                  secureTextEntry
                  autoCapitalize="none"
                />
              </View>

              <TouchableOpacity 
                style={[styles.authButton, loading && styles.authButtonDisabled]}
                onPress={handleEmployeeLogin}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" size="small" />
                ) : (
                  <Text style={styles.authButtonText}>Login & Setup</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Biometric Authentication Modal */}
      <Modal
        visible={showBiometricAuth}
        animationType="slide"
        transparent={true}
        onRequestClose={handleBiometricCancel}
      >
        <View style={styles.modalOverlay}>
          {workplaceId && (
            <BiometricAuthComponent
              workplaceId={workplaceId}
              authMethod={authMethod as 'fingerprint' | 'face_id'}
              onSuccess={handleBiometricSuccess}
              onFailed={handleBiometricFailed}
              onSetupRequired={handleBiometricSetupRequired}
              onCancel={handleBiometricCancel}
            />
          )}
        </View>
      </Modal>

      {/* Settings Modal */}
      <Modal
        visible={showSettingsModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowSettingsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Station Settings</Text>
              <TouchableOpacity 
                style={styles.closeButton}
                onPress={() => setShowSettingsModal(false)}
              >
                <CloseIcon width={24} height={24} fill="#6b7280" />

              </TouchableOpacity>
            </View>

            <View style={styles.settingsContainer}>
              <View style={styles.stationInfo}>
                <Text style={styles.settingsLabel}>Station Name</Text>
                <Text style={styles.settingsValue}>{stationName}</Text>
              </View>

              <View style={styles.stationInfo}>
                <Text style={styles.settingsLabel}>Workplace ID</Text>
                <Text style={styles.settingsValue}>{workplaceId}</Text>
              </View>

              <TouchableOpacity 
                style={[styles.authButton, styles.deactivateButton]}
                onPress={handleDeactivateStation}
              >
                <PowerIcon width={20} height={20} fill="#fff" />

                <Text style={[styles.authButtonText, { marginLeft: 8 }]}>
                  Deactivate Station
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

type ClockProps = {
  formatTime: (date: Date) => string;
  formatDate: (date: Date) => string;
};

const Clock: React.FC<ClockProps> = ({ formatTime, formatDate }) => {
  const [currentTime, setCurrentTime] = useState(new Date());

  // Update time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <View style={styles.timeContainer}>
      <Text style={styles.timeText}>{formatTime(currentTime)}</Text>
      <Text style={styles.dateText}>{formatDate(currentTime)}</Text>
    </View>
  );
}



type IconProps = {
  width?: number;
  height?: number;
  fill?: string;
};

interface ActionButtonProps {
  onPress: () => void;
  icon: React.ComponentType<IconProps>;
  iconColor: string;
  label: string;
  buttonStyle: StyleProp<ViewStyle>;
  textStyle: StyleProp<TextStyle>;
  iconSize?: number;
}

const ActionButton: React.FC<ActionButtonProps> = ({
  onPress,
  icon: Icon,
  iconColor,
  label,
  buttonStyle,
  textStyle,
  iconSize = 28,
}) => {
  return (
    <TouchableOpacity style={buttonStyle} onPress={onPress}>
      <Icon width={iconSize} height={iconSize} fill={iconColor} />
      <Text style={textStyle}>{label}</Text>
    </TouchableOpacity>
  );
};


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e2e8f0',
  },
  stationName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  stationLocation: {
    fontSize: 14,
    color: '#64748b',
    marginTop: 2,
  },
  settingsButton: {
    padding: 8,
  },
  timeContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    backgroundColor: '#fff',
    marginHorizontal: 20,
    marginTop: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  timeText: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#1e293b',
    marginBottom: 8,
  },
  dateText: {
    fontSize: 18,
    color: '#64748b',
  },
  actionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-around',
    padding: 20,
    gap: 15,
  },
  actionButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 150,
    height: 120,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  clockInButton: {
    backgroundColor: '#10b981',
  },
  clockOutButton: {
    backgroundColor: '#ef4444',
  },
  breakInButton: {
    backgroundColor: '#f59e0b',
  },
  breakOutButton: {
    backgroundColor: '#8b5cf6',
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 8,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    margin: 20,
    borderRadius: 16,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    minWidth: 300,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1e293b',
  },
  closeButton: {
    padding: 4,
  },
  authMethodsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  authMethodButton: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 80,
    height: 80,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#4f46e5',
    backgroundColor: '#fff',
  },
  authMethodSelected: {
    backgroundColor: '#4f46e5',
  },
  authMethodText: {
    fontSize: 12,
    color: '#4f46e5',
    marginTop: 4,
    fontWeight: '600',
  },
  authMethodTextSelected: {
    color: '#fff',
  },
  pinBoxWrapper: {
    position: 'relative',
  },
  dotOverlay: {
    position: 'absolute',
    top: 0,            // adjust to vertical center
    left: 0,
    right: 0,
    textAlign: 'center',
    fontSize: 36,
    color: '#000',
  },
  pinBoxes: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  pinBox: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 12,
    textAlign: 'center',
    width: 50,
    height: 55,
    marginHorizontal: 5,
  },
  pinInputContainer: {
    alignItems: 'center',
  },
  pinInputLabel: {
    fontSize: 16,
    color: '#374151',
    marginBottom: 12,
  },
  pinInput: {
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 18,
    textAlign: 'center',
    width: 120,
    marginBottom: 16,
  },
  biometricContainer: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  biometricText: {
    fontSize: 16,
    color: '#374151',
    marginVertical: 16,
    textAlign: 'center',
  },
  authButton: {
    backgroundColor: '#4f46e5',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 120,
  },
  authButtonDisabled: {
    backgroundColor: '#9ca3af',
    opacity: 0.5,
  },
  authButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  loginForm: {
    alignItems: 'center',
  },
  loginDescription: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    width: '100%',
  },
  textInput: {
    flex: 1,
    fontSize: 16,
    marginLeft: 8,
    color: '#374151',
  },
  settingsContainer: {
    padding: 10,
  },
  stationInfo: {
    marginBottom: 15,
  },
  settingsLabel: {
    fontSize: 14,
    color: '#6b7280',
    marginBottom: 4,
  },
  settingsValue: {
    fontSize: 16,
    color: '#1e293b',
    fontWeight: '600',
  },
  deactivateButton: {
    backgroundColor: '#ef4444',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
    setupButtonText: {
    fontSize: 14,
    color: '#2563eb',
    textDecorationLine: 'underline',
    textAlign: 'center',
  },
    setupButton: {
    padding: 12,
  },
});

export default EmployeeClockScreen;
