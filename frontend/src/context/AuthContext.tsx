import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { api, clearToken, getToken, saveToken } from '../api';
import type { AuthResponse, User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }

    api<User>('/auth/me')
      .then(setUser)
      .catch(logout)
      .finally(() => setLoading(false));
  }, [logout]);

  const authenticate = async (path: string, body: unknown) => {
    const response = await api<AuthResponse>(path, { method: 'POST', body });
    saveToken(response.access_token);
    setUser(response.user);
  };

  const login = async (email: string, password: string) => {
    await authenticate('/auth/login', { email, password });
  };

  const register = async (name: string, email: string, password: string) => {
    await authenticate('/auth/register', { name, email, password });
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    await authenticate('/auth/change-password', {
      current_password: currentPassword,
      new_password: newPassword,
    });
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, changePassword, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
