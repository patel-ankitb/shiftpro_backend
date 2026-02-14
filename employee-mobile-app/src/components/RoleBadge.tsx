import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface RoleBadgeProps {
  role: 'super_admin' | 'workspace_admin' | 'manager' | 'employee';
}

export default function RoleBadge({ role }: RoleBadgeProps) {
  const getRoleDisplay = () => {
    switch (role) {
      case 'super_admin':
        return { label: 'Super Admin', color: '#dc2626' };
      case 'workspace_admin':
        return { label: 'Admin', color: '#ea580c' };
      case 'manager':
        return { label: 'Manager', color: '#2563eb' };
      default:
        return { label: 'Employee', color: '#059669' };
    }
  };

  const { label, color } = getRoleDisplay();

  return (
    <View style={[styles.badge, { backgroundColor: color }]}>
      <Text style={styles.text}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  text: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'uppercase',
  },
});
