import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Alert,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { Svg, Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../../App';
import { useStation } from '../context/StationContext';
import ApiService from '../services/ApiService';
import Shield from '../../assets/shield.svg';
import PersonIcon from '../../assets/person.svg';
import LockIcon from '../../assets/lock.svg';
import Desktop from '../../assets/desktop.svg';
import ClockInIcon from '../../assets/log-in.svg';
import EyeIcon from '../../assets/eye.svg';
import EyeCloseIcon from '../../assets/eye-close.svg';
import { startGoogleSSO, startMicrosoftSSO } from '../lib/auth/sso';



const AdminLoginScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { activateStation } = useStation();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [stationName, setStationName] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [ssoLoading, setSsoLoading] = useState<'google' | 'microsoft' | null>(null);

  const handleLogin = async () => {
    if (!username.trim() || !password.trim() || !stationName.trim()) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const authResponse = await ApiService.authenticateAdmin({
        username: username.trim(),
        password: password.trim(),
      });

      if (!authResponse.user || (!authResponse.user.role.includes('admin') && !authResponse.user.role.includes('manager'))) {
        Alert.alert('Access Denied', 'Only workspace admins and managers can activate stations');
        return;
      }

      await activateStation(authResponse.user.workplaceId, stationName.trim());

      Alert.alert(
        'Station Activated',
        'Station has been successfully activated. Employees can now use this device for time tracking.',
        [
          {
            text: 'OK',
            onPress: () => navigation.replace('EmployeeClock'),
          },
        ]
      );
    } catch (error) {
      console.error('Login error:', error);
      Alert.alert(
        'Login Failed',
        'Invalid credentials or connection error. Please check your username and password and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSSO = async () => {
    setSsoLoading('google');
    try {
      const token = await startGoogleSSO();
      if (token) {
        try {
          const authResponse = await ApiService.authenticateAdminWithSSO(token);
          console.log('🚀 ~ handleGoogleSSO ~ authResponse:', authResponse);
          
          // Check if user has proper role - only manager or workspace_admin
          const hasRequiredRole = authResponse.user && 
            (authResponse.user.role === 'manager' || authResponse.user.role === 'workspace_admin');
          
          if (!hasRequiredRole) {
            Alert.alert('Access Denied', 'Only workspace admins and managers can activate stations');
            setSsoLoading(null);
            return;
          }

          // After successful auth, proceed with station activation
          if (!stationName.trim()) {
            Alert.alert('Error', 'Please enter station name');
            setSsoLoading(null);
            return;
          }
          
          await activateStation(authResponse.user.workplaceId, stationName.trim());
          Alert.alert(
            'Station Activated',
            'Station has been successfully activated. Employees can now use this device for time tracking.',
            [
              {
                text: 'OK',
                onPress: () => navigation.replace('EmployeeClock'),
              },
            ]
          );
        } catch (authError: any) {
          console.error('Authentication error after SSO:', authError);
          Alert.alert('Login Failed', authError.message || 'Failed to authenticate. Please try again.');
          setSsoLoading(null);
        }
      } else {
        Alert.alert('Login Cancelled', 'Google sign-in was cancelled');
        setSsoLoading(null);
      }
    } catch (error: any) {
      console.error('Google SSO error:', error);
      let errorMessage = 'Google login failed';

      if (error.message === 'user_not_found') {
        errorMessage = 'No account found with this Google email';
      } else if (error.message === 'account_inactive') {
        errorMessage = 'Your account has been deactivated';
      } else if (error.message === 'auth_failed') {
        errorMessage = 'Authentication failed. Please try again';
      }

      Alert.alert('Login Failed', errorMessage);
    } finally {
      setSsoLoading(null);
    }
  };

  const handleMicrosoftSSO = async () => {
    setSsoLoading('microsoft');
    try {
      const token = await startMicrosoftSSO();
      if (token) {
        try {
          const authResponse = await ApiService.authenticateAdminWithSSO(token);
          console.log('🚀 ~ handleMicrosoftSSO ~ authResponse:', authResponse);
          
          // Check if user has proper role - only manager or workspace_admin
          const hasRequiredRole = authResponse.user && 
            (authResponse.user.role === 'manager' || authResponse.user.role === 'workspace_admin');
          
          if (!hasRequiredRole) {
            Alert.alert('Access Denied', 'Only workspace admins and managers can activate stations');
            setSsoLoading(null);
            return;
          }

          // After successful auth, proceed with station activation
          if (!stationName.trim()) {
            Alert.alert('Error', 'Please enter station name');
            setSsoLoading(null);
            return;
          }
          
          await activateStation(authResponse.user.workplaceId, stationName.trim());
          Alert.alert(
            'Station Activated',
            'Station has been successfully activated. Employees can now use this device for time tracking.',
            [
              {
                text: 'OK',
                onPress: () => navigation.replace('EmployeeClock'),
              },
            ]
          );
        } catch (authError: any) {
          console.error('Authentication error after SSO:', authError);
          Alert.alert('Login Failed', authError.message || 'Failed to authenticate. Please try again.');
          setSsoLoading(null);
        }
      } else {
        Alert.alert('Login Cancelled', 'Microsoft sign-in was cancelled');
        setSsoLoading(null);
      }
    } catch (error: any) {
      console.error('Microsoft SSO error:', error);
      let errorMessage = 'Microsoft login failed';

      if (error.message === 'user_not_found') {
        errorMessage = 'No account found with this Microsoft email';
      } else if (error.message === 'account_inactive') {
        errorMessage = 'Your account has been deactivated';
      } else if (error.message === 'auth_failed') {
        errorMessage = 'Authentication failed. Please try again';
      }

      Alert.alert('Login Failed', errorMessage);
    } finally {
      setSsoLoading(null);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.content}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.header}>
            <Shield width={64} height={64} fill="#2563eb" />
            <Text style={styles.title}>Station Setup</Text>
            <Text style={styles.subtitle}>
              Admin or Manager login required to activate this station
            </Text>
          </View>

          <View style={styles.form}>
            <View style={styles.inputContainer}>
              <PersonIcon width={20} height={20} fill="#6b7280" />
              <TextInput
                style={styles.input}
                placeholder="Username"
                placeholderTextColor="#888"
                value={username}
                onChangeText={setUsername}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={styles.inputContainer}>
              <LockIcon width={20} height={20} fill="#6b7280" />
              <TextInput
                style={styles.input}
                placeholder="Password"
                placeholderTextColor="#888"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)}>
                {showPassword ? (
                  <EyeCloseIcon width={20} height={20} fill="#6b7280" />
                ) : (
                  <EyeIcon width={20} height={20} fill="#6b7280" />
                )}
              </TouchableOpacity>

            </View>

            <View style={styles.inputContainer}>
              <Desktop width={20} height={20} fill="#6b7280" />
              <TextInput
                style={styles.input}
                placeholder="Station name"
                placeholderTextColor="#888"
                value={stationName}
                onChangeText={setStationName}
                autoCapitalize="words"
                autoCorrect={false}
              />
            </View>

            <TouchableOpacity
              style={[styles.loginButton, loading && styles.loginButtonDisabled]}
              onPress={handleLogin}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color="#fff" size="small" />
              ) : (
                <>
                  <ClockInIcon width={20} height={20} fill="#6b7280" />
                  <Text style={styles.loginButtonText}>Activate Station</Text>
                </>
              )}
            </TouchableOpacity>

            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>or sign in with</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.ssoIconsContainer}>
              <TouchableOpacity
                style={[styles.socialIconButton, (loading || ssoLoading === 'google') && styles.buttonDisabled]}
                onPress={handleGoogleSSO}
                disabled={loading || !!ssoLoading}
              >
                {ssoLoading === 'google' ? (
                  <ActivityIndicator color="#4285F4" size="large" />
                ) : (
                  <View style={styles.svgContainer}>
                    <Svg width={32} height={32} viewBox="0 0 24 24">
                      <Path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <Path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <Path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                      <Path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                    </Svg>
                  </View>
                )}
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.socialIconButton, (loading || ssoLoading === 'microsoft') && styles.buttonDisabled]}
                onPress={handleMicrosoftSSO}
                disabled={loading || !!ssoLoading}
              >
                {ssoLoading === 'microsoft' ? (
                  <ActivityIndicator color="#0078D4" size="large" />
                ) : (
                  <View style={styles.svgContainer}>
                    <Svg width={32} height={32} viewBox="0 0 23 23">
                      <Path fill="#F35325" d="M1 1h10v10H1z" />
                      <Path fill="#81BC06" d="M12 1h10v10H12z" />
                      <Path fill="#05A6F0" d="M1 12h10v10H1z" />
                      <Path fill="#FFB900" d="M12 12h10v10H12z" />
                    </Svg>
                  </View>
                )}
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>
              Only workspace administrators and managers can activate time tracking stations.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  content: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: 20,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#1f2937',
    marginTop: 16,
  },
  subtitle: {
    fontSize: 16,
    color: '#6b7280',
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 22,
  },
  form: {
    marginBottom: 32,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#1f2937',
  },
  passwordToggle: {
    padding: 4,
  },
  loginButton: {
    backgroundColor: '#2563eb',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    borderRadius: 12,
    marginTop: 8,
  },
  loginButtonDisabled: {
    backgroundColor: '#9ca3af',
  },
  loginButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 8,
  },
  footer: {
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 28,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#d1d5db',
  },
  dividerText: {
    marginHorizontal: 10,
    color: '#9ca3af',
    fontSize: 14,
    fontWeight: '500',
  },
  ssoIconsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 20,
    gap: 16,
  },
  socialIconButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'transparent',
    borderWidth: 1.5,
    borderColor: '#e5e7eb',
  },
  svgContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  googleLogoText: {
    fontSize: 32,
    fontWeight: '700',
    color: '#4285F4',
  },
  microsoftLogoGrid: {
    width: 36,
    height: 36,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 3,
  },
  msLogo: {
    width: '48%',
    height: '48%',
    borderRadius: 2,
  },
  ssoButton: {
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginTop: 12,
    borderWidth: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },
  googleButton: {
    backgroundColor: '#fff',
    borderColor: '#e5e7eb',
  },
  microsoftButton: {
    backgroundColor: '#fff',
    borderColor: '#e5e7eb',
  },
  ssoButtonText: {
    color: '#1f2937',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default AdminLoginScreen;
