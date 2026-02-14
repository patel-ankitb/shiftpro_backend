import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Replace with your actual backend URL
//const API_BASE_URL = 'https://7aee2cce-7a94-440e-9105-900e6bd66e76-00-b9b135atxabk.picard.replit.dev'; // For development
 const API_BASE_URL = 'https://shiftpro.com.au'; // For production

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface Employee {
  id: number;
  firstName: string;
  lastName: string;
  clockInPin?: string;
  fingerprintData?: string;
  faceIdData?: string;
  workplaceId: number;
}

export interface TimeEntry {
  id: number;
  employeeId: number;
  clockIn: string;
  clockOut?: string;
  breakStart?: string;
  breakEnd?: string;
  status: 'active' | 'on_break' | 'completed';
  clockInMethod?: 'pin' | 'fingerprint' | 'face_id';
  clockOutMethod?: 'pin' | 'fingerprint' | 'face_id';
}

export interface AuthResponse {
  user: {
    id: number;
    username: string;
    role: string;
    workplaceId: number;
  };
  token?: string;
}

class ApiService {
  // Helper method to get or generate device ID
  private async getDeviceId(): Promise<string> {
    try {
      let deviceId = await AsyncStorage.getItem('station_device_id');
      if (!deviceId) {
        deviceId = `station_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        await AsyncStorage.setItem('station_device_id', deviceId);
      }
      return deviceId;
    } catch (error) {
      // Fallback if AsyncStorage fails
      return `station_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }
  }

  // Authentication
  async authenticateAdmin(credentials: LoginCredentials): Promise<AuthResponse> {
    const response = await api.post('/api/auth/login', credentials);
    return response.data;
  }

  // SSO Login using App JWT
  async authenticateAdminWithSSO(token: string): Promise<AuthResponse> {
    await AsyncStorage.setItem('auth_token', token);
    const response = await api.get('/api/auth/me');
    return response.data;
  }

  async authenticateAdminWithGoogle(token: string): Promise<AuthResponse> {
    return this.authenticateAdminWithSSO(token);
  }

  async authenticateAdminWithMicrosoft(token: string): Promise<AuthResponse> {
    return this.authenticateAdminWithSSO(token);
  }

  async getMe(): Promise<any> {
    const response = await api.get('/api/auth/me');
    return response.data;
  }

  async authenticateEmployee(workplaceId: number, credentials: LoginCredentials): Promise<Employee> {
    const response = await api.post('/api/station/employee-auth', {
      ...credentials,
      workplaceId
    });
    return response.data.employee;
  }

  // Employee management
  async getEmployee(employeeId: number): Promise<Employee> {
    const response = await api.get(`/api/employees/${employeeId}`);
    return response.data;
  }

  async updateEmployeePin(employeeId: number, pin: string): Promise<void> {
    await api.post(`/api/station/setup/pin`, { employeeId, pin: pin });
  }

  async updateEmployeeFingerprint(employeeId: number, fingerprintData: string): Promise<void> {
    await api.post(`/api/station/setup/fingerprint`, { employeeId, fingerprintData });
  }

  async updateEmployeeFaceId(employeeId: number, faceIdData: string): Promise<void> {
    await api.post(`/api/station/setup/faceid`, { employeeId, faceIdData });
  }

  // Employee authentication by PIN
  async authenticateByPin(workplaceId: number, pin: string): Promise<Employee> {
    const response = await api.post('/api/station/auth/pin', {
      workplaceId,
      pin
    });
    return response.data.employee;
  }

  // Employee authentication by fingerprint
  async authenticateByFingerprint(workplaceId: number, fingerprintData: string): Promise<Employee> {
    const response = await api.post('/api/station/auth/fingerprint', {
      workplaceId,
      fingerprintData
    });
    return response.data.employee;
  }

  // Employee authentication by face ID
  async authenticateByFaceId(workplaceId: number, faceIdData: string): Promise<Employee> {
    const response = await api.post('/api/station/auth/face-id', {
      workplaceId,
      faceIdData
    });
    return response.data.employee;
  }

  // Time tracking
  async clockIn(employeeId: number, method: 'pin' | 'fingerprint' | 'face_id', workplaceId: number): Promise<TimeEntry> {
    try {
      const deviceId = await this.getDeviceId();

      const response = await api.post('/api/station/clock-in', {
        workplaceId,
        employeeId,
        method,
        deviceId
      });
      return response.data;
    } catch (error: any) {
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('Failed to clock in. Please try again.');
    }
  }

  async clockOut(employeeId: number, method: 'pin' | 'fingerprint' | 'face_id', workplaceId: number): Promise<TimeEntry> {
    try {
      const deviceId = await this.getDeviceId();

      const response = await api.post('/api/station/clock-out', {
        workplaceId,
        employeeId,
        method,
        deviceId
      });
      return response.data;
    } catch (error: any) {
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('Failed to clock out. Please try again.');
    }
  }

  async breakStart(employeeId: number, workplaceId: number): Promise<TimeEntry> {
    try {
      const deviceId = await this.getDeviceId();

      const response = await api.post('/api/station/break-start', {
        workplaceId,
        employeeId,
        deviceId
      });
      return response.data;
    } catch (error: any) {
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('Failed to start break. Please try again.');
    }
  }

  async breakEnd(employeeId: number, workplaceId: number): Promise<TimeEntry> {
    try {
      const deviceId = await this.getDeviceId();

      const response = await api.post('/api/station/break-end', {
        workplaceId,
        employeeId,
        deviceId
      });
      return response.data;
    } catch (error: any) {
      if (axios.isAxiosError(error) && error.response?.data?.error) {
        throw new Error(error.response.data.error);
      }
      throw new Error('Failed to end break. Please try again.');
    }
  }

  // Get current active time entry for employee
  async getCurrentTimeEntry(employeeId: number): Promise<TimeEntry | null> {
    try {
      const response = await api.get(`/api/station/current-entry/${employeeId}`);
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return null;
      }
      throw error;
    }
  }

  // Get recent activity log for station
  async getStationActivityLog(workplaceId: number): Promise<any[]> {
    try {
      const response = await api.get(`/api/station/activity-log/${workplaceId}`);
      return response.data;
    } catch (error) {
      console.error('Failed to fetch activity log:', error);
      return [];
    }
  }
}

export default new ApiService();
