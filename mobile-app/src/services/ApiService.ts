import AsyncStorage from '@react-native-async-storage/async-storage';
import axios, { AxiosResponse } from 'axios';

// Base URL for your API - update this to match your server
// const BASE_URL = 'http://localhost:5000'; // For development
const BASE_URL = 'https://7aee2cce-7a94-440e-9105-900e6bd66e76-00-b9b135atxabk.picard.replit.dev'; // For production

export interface Employee {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  position: string;
  department: string;
  profilePhoto?: string;
  clockInPin?: string;
  authMethods: string[];
  workplaceId: number;
}

export interface TimeEntry {
  id: number;
  employeeId: number;
  clockIn: string;
  clockOut?: string;
  breakStart?: string;
  breakEnd?: string;
  totalHours?: number;
  device?: string;
  authMethod?: string;
  workplaceId: number;
}

export interface FaceRecognitionData {
  faceData: string; // Base64 encoded face data
  confidence: number;
}

class ApiService {
  private baseURL: string;
  private employeeId: number | null = null;

  constructor() {
    this.baseURL = BASE_URL;
    this.loadStoredEmployeeId();
  }

  private async loadStoredEmployeeId() {
    try {
      const stored = await AsyncStorage.getItem('employeeId');
      if (stored) {
        this.employeeId = parseInt(stored, 10);
      }
    } catch (error) {
      console.error('Error loading stored employee ID:', error);
    }
  }

  async ensureEmployeeIdLoaded(): Promise<void> {
    if (this.employeeId === null) {
      await this.loadStoredEmployeeId();
    }
  }

  async setEmployeeId(id: number) {
    this.employeeId = id;
    await AsyncStorage.setItem('employeeId', id.toString());
  }

  async clearEmployeeId() {
    this.employeeId = null;
    await AsyncStorage.removeItem('employeeId');
  }

  // Employee lookup by PIN
  async lookupEmployeeByPin(pin: string): Promise<Employee> {
    try {
      const response: AxiosResponse<Employee> = await axios.post(
        `${this.baseURL}/api/employees/lookup-by-pin`,
        { pin }
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.error || 'Employee not found');
      }
      throw new Error('Network error - please check your connection');
    }
  }

  // Employee lookup by face recognition
  async lookupEmployeeByFace(faceData: FaceRecognitionData): Promise<Employee> {
    try {
      const response: AxiosResponse<Employee> = await axios.post(
        `${this.baseURL}/api/employees/lookup-by-face`,
        faceData
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.error || 'Face not recognized');
      }
      throw new Error('Network error - please check your connection');
    }
  }

  // Clock in
  async clockIn(employeeId: number, authMethod: string = 'pin'): Promise<TimeEntry> {
    try {
      const response: AxiosResponse<TimeEntry> = await axios.post(
        `${this.baseURL}/api/time-entries/clock-in`,
        { 
          employeeId, 
          device: 'mobile_app',
          authMethod 
        }
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.error || 'Clock in failed');
      }
      throw new Error('Network error - please check your connection');
    }
  }

  // Clock out
  async clockOut(employeeId: number, authMethod: string = 'pin'): Promise<TimeEntry> {
    try {
      const response: AxiosResponse<TimeEntry> = await axios.post(
        `${this.baseURL}/api/time-entries/clock-out`,
        { 
          employeeId, 
          device: 'mobile_app',
          authMethod 
        }
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.error || 'Clock out failed');
      }
      throw new Error('Network error - please check your connection');
    }
  }

  // Break start
  async breakStart(employeeId: number, authMethod: string = 'pin'): Promise<TimeEntry> {
    try {
      const response: AxiosResponse<TimeEntry> = await axios.post(
        `${this.baseURL}/api/time-entries/break-start`,
        { 
          employeeId, 
          device: 'mobile_app',
          authMethod 
        }
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.error || 'Break start failed');
      }
      throw new Error('Network error - please check your connection');
    }
  }

  // Break end
  async breakEnd(employeeId: number, authMethod: string = 'pin'): Promise<TimeEntry> {
    try {
      const response: AxiosResponse<TimeEntry> = await axios.post(
        `${this.baseURL}/api/time-entries/break-end`,
        { 
          employeeId, 
          device: 'mobile_app',
          authMethod 
        }
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.error || 'Break end failed');
      }
      throw new Error('Network error - please check your connection');
    }
  }

  // Get active time entries
  async getActiveTimeEntries(): Promise<TimeEntry[]> {
    try {
      const response: AxiosResponse<TimeEntry[]> = await axios.get(
        `${this.baseURL}/api/time-entries/active`
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.error || 'Failed to fetch active entries');
      }
      throw new Error('Network error - please check your connection');
    }
  }

  // Get time entries history for employee
  async getTimeEntriesHistory(employeeId: number, date?: string): Promise<TimeEntry[]> {
    try {
      const params = date ? { employeeId, date } : { employeeId };
      const response: AxiosResponse<TimeEntry[]> = await axios.get(
        `${this.baseURL}/api/time-entries`,
        { params }
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.error || 'Failed to fetch time entries');
      }
      throw new Error('Network error - please check your connection');
    }
  }

  // Get employee profile
  async getEmployeeProfile(employeeId: number): Promise<Employee> {
    try {
      const response: AxiosResponse<Employee> = await axios.get(
        `${this.baseURL}/api/employees/${employeeId}`
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.error || 'Failed to fetch employee profile');
      }
      throw new Error('Network error - please check your connection');
    }
  }

  // Update employee profile
  async updateEmployeeProfile(employeeId: number, data: Partial<Employee>): Promise<Employee> {
    try {
      const response: AxiosResponse<Employee> = await axios.put(
        `${this.baseURL}/api/employees/${employeeId}`,
        data
      );
      return response.data;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.error || 'Failed to update profile');
      }
      throw new Error('Network error - please check your connection');
    }
  }

  // Register face data for employee
  async registerFaceData(employeeId: number, faceData: FaceRecognitionData): Promise<boolean> {
    try {
      const response = await axios.post(
        `${this.baseURL}/api/employees/${employeeId}/register-face`,
        faceData
      );
      return response.data.success;
    } catch (error) {
      if (axios.isAxiosError(error) && error.response) {
        throw new Error(error.response.data.error || 'Failed to register face data');
      }
      throw new Error('Network error - please check your connection');
    }
  }

  getCurrentEmployeeId(): number | null {
    return this.employeeId;
  }

  async isEmployeeAuthenticated(): Promise<boolean> {
    try {
      const stored = await AsyncStorage.getItem('employeeId');
      return stored !== null;
    } catch (error) {
      console.error('Error checking authentication:', error);
      return false;
    }
  }
}

export default new ApiService();