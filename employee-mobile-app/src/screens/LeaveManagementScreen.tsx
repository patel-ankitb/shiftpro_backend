import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import moment from 'moment-timezone';
import { useAuth } from '../contexts/AuthContext';
import ApiService from '../services/ApiService';
import { LeaveRequest } from '../types';

export default function LeaveManagementScreen() {
  const { user } = useAuth();
  const [leaveRequests, setLeaveRequests] = useState<LeaveRequest[]>([]);
  const [leaveBalance, setLeaveBalance] = useState({ holiday: 0, sick: 0 });
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    leaveType: 'annual',
    startDate: moment().format('YYYY-MM-DD'),
    endDate: moment().format('YYYY-MM-DD'),
    reason: '',
  });


  const tz =
    (user && ((user as any).workPlaceTz || (user as any).timeZone || (user as any).tz)) ||
    moment.tz.guess();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    if (!user) return;

    setLoading(true);
    try {
      await Promise.all([
        loadLeaveRequests(),
        loadLeaveBalance(),
      ]);
    } finally {
      setLoading(false);
    }
  };

  const loadLeaveRequests = async () => {
    if (!user) return;
    try {
      const requests = await ApiService.getLeaveRequests({
        employeeId: user.employeeId,
      });

      setLeaveRequests(
        requests.sort(
          (a: LeaveRequest, b: LeaveRequest) =>
            moment(b.createdAt).valueOf() - moment(a.createdAt).valueOf()
        )
      );
    } catch (error) {
      console.error('Failed to load leave requests:', error);
    }
  };

  const loadLeaveBalance = async () => {
    if (!user) return;
    try {
      const balance = await ApiService.getLeaveBalance( user.employeeId,  user.workplaceId );
    
      setLeaveBalance(balance);
    } catch (error) {
      console.error('Failed to load leave balance:', error);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  }, []);

  const handleSubmitRequest = async () => {
    if (!formData.startDate || !formData.endDate) {
      Alert.alert('Error', 'Please select start and end dates');
      return;
    }
    
    if (
      !moment.tz(formData.startDate, 'YYYY-MM-DD', true, tz).isValid() ||
      !moment.tz(formData.endDate, 'YYYY-MM-DD', true, tz).isValid()
    ) {
      Alert.alert('Error', 'Dates must be in YYYY-MM-DD format');
      return;
    }

    setSubmitting(true);
    try {
      // build ISO timestamps in the configured timezone, then convert to UTC ISO strings
      const startIso = moment
        .tz(formData.startDate, 'YYYY-MM-DD', tz)
        .startOf('day')
        .toISOString(); // e.g. "2025-11-18T00:00:00.000Z" (UTC)
      const endIso = moment
        .tz(formData.endDate, 'YYYY-MM-DD', tz)
        .endOf('day')
        .toISOString(); // e.g. "2025-11-18T23:59:59.999Z" (UTC)

      const payload = {
        employeeId: user?.employeeId,
        startDate: startIso,
        endDate: endIso,
        leaveType: formData.leaveType,
        reason: formData.reason,
        status: 'pending',
      };

      await ApiService.createLeaveRequest(payload);

      Alert.alert('Success', 'Leave request submitted successfully');
      setModalVisible(false);
      setFormData({
        leaveType: 'annual',
        startDate: moment().format('YYYY-MM-DD'),
        endDate: moment().format('YYYY-MM-DD'),
        reason: '',
      });
      await loadData();
    } catch (error: any) {
      Alert.alert('Error', error.response?.data?.error || 'Failed to submit leave request');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'approved':
        return '#10b981';
      case 'rejected':
        return '#ef4444';
      default:
        return '#f59e0b';
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Leave Management</Text>
        <View style={styles.balanceContainer}>
          <View style={styles.balanceCard}>
            <Text style={styles.balanceLabel}>Annual Leave</Text>
            <Text style={styles.balanceValue}>{leaveBalance.holiday} days</Text>
          </View>
          <View style={styles.balanceCard}>
            <Text style={styles.balanceLabel}>Sick Leave</Text>
            <Text style={styles.balanceValue}>{leaveBalance.sick} days</Text>
          </View>
        </View>
      </View>

      <TouchableOpacity
        style={styles.addButton}
        onPress={() => setModalVisible(true)}
        testID="button-request-leave"
      >
        <Text style={styles.addButtonText}>+ Request Leave</Text>
      </TouchableOpacity>

      <ScrollView
        style={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {loading && !refreshing ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#2563eb" />
          </View>
        ) : leaveRequests.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>No leave requests yet</Text>
          </View>
        ) : (
          leaveRequests.map((request) => (
            <View key={request.id} style={styles.requestCard} testID={`leave-request-${request.id}`}>
              <View style={styles.requestHeader}>
                <Text style={styles.requestType}>
                  {request.leaveType.charAt(0).toUpperCase() + request.leaveType.slice(1)} Leave
                </Text>
                <View
                  style={[
                    styles.statusBadge,
                    { backgroundColor: getStatusColor(request.status) },
                  ]}
                >
                  <Text style={styles.statusText}>
                    {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                  </Text>
                </View>
              </View>

              <View style={styles.dateRow}>
                <Text style={styles.dateLabel}>From:</Text>
                <Text style={styles.dateValue}>
                  {moment.tz(request.startDate, tz).format('MMM D, YYYY')}
                </Text>
              </View>
              <View style={styles.dateRow}>
                <Text style={styles.dateLabel}>To:</Text>
                <Text style={styles.dateValue}>
                  {moment.tz(request.endDate, tz).format('MMM D, YYYY')}
                </Text>
              </View>

              {request.reason && (
                <Text style={styles.reason}>Reason: {request.reason}</Text>
              )}

              <Text style={styles.submittedDate}>
                Submitted: {moment.tz(request.createdAt, tz).format('MMM D, YYYY')}
              </Text>
            </View>
          ))
        )}
      </ScrollView>

      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Request Leave</Text>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Leave Type</Text>
              <View style={styles.leaveTypeContainer}>
                {['annual', 'sick', 'personal'].map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.leaveTypeButton,
                      formData.leaveType === type && styles.leaveTypeButtonActive,
                    ]}
                    onPress={() => setFormData({ ...formData, leaveType: type })}
                    testID={`select-leave-type-${type}`}
                  >
                    <Text
                      style={[
                        styles.leaveTypeText,
                        formData.leaveType === type && styles.leaveTypeTextActive,
                      ]}
                    >
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Start Date</Text>
              <TextInput
                style={styles.input}
                value={formData.startDate}
                onChangeText={(text) => setFormData({ ...formData, startDate: text })}
                placeholder="YYYY-MM-DD"
                testID="input-start-date"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>End Date</Text>
              <TextInput
                style={styles.input}
                value={formData.endDate}
                onChangeText={(text) => setFormData({ ...formData, endDate: text })}
                placeholder="YYYY-MM-DD"
                testID="input-end-date"
              />
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Reason (Optional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                value={formData.reason}
                onChangeText={(text) => setFormData({ ...formData, reason: text })}
                placeholder="Enter reason for leave request"
                multiline
                numberOfLines={4}
                testID="input-reason"
              />
            </View>

            <View style={styles.modalButtons}>
              <TouchableOpacity
                style={styles.cancelButton}
                onPress={() => setModalVisible(false)}
                testID="button-cancel"
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.submitButton}
                onPress={handleSubmitRequest}
                disabled={submitting}
                testID="button-submit-leave"
              >
                {submitting ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.submitButtonText}>Submit</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    padding: 20,
    backgroundColor: '#2563eb',
    paddingTop: 60,
    justifyContent: "flex-start",
    borderBottomLeftRadius: 32,
    borderBottomRightRadius: 32,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  balanceContainer: {
    flexDirection: 'row',
    gap: 12,
  },
  balanceCard: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: 8,
    padding: 12,
  },
  balanceLabel: {
    fontSize: 12,
    color: '#dbeafe',
  },
  balanceValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginTop: 4,
  },
  addButton: {
    backgroundColor: '#2563eb',
    margin: 16,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
    paddingHorizontal: 16,
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyState: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#9ca3af',
  },
  requestCard: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  requestHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  requestType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
  },
  dateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  dateLabel: {
    fontSize: 14,
    color: '#6b7280',
  },
  dateValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#111827',
  },
  reason: {
    fontSize: 14,
    color: '#6b7280',
    marginTop: 8,
    fontStyle: 'italic',
  },
  submittedDate: {
    fontSize: 12,
    color: '#9ca3af',
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 24,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
    marginBottom: 20,
  },
  formGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  leaveTypeContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  leaveTypeButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
    alignItems: 'center',
  },
  leaveTypeButtonActive: {
    backgroundColor: '#2563eb',
    borderColor: '#2563eb',
  },
  leaveTypeText: {
    fontSize: 14,
    color: '#6b7280',
  },
  leaveTypeTextActive: {
    color: '#fff',
    fontWeight: '600',
  },
  input: {
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#d1d5db',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  modalButtons: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#d1d5db',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    color: '#374151',
    fontWeight: '600',
  },
  submitButton: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    backgroundColor: '#2563eb',
    alignItems: 'center',
  },
  submitButtonText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
});
