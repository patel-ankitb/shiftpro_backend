import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';

import ApiService, { TimeEntry } from '../services/ApiService';

const HistoryScreen: React.FC = () => {
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPeriod, setSelectedPeriod] = useState<'today' | 'week' | 'month'>('today');

  useEffect(() => {
    loadTimeEntries();
  }, [selectedPeriod]);

  useFocusEffect(
    React.useCallback(() => {
      loadTimeEntries();
    }, [selectedPeriod])
  );

  const loadTimeEntries = async () => {
    setLoading(true);
    try {
      // Ensure employee ID is loaded from storage
      await ApiService.ensureEmployeeIdLoaded();
      
      // Wait for authentication check to complete
      const isAuthenticated = await ApiService.isEmployeeAuthenticated();
      if (!isAuthenticated) {
        setTimeEntries([]);
        setLoading(false);
        return;
      }

      const employeeId = ApiService.getCurrentEmployeeId();
      if (!employeeId) {
        setTimeEntries([]);
        setLoading(false);
        return;
      }

      const entries = await ApiService.getTimeEntriesHistory(employeeId);
      
      // Filter based on selected period
      const now = new Date();
      const filteredEntries = entries.filter(entry => {
        const entryDate = new Date(entry.clockIn);
        
        switch (selectedPeriod) {
          case 'today':
            return entryDate.toDateString() === now.toDateString();
          case 'week':
            const weekStart = new Date(now);
            weekStart.setDate(now.getDate() - now.getDay());
            weekStart.setHours(0, 0, 0, 0);
            return entryDate >= weekStart;
          case 'month':
            const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
            return entryDate >= monthStart;
          default:
            return true;
        }
      });

      setTimeEntries(filteredEntries.sort((a, b) => 
        new Date(b.clockIn).getTime() - new Date(a.clockIn).getTime()
      ));
    } catch (error) {
      console.error('Error loading time entries:', error);
      setTimeEntries([]);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadTimeEntries();
    setRefreshing(false);
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString([], { 
      hour: '2-digit', 
      minute: '2-digit' 
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString([], { 
        month: 'short', 
        day: 'numeric',
        weekday: 'short'
      });
    }
  };

  const calculateHours = (entry: TimeEntry) => {
    if (!entry.clockOut) return 'In Progress';
    
    const clockIn = new Date(entry.clockIn);
    const clockOut = new Date(entry.clockOut);
    const diffMs = clockOut.getTime() - clockIn.getTime();
    
    // Subtract break time if any
    let breakMs = 0;
    if (entry.breakStart && entry.breakEnd) {
      const breakStart = new Date(entry.breakStart);
      const breakEnd = new Date(entry.breakEnd);
      breakMs = breakEnd.getTime() - breakStart.getTime();
    }
    
    const workMs = diffMs - breakMs;
    const hours = Math.floor(workMs / (1000 * 60 * 60));
    const minutes = Math.floor((workMs % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h ${minutes}m`;
  };

  const getTotalHours = () => {
    const total = timeEntries.reduce((sum, entry) => {
      if (!entry.clockOut) return sum;
      
      const clockIn = new Date(entry.clockIn);
      const clockOut = new Date(entry.clockOut);
      let diffMs = clockOut.getTime() - clockIn.getTime();
      
      // Subtract break time
      if (entry.breakStart && entry.breakEnd) {
        const breakStart = new Date(entry.breakStart);
        const breakEnd = new Date(entry.breakEnd);
        diffMs -= (breakEnd.getTime() - breakStart.getTime());
      }
      
      return sum + diffMs;
    }, 0);
    
    const hours = Math.floor(total / (1000 * 60 * 60));
    const minutes = Math.floor((total % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h ${minutes}m`;
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Loading time history...</Text>
        </View>
      </SafeAreaView>
    );
  }

  // This check is now handled by the loadTimeEntries function with proper async loading
  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#2563eb" />
          <Text style={styles.loadingText}>Loading time history...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (timeEntries.length === 0 && !loading) {
    // Check if it's because user is not authenticated or just no entries
    const employeeId = ApiService.getCurrentEmployeeId();
    if (!employeeId) {
      return (
        <SafeAreaView style={styles.container}>
          <View style={styles.notAuthenticatedContainer}>
            <Ionicons name="person-circle-outline" size={64} color="#9ca3af" />
            <Text style={styles.notAuthenticatedText}>Please authenticate on the Clock tab first</Text>
          </View>
        </SafeAreaView>
      );
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerContainer}>
        <Text style={styles.headerTitle}>Time History</Text>
        <View style={styles.periodSelector}>
          {(['today', 'week', 'month'] as const).map((period) => (
            <TouchableOpacity
              key={period}
              style={[
                styles.periodButton,
                selectedPeriod === period && styles.periodButtonActive
              ]}
              onPress={() => setSelectedPeriod(period)}
            >
              <Text style={[
                styles.periodButtonText,
                selectedPeriod === period && styles.periodButtonTextActive
              ]}>
                {period.charAt(0).toUpperCase() + period.slice(1)}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.summaryContainer}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryValue}>{getTotalHours()}</Text>
          <Text style={styles.summaryLabel}>Total Hours</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryValue}>{timeEntries.length}</Text>
          <Text style={styles.summaryLabel}>Sessions</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {timeEntries.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="time-outline" size={64} color="#9ca3af" />
            <Text style={styles.emptyTitle}>No time entries</Text>
            <Text style={styles.emptySubtitle}>
              Time entries will appear here once you start clocking in
            </Text>
          </View>
        ) : (
          timeEntries.map((entry, index) => (
            <View key={entry.id} style={styles.entryCard}>
              <View style={styles.entryHeader}>
                <Text style={styles.entryDate}>{formatDate(entry.clockIn)}</Text>
                <View style={styles.entryStatus}>
                  {entry.clockOut ? (
                    <View style={styles.statusBadge}>
                      <Text style={styles.statusText}>Completed</Text>
                    </View>
                  ) : (
                    <View style={[styles.statusBadge, styles.statusBadgeActive]}>
                      <Text style={[styles.statusText, styles.statusTextActive]}>In Progress</Text>
                    </View>
                  )}
                </View>
              </View>

              <View style={styles.entryDetails}>
                <View style={styles.timeRow}>
                  <View style={styles.timeInfo}>
                    <Ionicons name="play" size={16} color="#10b981" />
                    <Text style={styles.timeLabel}>Clock In</Text>
                    <Text style={styles.timeValue}>{formatTime(entry.clockIn)}</Text>
                  </View>
                  {entry.clockOut && (
                    <View style={styles.timeInfo}>
                      <Ionicons name="stop" size={16} color="#ef4444" />
                      <Text style={styles.timeLabel}>Clock Out</Text>
                      <Text style={styles.timeValue}>{formatTime(entry.clockOut)}</Text>
                    </View>
                  )}
                </View>

                {entry.breakStart && (
                  <View style={styles.breakInfo}>
                    <Ionicons name="cafe" size={14} color="#f59e0b" />
                    <Text style={styles.breakText}>
                      Break: {formatTime(entry.breakStart)}
                      {entry.breakEnd ? ` - ${formatTime(entry.breakEnd)}` : ' (In Progress)'}
                    </Text>
                  </View>
                )}

                <View style={styles.entryFooter}>
                  <View style={styles.deviceInfo}>
                    <Ionicons name="phone-portrait" size={14} color="#6b7280" />
                    <Text style={styles.deviceText}>{entry.device || 'Unknown Device'}</Text>
                  </View>
                  <Text style={styles.totalHours}>{calculateHours(entry)}</Text>
                </View>
              </View>
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8fafc',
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
    backgroundColor: '#ffffff',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 16,
  },
  periodSelector: {
    flexDirection: 'row',
    backgroundColor: '#f3f4f6',
    borderRadius: 8,
    padding: 4,
  },
  periodButton: {
    flex: 1,
    paddingVertical: 8,
    alignItems: 'center',
    borderRadius: 6,
  },
  periodButtonActive: {
    backgroundColor: '#2563eb',
  },
  periodButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6b7280',
  },
  periodButtonTextActive: {
    color: '#ffffff',
  },
  summaryContainer: {
    flexDirection: 'row',
    padding: 20,
    gap: 16,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1f2937',
    marginBottom: 4,
  },
  summaryLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  scrollContainer: {
    flex: 1,
    paddingHorizontal: 20,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6b7280',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#9ca3af',
    textAlign: 'center',
    paddingHorizontal: 40,
    lineHeight: 20,
  },
  entryCard: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  entryDate: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1f2937',
  },
  entryStatus: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    backgroundColor: '#f3f4f6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusBadgeActive: {
    backgroundColor: '#dbeafe',
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6b7280',
  },
  statusTextActive: {
    color: '#2563eb',
  },
  entryDetails: {
    padding: 16,
    paddingTop: 8,
  },
  timeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  timeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timeLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  timeValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1f2937',
  },
  breakInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
    paddingVertical: 4,
  },
  breakText: {
    fontSize: 12,
    color: '#92400e',
  },
  entryFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#f3f4f6',
  },
  deviceInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  deviceText: {
    fontSize: 12,
    color: '#6b7280',
  },
  totalHours: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#2563eb',
  },
});

export default HistoryScreen;