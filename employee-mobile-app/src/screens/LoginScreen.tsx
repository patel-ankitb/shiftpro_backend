import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Svg, Path } from 'react-native-svg';
import { useAuth } from '../contexts/AuthContext';
import { startGoogleSSO, startMicrosoftSSO } from '../lib/auth/sso';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [ssoLoading, setSsoLoading] = useState<'google' | 'microsoft' | null>(null);
  const { login, loginWithGoogle, loginWithMicrosoft } = useAuth();

  const handleLogin = async () => {
    if (!email || !password) {
      Alert.alert('Error', 'Please enter both email and password');
      return;
    }

    setIsLoading(true);
    try {
      await login(email, password);
    } catch (error: any) {
      console.log('Login error:', error);
      Alert.alert('Login Failed', error.response?.data?.error || 'Invalid credentials');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSSO = async () => {
    setSsoLoading('google');
    try {
      const token = await startGoogleSSO();
      if (token) {
        await loginWithGoogle(token);
      } else {
        Alert.alert('Login Cancelled', 'Google sign-in was cancelled');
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
        await loginWithMicrosoft(token);
      } else {
        Alert.alert('Login Cancelled', 'Microsoft sign-in was cancelled');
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
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      style={styles.container}
    >
      <View style={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>ShiftPro</Text>
          <Text style={styles.subtitle}>Employee App</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Username</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your username"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              editable={!isLoading && !ssoLoading}
              testID="input-email"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.label}>Password</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              editable={!isLoading && !ssoLoading}
              testID="input-password"
            />
          </View>

          <TouchableOpacity
            style={[styles.button, (isLoading || ssoLoading) && styles.buttonDisabled]}
            onPress={handleLogin}
            disabled={isLoading || !!ssoLoading}
            testID="button-login"
          >
            {isLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText}>Sign In</Text>
            )}
          </TouchableOpacity>

          <View style={styles.dividerContainer}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>or sign in with</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.ssoIconsContainer}>
            <TouchableOpacity
              style={[styles.socialIconButton, (isLoading || ssoLoading === 'google') && styles.buttonDisabled]}
              onPress={handleGoogleSSO}
              disabled={isLoading || !!ssoLoading}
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
              style={[styles.socialIconButton, (isLoading || ssoLoading === 'microsoft') && styles.buttonDisabled]}
              onPress={handleMicrosoftSSO}
              disabled={isLoading || !!ssoLoading}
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

        <Text style={styles.footer}>
          Please contact your administrator if you need help accessing your account.
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  content: {
    flex: 1,
    padding: 24,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    marginBottom: 48,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#2563eb',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    color: '#6b7280',
  },
  form: {
    marginBottom: 24,
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    color:"#6b7280"
  },
  button: {
    backgroundColor: '#2563eb',
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  footer: {
    textAlign: 'center',
    color: '#6b7280',
    fontSize: 14,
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
});
