import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useToast } from './ToastContext';
import { authApi, type AuthUser, ApiError } from '../api/client';

interface AuthContextType {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isStaff: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<boolean>;
  applyAuthenticatedSession: (authenticatedUser: AuthUser, welcomeTitle?: string) => void;
  logout: () => Promise<void>;
  checkSession: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { info, success, error: toastError } = useToast();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Check current session from backend on app startup
  useEffect(() => {
    let isMounted = true;
    authApi
      .getMe()
      .then((data) => {
        if (isMounted && data?.user) {
          setUser(data.user);
        }
      })
      .catch(() => {
        if (isMounted) setUser(null);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const checkSession = useCallback(async () => {
    try {
      const data = await authApi.getMe();
      if (data?.user) {
        setUser(data.user);
      }
    } catch {
      setUser(null);
    }
  }, []);

  const applyAuthenticatedSession = useCallback(
    (authenticatedUser: AuthUser, welcomeTitle = 'Signed In Successfully') => {
      setUser(authenticatedUser);
      success(
        welcomeTitle,
        `Welcome, ${authenticatedUser.name}!`
      );
    },
    [success]
  );

  const login = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      try {
        const data = await authApi.login({ email, password });
        setUser(data.user);
        success(
          'Signed In Successfully',
          `Welcome back, ${data.user.name} (${data.user.role})!`
        );
        return true;
      } catch (err) {
        const message =
          err instanceof ApiError ? err.message : 'Login failed. Please check credentials.';
        toastError('Authentication Failed', message);
        return false;
      }
    },
    [success, toastError]
  );

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Ignore network errors on logout
    } finally {
      setUser(null);
      info('Signed Out', 'Your session has ended securely.');
    }
  }, [info]);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isAdmin: user?.role === 'ADMIN',
        isStaff: user?.role === 'ADMIN' || user?.role === 'CASHIER',
        isLoading,
        login,
        applyAuthenticatedSession,
        logout,
        checkSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
