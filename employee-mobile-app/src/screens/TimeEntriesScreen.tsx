import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  ActivityIndicator,
  TouchableOpacity,
  Dimensions,
  Alert,
  Modal,
  Pressable,
  Linking,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { LinearGradient } from 'expo-linear-gradient';
import { MaterialCommunityIcons, Ionicons, MaterialIcons, FontAwesome5 } from "@expo/vector-icons";
import * as Location from 'expo-location';
import moment from 'moment-timezone';
import { startOfMonth, endOfMonth, format } from 'date-fns';
import { useAuth } from '../contexts/AuthContext';
import ApiService from '../services/ApiService';
import { TimeEntry } from '../types';

const { width } = Dimensions.get('window');

export default function TimeEntriesScreen() {
  const { user, employee } = useAuth();
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(new Date());
  const [activeEntry, setActiveEntry] = useState<TimeEntry | null>(null);
  const [processing, setProcessing] = useState(false);
  const [showLocationModal, setShowLocationModal] = useState(false);
  const [pendingCoords, setPendingCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [pendingAction, setPendingAction] = useState<'in' | 'out' | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<TimeEntry | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [isClockEnabled, setIsClockEnabled] = useState(true);

  const tz = (user && ((user as any).workPlaceTz)) || moment.tz.guess();

  const loadSettings = async () => {
    try {
      const settings = await ApiService.getSettings('scheduling');
      const clockSetting = settings.find(s => s.settingKey === 'allow_web_clock_in_out');
      if (clockSetting) {
        setIsClockEnabled(clockSetting.settingValue === true || clockSetting.settingValue === 'true');
      }
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  const loadTimeEntries = async () => {
    if (!employee && user?.role === 'employee') return;

    setLoading(true);
    try {
      const monthStart = startOfMonth(selectedMonth);
      const monthEnd = endOfMonth(selectedMonth);

      const params: any = {
        startDate: moment(monthStart).format('YYYY-MM-DD'),
        endDate: moment(monthEnd).format('YYYY-MM-DD'),
      };

      if (user?.role === 'employee' && employee) {
        params.employeeId = employee.id;
      }

      const entries = await ApiService.getTimeEntries(params);

      // Sort by clockIn descending
      const sortedEntries = entries.sort(
        (a: TimeEntry, b: TimeEntry) =>
          moment(b.clockIn).valueOf() - moment(a.clockIn).valueOf()
      );

      setTimeEntries(sortedEntries);

      // Check for active entry (clockOut is null AND from today) for the logged-in employee only
      const today = moment().tz(tz).format('YYYY-MM-DD');
      const active = sortedEntries.find(e => 
        !e.clockOut && 
        (employee ? e.employeeId === employee.id : false) &&
        moment.tz(e.clockIn, tz).format('YYYY-MM-DD') === today
      );
      setActiveEntry(active || null);
    } catch (error) {
      console.error('Failed to load time entries:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSettings();
    loadTimeEntries();
  }, [selectedMonth]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadSettings(), loadTimeEntries()]);
    setRefreshing(false);
  }, [selectedMonth]);

  const getLocationCoordinates = async () => {
    try {
      let { status, canAskAgain } = await Location.getForegroundPermissionsAsync();

      if (status !== 'granted') {
        if (canAskAgain) {
          const result = await Location.requestForegroundPermissionsAsync();
          status = result.status;
        }

        if (status !== 'granted') {
          Alert.alert(
            'Permission Required',
            'Location access is required to verify your clock-in. Please enable it in Settings.',
            [
              { text: 'Cancel', style: 'cancel' },
              { text: 'Open Settings', onPress: () => Linking.openSettings() }
            ]
          );
          return null;
        }
      }

      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      return {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };
    } catch (error) {
      console.error('Error getting location:', error);
      Alert.alert('Error', 'Could not determine your location. Please check your GPS settings.');
      return null;
    }
  };

  const handleClockIn = async () => {
    if (!employee || !user?.workplaceId) return;

    setProcessing(true);
    try {
      const coords = await getLocationCoordinates();
      if (!coords) {
        setProcessing(false);
        return;
      }

      setPendingCoords(coords);
      setPendingAction('in');
      setShowLocationModal(true);
    } catch (error) {
      console.error('Clock in failed:', error);
      Alert.alert('Error', 'Failed to get location. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const handleClockOut = async () => {
    if (!activeEntry) return;

    setProcessing(true);
    try {
      const coords = await getLocationCoordinates();
      if (!coords) {
        setProcessing(false);
        return;
      }

      setPendingCoords(coords);
      setPendingAction('out');
      setShowLocationModal(true);
    } catch (error) {
      console.error('Clock out failed:', error);
      Alert.alert('Error', 'Failed to get location. Please try again.');
    } finally {
      setProcessing(false);
    }
  };

  const confirmClockAction = async () => {
    if (!pendingCoords || !pendingAction) return;

    setProcessing(true);
    setShowLocationModal(false);

    try {
      if (pendingAction === 'in') {
        const newEntry = await ApiService.clockIn({
          employeeId: employee!.id,
          workplaceId: user!.workplaceId,
          clockIn: new Date().toISOString(),
          clockInLatitude: pendingCoords.latitude,
          clockInLongitude: pendingCoords.longitude,
        });
        setActiveEntry(newEntry);
        Alert.alert('Success', 'Clocked in successfully');
      } else {
        await ApiService.clockOut(activeEntry!.id, {
          clockOut: new Date().toISOString(),
          clockOutLatitude: pendingCoords.latitude,
          clockOutLongitude: pendingCoords.longitude,
        });
        setActiveEntry(null);
        Alert.alert('Success', 'Clocked out successfully');
      }
      loadTimeEntries();
    } catch (error) {
      console.error('Clock action failed:', error);
      Alert.alert('Error', 'Failed to process request. Please try again.');
    } finally {
      setProcessing(false);
      setPendingCoords(null);
      setPendingAction(null);
    }
  };

  const calculateHours = (entry: TimeEntry) => {
    if (!entry.clockOut) return 'In Progress';

    const startMs = moment.tz(entry.clockIn, tz).valueOf();
    const endMs = moment.tz(entry.clockOut, tz).valueOf();
    const diffHours = (endMs - startMs) / (1000 * 60 * 60);
    const workedHours = diffHours - (entry.breakMinutes || 0) / 60;

    if (!isFinite(workedHours) || workedHours < 0) return '0.00 hrs';
    return `${workedHours.toFixed(2)} hrs`;
  };

  const totalHours = useMemo(() => {
    // Only calculate total hours for the logged-in employee
    const myEntries = employee ? timeEntries.filter(e => e.employeeId === employee.id) : [];
    return myEntries.reduce((acc, entry) => {
      if (!entry.clockOut) return acc;
      const startMs = moment.tz(entry.clockIn, tz).valueOf();
      const endMs = moment.tz(entry.clockOut, tz).valueOf();
      const diffHours = (endMs - startMs) / (1000 * 60 * 60);
      const workedHours = diffHours - (entry.breakMinutes || 0) / 60;
      return acc + (isFinite(workedHours) && workedHours > 0 ? workedHours : 0);
    }, 0);
  }, [timeEntries, tz, employee?.id]);



  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#3b82f6', '#2563eb', '#1d4ed8']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.header}
      >
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.title}>Time Entries</Text>
            <Text style={styles.subtitle}>
              {moment(selectedMonth).tz(tz).format('dddd, MMM D')}
            </Text>
          </View>
          <View style={styles.headerIconContainer}>
            <Text style={styles.headerIcon}>⏱️</Text>
          </View>
        </View>
      </LinearGradient>

      {/* CLOCK IN / STATUS CARD (Styled like Upcoming Shift) */}
      {isClockEnabled && (
        <View style={styles.upcomingWrapper}>
          <View style={styles.upcomingCard}>
            {activeEntry ? (
              <View style={styles.upcomingContent}>
                <View style={styles.upcomingHeader}>
                  <Text style={styles.upcomingLabel}>Current Status</Text>
                  <View style={[styles.upcomingBadge, { backgroundColor: '#dbeafe' }]}>
                    <Text style={[styles.upcomingBadgeText, { color: '#1e40af' }]}>CLOCKED IN</Text>
                  </View>
                </View>

                <Text style={styles.upcomingDate}>
                  Since {moment.tz(activeEntry.clockIn, tz).format('h:mm A')}
                </Text>

                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={[styles.clockBtnSmall, { backgroundColor: '#ef4444', flex: 1 }]}
                    onPress={handleClockOut}
                    disabled={processing}
                  >
                    {processing ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <Text style={styles.clockBtnSmallText}>Clock Out</Text>
                    )}
                  </TouchableOpacity>

                  <View style={styles.totalHoursBlock}>
                    <Text style={styles.totalHoursLabel}>MONTH TOTAL</Text>
                    <Text style={styles.totalHoursValue}>{totalHours.toFixed(2)} hrs</Text>
                  </View>
                </View>
              </View>
            ) : (
              <View style={styles.upcomingContent}>
                <View style={styles.upcomingHeader}>
                  <Text style={styles.upcomingLabel}>Current Status</Text>
                  <View style={[styles.upcomingBadge, { backgroundColor: '#f3f4f6' }]}>
                    <Text style={[styles.upcomingBadgeText, { color: '#6b7280' }]}>OFF DUTY</Text>
                  </View>
                </View>

                <Text style={styles.upcomingDate}>
                  Ready to work?
                </Text>

                <View style={styles.actionRow}>
                  <TouchableOpacity
                    style={[styles.clockBtnSmall, { backgroundColor: '#22c55e', flex: 1 }]}
                    onPress={handleClockIn}
                    disabled={processing}
                  >
                    {processing ? (
                      <ActivityIndicator color="#fff" size="small" />
                    ) : (
                      <Text style={styles.clockBtnSmallText}>Clock In</Text>
                    )}
                  </TouchableOpacity>

                  <View style={styles.totalHoursBlock}>
                    <Text style={styles.totalHoursLabel}>MONTH TOTAL</Text>
                    <Text style={styles.totalHoursValue}>{totalHours.toFixed(2)} hrs</Text>
                  </View>
                </View>
              </View>
            )}


          </View>
        </View>
      )}

      <ScrollView
        style={styles.content}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#2563eb" />
        }
      >
        <Text style={styles.sectionTitle}>Recent History</Text>

        {loading && !refreshing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2563eb" />
            <Text style={styles.loadingText}>Fetching entries...</Text>
          </View>
        ) : timeEntries.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="calendar-blank" size={64} color="#d1d5db" />
            <Text style={styles.emptyText}>No time entries for this period</Text>
          </View>
        ) : (
          timeEntries.map((entry) => (
            <TouchableOpacity
              key={entry.id}
              activeOpacity={0.7}
              onPress={() => {
                setSelectedEntry(entry);
                setShowDetailModal(true);
              }}
            >
              <View style={styles.entryCard}>
                <View style={styles.entryHeader}>
                  <View style={styles.dateContainer}>
                    <Text style={styles.entryDate}>
                      {moment.tz(entry.clockIn, tz).format('ddd, MMM D')}
                    </Text>
                    {user?.role !== 'employee' && entry.employee && (
                      <Text style={[styles.entryYear, { color: '#3b82f6', fontWeight: 'bold' }]}>
                        {entry.employee.firstName} {entry.employee.lastName}
                      </Text>
                    )}
                    <Text style={styles.entryYear}>
                      {moment.tz(entry.clockIn, tz).format('YYYY')}
                    </Text>
                  </View>
                  <View style={styles.badgeRow}>
                    {entry.isApproved && (
                      <View style={styles.approvedBadge}>
                        <Ionicons name="checkmark-circle" size={12} color="#065f46" style={{ marginRight: 4 }} />
                        <Text style={styles.approvedText}>Approved</Text>
                      </View>
                    )}
                    {!entry.clockOut && (
                      <View style={[styles.approvedBadge, { backgroundColor: '#dbeafe' }]}>
                        <View style={styles.pulseDot} />
                        <Text style={[styles.approvedText, { color: '#1e40af' }]}>Live</Text>
                      </View>
                    )}
                  </View>
                </View>

                <View style={styles.entryDetails}>
                  <View style={styles.timeInfo}>
                    <View style={styles.timeBlock}>
                      <Text style={styles.timeLabel}>CHECK IN</Text>
                      <Text style={styles.timeValue}>
                        {moment.tz(entry.clockIn, tz).format('h:mm A')}
                      </Text>
                    </View>
                    <Ionicons name="arrow-forward" size={16} color="#9ca3af" />
                    <View style={styles.timeBlock}>
                      <Text style={styles.timeLabel}>CHECK OUT</Text>
                      <Text style={styles.timeValue}>
                        {entry.clockOut
                          ? moment.tz(entry.clockOut, tz).format('h:mm A')
                          : '-- : --'}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.extraInfo}>
                    <View style={styles.infoRow}>
                      <MaterialCommunityIcons name="coffee-outline" size={14} color="#6b7280" />
                      <Text style={styles.infoLabel}>Break:</Text>
                      <Text style={styles.infoValue}>{entry.breakMinutes || 0} min</Text>
                    </View>
                    <View style={styles.totalBlock}>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        {(entry.clockInLatitude || entry.clockOutLatitude || (entry.latitude && entry.longitude)) && (
                          <MaterialCommunityIcons
                            name="map-marker-radius"
                            size={18}
                            color="#3b82f6"
                            style={{ marginRight: 8 }}
                          />
                        )}
                        <View>
                          <Text style={styles.totalHoursLabel}>WORKED</Text>
                          <Text style={styles.totalHoursValue}>{calculateHours(entry)}</Text>
                        </View>
                      </View>
                    </View>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      <Modal
        visible={showLocationModal}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setShowLocationModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Confirm Your Location</Text>
              <TouchableOpacity onPress={() => setShowLocationModal(false)}>
                <Ionicons name="close" size={24} color="#64748b" />
              </TouchableOpacity>
            </View>

            <View style={styles.mapContainer}>
              {pendingCoords && (
                <MapView
                  style={styles.map}
                  initialRegion={{
                    latitude: pendingCoords.latitude,
                    longitude: pendingCoords.longitude,
                    latitudeDelta: 0.005,
                    longitudeDelta: 0.005,
                  }}
                  showsUserLocation={true}
                >
                  <Marker
                    coordinate={{
                      latitude: pendingCoords.latitude,
                      longitude: pendingCoords.longitude,
                    }}
                    title="Your Location"
                  />
                </MapView>
              )}
            </View>

            <View style={styles.modalFooter}>
              <Text style={styles.locationHelpText}>
                Please confirm your current location is correctly shown on the map.
              </Text>
              <TouchableOpacity
                style={[
                  styles.confirmBtn,
                  pendingAction === 'in' ? styles.confirmIn : styles.confirmOut
                ]}
                onPress={confirmClockAction}
                disabled={processing}
              >
                {processing ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.confirmBtnText}>
                    {pendingAction === 'in' ? 'Confirm Clock In' : 'Confirm Clock Out'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal
        visible={showDetailModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowDetailModal(false)}
      >
        <View style={styles.sheetContainer}>
          <View

            style={styles.sheetHeader}
          >
            <TouchableOpacity
              onPress={() => setShowDetailModal(false)}
              style={styles.backBtn}
              hitSlop={20}
            >
              <Ionicons name="chevron-back" size={28} color="#fff" />
            </TouchableOpacity>
            <Text style={[styles.sheetHeaderTitle, { color: '#fff' }]}>Time Entry Details</Text>
            <View style={{ width: 28 }} />
          </View>

          <ScrollView contentContainerStyle={styles.sheetContent}>
            {selectedEntry && (
              <>
                {/* 1. HERO SECTION */}
                <View style={styles.heroContainer}>
                  <View style={styles.heroAvatar}>
                    <Text style={styles.heroAvatarText}>
                      {selectedEntry.employee?.firstName?.charAt(0)}
                      {selectedEntry.employee?.lastName?.charAt(0)}
                    </Text>
                  </View>
                  <Text style={styles.heroName}>
                    {selectedEntry.employee?.firstName} {selectedEntry.employee?.lastName}
                  </Text>
                  <View style={[
                    styles.heroBadge,
                    {
                      backgroundColor: selectedEntry.isApproved ? "#ecfdf5" : (!selectedEntry.clockOut ? "#eff6ff" : "#fffbeb"),
                      borderColor: selectedEntry.isApproved ? "#a7f3d0" : (!selectedEntry.clockOut ? "#bfdbfe" : "#fde68a")
                    }
                  ]}>
                    <Text style={[
                      styles.heroBadgeText,
                      { color: selectedEntry.isApproved ? "#059669" : (!selectedEntry.clockOut ? "#3b82f6" : "#d97706") }
                    ]}>
                      {!selectedEntry.clockOut
                        ? "Live Shift"
                        : (selectedEntry.isApproved ? "Approved" : "Pending Approval")}
                    </Text>
                  </View>
                </View>

                {/* 2. STATS GRID */}
                <View style={styles.statsGrid}>
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>DATE</Text>
                    <Text style={styles.statValue}>
                      {moment.tz(selectedEntry.clockIn, tz).format("MMM D")}
                    </Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>WORKED</Text>
                    <Text style={styles.statValue}>
                      {calculateHours(selectedEntry)}
                    </Text>
                  </View>
                  <View style={styles.statDivider} />
                  <View style={styles.statItem}>
                    <Text style={styles.statLabel}>STATUS</Text>
                    <Text style={[styles.statValue, { color: selectedEntry.clockOut ? "#10b981" : "#3b82f6" }]}>
                      {selectedEntry.clockOut ? "Completed" : "In Progress"}
                    </Text>
                  </View>
                </View>

                {/* 3. VISUAL TIMELINE */}
                <Text style={styles.sectionHeader}>Timeline</Text>
                <View style={styles.timelineContainer}>

                  {/* Start */}
                  <View style={styles.timelineItem}>
                    <View style={styles.timelineLeft}>
                      <Text style={styles.timelineTime}>
                        {moment.tz(selectedEntry.clockIn, tz).format("h:mm A")}
                      </Text>
                    </View>
                    <View style={styles.timelineCenter}>
                      <View style={styles.timelineDotStart} />
                      <View style={styles.timelineLine} />
                    </View>
                    <View style={styles.timelineRight}>
                      <Text style={styles.timelineTitle}>Shift Start</Text>
                      <Text style={styles.timelineSubtitle}>
                        Clock In {selectedEntry.clockInMethod ? `• via ${selectedEntry.clockInMethod === 'mobile' ? 'Mobile App' : (selectedEntry.clockInMethod === 'browser' ? 'Browser' : selectedEntry.clockInMethod.toUpperCase())}` : ''}
                      </Text>
                    </View>
                  </View>

                  {/* Break (if exists) */}
                  {(selectedEntry.breakMinutes || 0) > 0 && (
                    <View style={styles.timelineItem}>
                      <View style={styles.timelineLeft}>
                        <Text style={styles.timelineTimeReq}>{selectedEntry.breakMinutes}m</Text>
                      </View>
                      <View style={styles.timelineCenter}>
                        <View style={styles.timelineIconContainer}>
                          <Text style={styles.timelineIcon}>☕</Text>
                        </View>
                        <View style={styles.timelineLine} />
                      </View>
                      <View style={styles.timelineRight}>
                        <Text style={styles.timelineTitle}>Break</Text>
                        <Text style={styles.timelineSubtitle}>Total break duration</Text>
                      </View>
                    </View>
                  )}

                  {/* End */}
                  <View style={styles.timelineItem}>
                    <View style={styles.timelineLeft}>
                      <Text style={styles.timelineTime}>
                        {selectedEntry.clockOut
                          ? moment.tz(selectedEntry.clockOut, tz).format("h:mm A")
                          : "..."}
                      </Text>
                    </View>
                    <View style={styles.timelineCenter}>
                      <View style={[
                        styles.timelineDotEnd,
                        !selectedEntry.clockOut && { backgroundColor: "#e5e7eb", borderColor: "#f3f4f6" }
                      ]} />
                    </View>
                    <View style={styles.timelineRight}>
                      <Text style={styles.timelineTitle}>Shift End</Text>
                      <Text style={styles.timelineSubtitle}>
                        {selectedEntry.clockOut
                          ? `Clock Out ${selectedEntry.clockOutMethod ? `• via ${selectedEntry.clockOutMethod === 'mobile' ? 'Mobile App' : (selectedEntry.clockOutMethod === 'browser' ? 'Browser' : selectedEntry.clockOutMethod.toUpperCase())}` : ''}`
                          : "In Progress"}
                      </Text>
                    </View>
                  </View>
                </View>

                {/* 5. LOCATION */}
                {(selectedEntry.clockInLatitude || selectedEntry.clockOutLatitude || (selectedEntry.latitude && selectedEntry.longitude)) && (
                  <View>
                    <Text style={styles.sectionHeader}>Locations</Text>

                    {/* Clock In Location */}
                    {(selectedEntry.clockInLatitude || selectedEntry.latitude) && (
                      <View style={{ marginBottom: 16 }}>
                        <Text style={styles.locationSubHeader}>Clock In Location</Text>
                        <View style={styles.locationCard}>
                          <MapView
                            style={styles.locationMap}
                            initialRegion={{
                              latitude: parseFloat((selectedEntry.clockInLatitude || selectedEntry.latitude) as any),
                              longitude: parseFloat((selectedEntry.clockInLongitude || selectedEntry.longitude) as any),
                              latitudeDelta: 0.005,
                              longitudeDelta: 0.005,
                            }}
                            scrollEnabled={false}
                            zoomEnabled={false}
                          >
                            <Marker
                              coordinate={{
                                latitude: parseFloat((selectedEntry.clockInLatitude || selectedEntry.latitude) as any),
                                longitude: parseFloat((selectedEntry.clockInLongitude || selectedEntry.longitude) as any),
                              }}
                              pinColor="#22c55e"
                            />
                          </MapView>
                        </View>
                      </View>
                    )}

                    {/* Clock Out Location */}
                    {selectedEntry.clockOutLatitude && (
                      <View style={{ marginBottom: 16 }}>
                        <Text style={styles.locationSubHeader}>Clock Out Location</Text>
                        <View style={styles.locationCard}>
                          <MapView
                            style={styles.locationMap}
                            initialRegion={{
                              latitude: parseFloat(selectedEntry.clockOutLatitude as any),
                              longitude: parseFloat(selectedEntry.clockOutLongitude as any),
                              latitudeDelta: 0.005,
                              longitudeDelta: 0.005,
                            }}
                            scrollEnabled={false}
                            zoomEnabled={false}
                          >
                            <Marker
                              coordinate={{
                                latitude: parseFloat(selectedEntry.clockOutLatitude as any),
                                longitude: parseFloat(selectedEntry.clockOutLongitude as any),
                              }}
                              pinColor="#ef4444"
                            />
                          </MapView>
                        </View>
                      </View>
                    )}
                  </View>
                )}

                {/* 4. NOTES */}
                {selectedEntry.notes && (
                  <View style={styles.notesContainer}>
                    <Text style={styles.sectionHeader}>Notes</Text>
                    <View style={styles.noteCard}>
                      <Text style={styles.noteCardText}>{selectedEntry.notes}</Text>
                    </View>
                  </View>
                )}

                <View style={{ height: 40 }} />
              </>
            )}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
  },
  // Header Styles (Updated)
  header: {
    height: 180,
    justifyContent: "flex-start",
    paddingTop: 60,
    paddingHorizontal: 24,
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  headerContent: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  title: {
    fontSize: 28,
    fontWeight: "800",
    color: "#fff",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: "rgba(255,255,255,0.8)",
    marginTop: 4,
    fontWeight: "500",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  headerIconContainer: {
    backgroundColor: "rgba(255,255,255,0.2)",
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.3)",
  },
  headerIcon: {
    fontSize: 20,
  },

  // Status Card (Like Upcoming Shift)
  upcomingWrapper: {
    marginTop: -50,
    paddingHorizontal: 16,
    zIndex: 10,
    marginBottom: 16,
  },
  upcomingCard: {
    backgroundColor: "#ffffff",
    borderRadius: 24,
    padding: 20,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    // Removed shadow as requested
  },
  upcomingContent: {
    width: '100%',
  },
  upcomingHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  upcomingLabel: {
    fontSize: 12,
    color: "#a3a3a3",
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  upcomingBadge: {
    backgroundColor: "#eff6ff",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  upcomingBadgeText: {
    fontSize: 12,
    fontWeight: "700",
    color: "#3b82f6",
  },
  upcomingDate: {
    fontSize: 20,
    fontWeight: "700",
    color: "#1a1a1a",
    marginBottom: 16,
  },
  clockBtnSmall: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  clockBtnSmallText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 14,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  totalHoursBlock: {
    alignItems: 'flex-end',
    marginLeft: 16,
  },
  totalHoursLabel: {
    fontSize: 10,
    color: '#9ca3af',
    fontWeight: '700',
    marginBottom: 2,
    letterSpacing: 0.5,
  },
  totalHoursValue: {
    fontSize: 16,
    fontWeight: '800',
    color: '#3b82f6',
  },




  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
    marginTop: 8,
    marginBottom: 16,
  },
  loadingContainer: {
    padding: 60,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 12,
    color: '#64748b',
    fontSize: 14,
  },
  emptyState: {
    padding: 60,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#94a3b8',
    marginTop: 16,
    textAlign: 'center',
  },
  entryCard: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#f1f5f9',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  dateContainer: {
    flex: 1,
  },
  entryDate: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1e293b',
  },
  entryYear: {
    fontSize: 13,
    color: '#94a3b8',
    fontWeight: '500',
    marginTop: 2,
  },
  badgeRow: {
    flexDirection: 'row',
  },
  approvedBadge: {
    backgroundColor: '#ecfdf5',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  approvedText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#065f46',
    textTransform: 'uppercase',
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2563eb',
    marginRight: 6,
  },
  entryDetails: {
    marginTop: 0,
  },
  timeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#f8fafc',
    borderRadius: 16,
    padding: 12,
  },
  timeBlock: {
    alignItems: 'center',
    flex: 1,
  },
  timeLabel: {
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: '800',
    marginBottom: 4,
  },
  timeValue: {
    fontSize: 15,
    fontWeight: '700',
    color: '#334155',
  },
  divider: {
    height: 1,
    backgroundColor: '#f1f5f9',
    marginVertical: 16,
  },
  extraInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 13,
    color: '#64748b',
    marginLeft: 6,
  },
  infoValue: {
    fontSize: 13,
    fontWeight: '600',
    color: '#1e293b',
    marginLeft: 4,
  },
  totalBlock: {
    alignItems: 'flex-end',
  },
  totalHoursLabel: {
    fontSize: 10,
    color: '#94a3b8',
    fontWeight: '700',
  },
  totalHoursValue: {
    fontSize: 18,
    fontWeight: '800',
    color: '#2563eb',
  },
  // Location Modal Styles (Restored)
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 32,
    borderTopRightRadius: 32,
    paddingBottom: 40,
    maxHeight: '85%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 24,
    borderBottomWidth: 1,
    borderBottomColor: '#f1f5f9',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1e293b',
  },
  mapContainer: {
    height: 300,
    width: '100%',
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  modalFooter: {
    padding: 24,
  },
  locationHelpText: {
    fontSize: 14,
    color: '#64748b',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  confirmBtn: {
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  confirmIn: {
    backgroundColor: '#22c55e',
  },
  confirmOut: {
    backgroundColor: '#ef4444',
  },
  confirmBtnText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '700',
  },

  // Sheet / Detail Styles (Copied & Adapted from ScheduleScreen)
  sheetContainer: {
    flex: 1,
    backgroundColor: '#fff',
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 20,
    paddingHorizontal: 16,
    paddingBottom: 16,
    // borderBottomWidth: 1,
    borderBottomColor: "#3b82f6",
    backgroundColor: "#3b82f6",
  },
  sheetHeaderTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: "#ffffff",
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  backIcon: {
    fontSize: 22,
    color: "#3b82f6",
    fontWeight: "600",
    marginTop: -8,
  },
  backText: {
    fontSize: 16,
    color: "#3b82f6",
    fontWeight: "600",
  },
  sheetContent: {
    paddingBottom: 100,
  },

  // Hero Section
  heroContainer: {
    alignItems: "center",
    paddingVertical: 24,
    borderBottomWidth: 1,
    borderBottomColor: "#f3f4f6",
  },
  heroAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "#3b82f6",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    shadowColor: "#3b82f6",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 6,
  },
  heroAvatarText: {
    fontSize: 32,
    fontWeight: "700",
    color: "#ffffff",
  },
  heroName: {
    fontSize: 22,
    fontWeight: "700",
    color: "#1f2937",
    marginBottom: 8,
    textAlign: "center",
  },
  heroBadge: {
    backgroundColor: "#eff6ff",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "#bfdbfe",
  },
  heroBadgeText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#3b82f6",
  },

  // Stats Grid
  statsGrid: {
    flexDirection: "row",
    marginHorizontal: 20,
    marginTop: 20,
    backgroundColor: "#f9fafb",
    borderRadius: 16,
    padding: 16,
    justifyContent: "space-between",
    alignItems: "center",
  },
  statItem: {
    alignItems: "center",
    flex: 1,
  },
  statDivider: {
    width: 1,
    height: 30,
    backgroundColor: "#e5e7eb",
  },
  statLabel: {
    fontSize: 11,
    color: "#9ca3af",
    fontWeight: "600",
    textTransform: "uppercase",
    marginBottom: 4,
    letterSpacing: 0.5,
  },
  statValue: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1f2937",
  },

  // Timeline
  sectionHeader: {
    fontSize: 18,
    fontWeight: "700",
    color: "#1f2937",
    marginLeft: 20,
    marginTop: 32,
    marginBottom: 16,
  },
  timelineContainer: {
    paddingHorizontal: 20,
  },
  timelineItem: {
    flexDirection: "row",
    minHeight: 60,
  },
  timelineLeft: {
    width: 70,
    alignItems: "flex-end",
    paddingRight: 16,
    paddingTop: 2,
  },
  timelineTime: {
    fontSize: 15,
    fontWeight: "700",
    color: "#1f2937",
  },
  timelineTimeReq: {
    fontSize: 13,
    fontWeight: "600",
    color: "#6b7280",
    marginTop: 8,
  },
  timelineCenter: {
    width: 30,
    alignItems: "center",
  },
  timelineDotStart: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#10b981",
    borderWidth: 3,
    borderColor: "#d1fae5",
    zIndex: 2,
  },
  timelineDotEnd: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#ef4444",
    borderWidth: 3,
    borderColor: "#fee2e2",
    zIndex: 2,
  },
  timelineIconContainer: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#f3f4f6",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
  },
  timelineIcon: {
    fontSize: 14,
  },
  timelineLine: {
    flex: 1,
    width: 2,
    backgroundColor: "#e5e7eb",
    position: 'absolute',
    top: 14,
    bottom: -14,
    left: 14,
    zIndex: 1,
  },
  timelineRight: {
    flex: 1,
    paddingLeft: 4,
    paddingBottom: 24,
    paddingTop: 0,
  },
  timelineTitle: {
    fontSize: 15,
    fontWeight: "600",
    color: "#374151",
    marginBottom: 2,
  },
  timelineSubtitle: {
    fontSize: 13,
    color: "#9ca3af",
  },

  // Notes
  notesContainer: {
    marginHorizontal: 20,
  },
  noteCard: {
    backgroundColor: "#fffbeb",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#fde68a",
  },
  noteCardText: {
    fontSize: 15,
    color: "#92400e",
    lineHeight: 22,
  },

  // Location Section Styles
  locationCard: {
    height: 180,
    marginHorizontal: 20,
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#e5e7eb",
    backgroundColor: "#f9fafb",
  },
  locationSubHeader: {
    fontSize: 14,
    fontWeight: "600",
    color: "#64748b",
    marginTop: 12,
    marginLeft: 20,
    marginBottom: 8,
  },
  locationMap: {
    ...StyleSheet.absoluteFillObject,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
});
