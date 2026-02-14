import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SafeAreaView,
  Image,
  Alert,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../../App';
import { useStation } from '../context/StationContext';


const StationActivationScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { isStationActivated } = useStation();

  useEffect(() => {
    if (isStationActivated) {
      navigation.replace('EmployeeClock');
    }
  }, [isStationActivated, navigation]);

  const handleActivateStation = () => {
    navigation.navigate('AdminLogin');
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView 
        style={styles.scrollView} 
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Logo/Icon */}
        <View style={styles.logoContainer}>
          <Ionicons name="time" size={100} color="#2563eb" />
          <Text style={styles.appTitle}>ShiftPro Station</Text>
          <Text style={styles.subtitle}>Time Entries Station</Text>
        </View>

        {/* Status Card */}
        <View style={styles.statusCard}>
          <Ionicons name="power" size={48} color="#6b7280" />
          <Text style={styles.statusTitle}>Station Not Activated</Text>
          <Text style={styles.statusDescription}>
            A workspace admin or manager needs to activate this station before employees can use it for time tracking.
          </Text>
        </View>

        {/* Activation Button */}
        <TouchableOpacity style={styles.activateButton} onPress={handleActivateStation}>
          <Ionicons name="power" size={24} color="#fff" />
          <Text style={styles.activateButtonText}>Activate Station</Text>
        </TouchableOpacity>

        {/* Instructions */}
        <View style={styles.instructionsContainer}>
          <Text style={styles.instructionsTitle}>How to activate:</Text>
          <View style={styles.instructionItem}>
            <Ionicons name="person" size={16} color="#6b7280" />
            <Text style={styles.instructionText}>
              Workspace admin or manager login required
            </Text>
          </View>
          <View style={styles.instructionItem}>
            <Ionicons name="settings" size={16} color="#6b7280" />
            <Text style={styles.instructionText}>
              Configure station settings and location
            </Text>
          </View>
          <View style={styles.instructionItem}>
            <Ionicons name="checkmark-circle" size={16} color="#6b7280" />
            <Text style={styles.instructionText}>
              Ready for employee time tracking
            </Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f9fafb',
  },
  scrollView: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    padding: 20,
    justifyContent: 'center',
    alignItems: 'center',
    minHeight: '100%',
  },
  logoContainer: {
    alignItems: 'center',
    marginBottom: 40,
  },
  appTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#1f2937',
    marginTop: 16,
  },
  subtitle: {
    fontSize: 18,
    color: '#6b7280',
    marginTop: 8,
  },
  statusCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    marginBottom: 32,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
    minWidth: 280,
  },
  statusTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#1f2937',
    marginTop: 16,
    marginBottom: 8,
  },
  statusDescription: {
    fontSize: 14,
    color: '#6b7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  activateButton: {
    backgroundColor: '#2563eb',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 32,
    paddingVertical: 16,
    borderRadius: 12,
    marginBottom: 32,
  },
  activateButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
  },
  instructionsContainer: {
    alignItems: 'flex-start',
    maxWidth: 280,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
    marginBottom: 12,
  },
  instructionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  instructionText: {
    fontSize: 14,
    color: '#6b7280',
    marginLeft: 8,
    flex: 1,
  },
});

export default StationActivationScreen;
