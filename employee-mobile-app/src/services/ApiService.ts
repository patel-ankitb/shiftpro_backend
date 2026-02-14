import axios, { AxiosInstance } from 'axios';
import * as SecureStore from 'expo-secure-store';
import { User, Employee, Shift, TimeEntry, LeaveRequest } from '../types';
import Constants from "expo-constants";

const API_URL =  "https://shiftpro.com.au";

class ApiService {
  private api: AxiosInstance;
  private sessionCookie: string | null = null;

  constructor() {
    this.api = axios.create({
      baseURL: API_URL,
      headers: {
        'Content-Type': 'application/json',
      },
      withCredentials: true,
    });

    this.api.interceptors.request.use(
      async (config) => {
  try {
    const storedUser = await SecureStore.getItemAsync('user');

let parsedUser = null;

if (storedUser) {
  try {
    parsedUser = JSON.parse(storedUser); // convert JSON string → object
  } catch (e) {
    console.log("❌ Failed to parse storedUser:", e);
  }
}

if (parsedUser) {
  config.headers = {
    ...(config.headers || {}),
    'user-id': parsedUser.id,
  };
}

const token = await SecureStore.getItemAsync('auth_token');
if (token) {
  config.headers = {
    ...(config.headers || {}),
    Authorization: `Bearer ${token}`,
  }; // Use type assertion if needed manually or let TS infer
  (config.headers as any)['Authorization'] = `Bearer ${token}`;
}

  } catch (e) {
    // ignore if storage fails
  }
  return config;
});

    // this.api.interceptors.response.use(
    //   (response) => {
    //     const setCookie = response.headers['set-cookie'];
    //     if (setCookie) {
    //       this.sessionCookie = setCookie[0];
    //     }
    //     return response;
    //   },
    //   (error) => Promise.reject(error)
    // );
  }

  async login(email: string, password: string): Promise<User> {
    const response = await this.api.post('/api/auth/login', { username: email, password });
    if (response.data.user) {
      await SecureStore.setItemAsync('user', JSON.stringify(response.data.user));
      // Standard login might not return token yet if I didn't update /api/auth/login
      // But for SSO routes:
      return response.data.user;
    }
    throw new Error('Login failed');
  }

  // Unified SSO login (token is the App JWT from backend)
  async loginWithSSO(token: string): Promise<User> {
      await SecureStore.setItemAsync('auth_token', token);
      
      // We need to get the user details now. 
      // Assuming /api/auth/me or similar exists or we parse from token.
      // But looking at routes, /api/auth/login returns the user.
      // We can create a helper to fetch current user, OR just decode if we trust it, BUT better to fetch fresh data.
      // Let's assume we can fetch user profile. 
      // I don't see a clear "get current user" route in the limited view, but /api/auth/google/callback finds the user.
      // Let's add a `getCurrentUser` method if missing or search for one.
      
      // For now, I'll rely on the fact that I usually need the user object.
      // I'll try to fetch it. If no route, I might need to add one.
      // Existing routes had /api/user? No.
      // Let's check if there is a way to get "me".
      // Line 571 has /api/auth/google. 
      
      // If I cannot fetch the user easily, I might have to rely on the token ONLY for auth, 
      // but the app needs the `User` object for context.
      // FIX: I will add a simple /api/auth/me endpoint to server/routes.ts locally to support this perfectly.
      
      const response = await this.api.get('/api/auth/me');
      const user = response.data.user;
      
      await SecureStore.setItemAsync('user', JSON.stringify(user));
      return user;
  }

  async loginWithGoogle(token: string): Promise<User> {
     return this.loginWithSSO(token);
  }

  async loginWithMicrosoft(token: string): Promise<User> {
     return this.loginWithSSO(token);
  }

  async logout(): Promise<void> {
    await this.api.post('/api/auth/logout');
    await SecureStore.deleteItemAsync('user');
    await SecureStore.deleteItemAsync('auth_token');
    this.sessionCookie = null;
  }

  async getCurrentUser(): Promise<User | null> {
    try {
      const response = await this.api.get('/api/auth/me');
      return response.data;
    } catch (error) {
      return null;
    }
  }

  async getStoredUser(): Promise<User | null> {
    try {
      const userStr = await SecureStore.getItemAsync('user');
      return userStr ? JSON.parse(userStr) : null;
    } catch {
      return null;
    }
  }

  async getEmployeeProfile(userId: number): Promise<Employee | null> {
    try {
      const response = await this.api.get(`/api/employees/profile`);
      return response.data;
    } catch (error) {
      console.error('Failed to get employee profile:', error);
      return null;
    }
  }

  async getSettings(category?: string): Promise<any[]> {
    try {
      const response = await this.api.get('/api/settings', {
        params: { category }
      });
      return response.data;
    } catch (error) {
      console.error('Failed to get settings:', error);
      return [];
    }
  }

async getShifts(params?: {
  startDate?: string;
  endDate?: string;
  employeeId?: number;
}): Promise<Shift[]> {


  try {
    const response = await this.api.get('/api/shifts', {
      params: {
        employeeId: params?.employeeId
      }
    });

    return response.data;
  } catch (error) {
    console.error('Failed to get shifts:', error);
    return [];
  }
}

  async getTimeEntries(params?: {
    employeeId?: number;
    startDate?: string;
    endDate?: string;
  }): Promise<TimeEntry[]> {
    try {
      const response = await this.api.get('/api/time-entries', { params });
      return response.data;
    } catch (error) {
      console.error('Failed to get time entries:', error);
      return [];
    }
  }

  async getLeaveRequests(params?: {
    employeeId?: number;
    status?: string;
  }): Promise<LeaveRequest[]> {
    try {
      const response = await this.api.get('/api/leave-requests', { params });
      return response.data;
    } catch (error) {
      console.error('Failed to get leave requests:', error);
      return [];
    }
  }

  async createLeaveRequest(data: {
    startDate: string;
    endDate: string;
    leaveType: string;
    reason?: string;
  }): Promise<LeaveRequest> {
    const response = await this.api.post('/api/leave-requests', data);
    return response.data;
  }

  async getLeaveBalance(employeeId: number, workplaceId: number): Promise<{
    holiday: number;
    sick: number;
  }> {
    try {
      const response = await this.api.get(`/api/leave-count`,{
      params: {
        // startDate: params?.startDate ?? "",
        // endDate: params?.endDate ?? "",
        workplaceId,
       employeeId
      }
    });
      return { holiday: response.data[0].totalAnnualAllowance, sick: response.data[0].totalSickAllowance };
    } catch (error) {
      console.error('Failed to get leave balance:', error);
      return { holiday: 0, sick: 0 };
    }
  }

  async clockIn(data: {
    employeeId: number;
    workplaceId: number;
    clockIn: string;
    shiftId?: number;
    notes?: string;
    clockInLatitude?: number;
    clockInLongitude?: number;
  }): Promise<TimeEntry> {
    const response = await this.api.post('/api/time-entries', {
      ...data,
      clockInLatitude: data.clockInLatitude ?? data.latitude,
      clockInLongitude: data.clockInLongitude ?? data.longitude,
      status: 'active',
      clockInMethod: 'mobile',
    });
    return response.data;
  }

  async clockOut(id: number, data: {
    clockOut: string;
    notes?: string;
    breakMinutes?: number;
    clockOutLatitude?: number;
    clockOutLongitude?: number;
  }): Promise<TimeEntry> {
    const response = await this.api.put(`/api/time-entries/${id}`, {
      ...data,
      clockOutLatitude: data.clockOutLatitude ?? data.latitude,
      clockOutLongitude: data.clockOutLongitude ?? data.longitude,
      status: 'completed',
      clockOutMethod: 'mobile',
    });
    return response.data;
  }

  async breakStart(id: number): Promise<TimeEntry> {
    const response = await this.api.post(`/api/time-entries/${id}/break-in`);
    return response.data;
  }

  async breakEnd(id: number): Promise<TimeEntry> {
    const response = await this.api.post(`/api/time-entries/${id}/break-out`);
    return response.data;
  }
}

export default new ApiService();
