import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { User } from '../types';
import {
  getMeApi,
  loginApi,
  logoutApi,
  registerApi,
  type LoginPayload,
  type RegisterPayload,
} from '../api/auth.api';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string | null;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<boolean>;
  register: (payload: RegisterPayload) => Promise<boolean>;
  logout: () => Promise<void>;
  setUserData: (updatedUser: User) => void;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadUser() {
      try {
        const res = await getMeApi();
        if (res.success && res.data?.user) {
          setUser(res.data.user);
        } else {
          setUser(null);
        }
      } catch {
        setUser(null);
      } finally {
        setLoading(false);
      }
    }

    loadUser();
  }, []);

  const clearError = useCallback(() => setError(null), []);
  const setUserData = useCallback((updatedUser: User) => setUser(updatedUser), []);

  const login = useCallback(async (payload: LoginPayload): Promise<boolean> => {
    setError(null);
    setLoading(true);
    try {
      const res = await loginApi(payload);
      if (res.success && res.data?.user) {
        setUser(res.data.user);
        return true;
      } else {
        setError(res.error?.message || 'Login failed. Please check your credentials.');
        return false;
      }
    } catch (err: any) {
      setError(err.message || 'Network error occurred during login.');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<boolean> => {
    setError(null);
    setLoading(true);
    try {
      const res = await registerApi(payload);
      if (res.success && res.data?.user) {
        setUser(res.data.user);
        return true;
      } else {
        setError(res.error?.message || 'Registration failed.');
        return false;
      }
    } catch (err: any) {
      setError(err.message || 'Network error occurred during registration.');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setLoading(true);
    try {
      await logoutApi();
    } finally {
      setUser(null);
      setLoading(false);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        error,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        setUserData,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
