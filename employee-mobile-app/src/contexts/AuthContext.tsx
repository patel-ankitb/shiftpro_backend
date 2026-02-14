import React, { createContext, useState, useContext, useEffect } from 'react';
import { User, Employee } from '../types';
import ApiService from '../services/ApiService';

interface AuthContextType {
  user: User | null;
  employee: Employee | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: (token: string) => Promise<void>;
  loginWithMicrosoft: (token: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStoredUser();
  }, []);

  const loadStoredUser = async () => {
    try {
      const storedUser = await ApiService.getStoredUser();
      if (storedUser) {
        setUser(storedUser);
        await loadEmployeeProfile(storedUser.id);
      }
    } catch (error) {
      console.error('Failed to load stored user:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadEmployeeProfile = async (userId: number) => {
    try {
      const employeeProfile = await ApiService.getEmployeeProfile(userId);
      if (employeeProfile) {
        setEmployee(employeeProfile);
      }
    } catch (error) {
      console.error('Failed to load employee profile:', error);
    }
  };

  const login = async (email: string, password: string) => {
    try {
      const loggedInUser = await ApiService.login(email, password);
      setUser(loggedInUser);
      await loadEmployeeProfile(loggedInUser.id);
    } catch (error) {
      throw error;
    }
  };

  const loginWithGoogle = async (token: string) => {
    try {
      const loggedInUser = await ApiService.loginWithGoogle(token);
      setUser(loggedInUser);
      await loadEmployeeProfile(loggedInUser.id);
    } catch (error) {
      throw error;
    }
  };

  const loginWithMicrosoft = async (token: string) => {
    try {
      const loggedInUser = await ApiService.loginWithMicrosoft(token);
      setUser(loggedInUser);
      await loadEmployeeProfile(loggedInUser.id);
    } catch (error) {
      throw error;
    }
  };

  const logout = async () => {
    try {
      await ApiService.logout();
      setUser(null);
      setEmployee(null);
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const refreshUser = async () => {
    try {
      const currentUser = await ApiService.getCurrentUser();
      if (currentUser) {
        setUser(currentUser);
        await loadEmployeeProfile(currentUser.id);
      }
    } catch (error) {
      console.error('Failed to refresh user:', error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, employee, loading, login, loginWithGoogle, loginWithMicrosoft, logout, refreshUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
