import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';

import { api } from '../api';
import type { AuthResponse, User } from '../types';

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const handleUnauthorized = () => setUser(null);
    window.addEventListener('auth:unauthorized', handleUnauthorized);

    api<User>('/auth/me')
      .then((data) => {
        if (active) setUser(data);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      window.removeEventListener('auth:unauthorized', handleUnauthorized);
    };
  }, []);

  const authenticate = async (path: string, body: unknown) => {
    const response = await api<AuthResponse>(path, { method: 'POST', body });
    setUser(response.user);
  };

  const login = async (email: string, password: string) => {
    await authenticate('/auth/login', { email, password });
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    await authenticate('/auth/change-password', {
      current_password: currentPassword,
      new_password: newPassword,
    });
  };

  const logout = useCallback(async () => {
    await api<null>('/auth/logout', { method: 'POST' }).catch(() => null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, changePassword, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
