import {
  type ReactNode,
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';
import { jwtDecode } from 'jwt-decode';
import { api } from '../api/client';

interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'editor' | 'viewer';
}

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * Authentication provider
 *
 * Manages JWT token storage, user state, and token refresh
 * Automatically refreshes token 5 minutes before expiry
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load user from token on mount
  useEffect(() => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      try {
        const decoded = jwtDecode<User & { exp: number }>(token);
        // Check if token is expired
        if (decoded.exp * 1000 > Date.now()) {
          setUser({
            id: decoded.id,
            email: decoded.email,
            name: decoded.name,
            role: decoded.role,
          });
        } else {
          localStorage.removeItem('auth_token');
        }
      } catch {
        localStorage.removeItem('auth_token');
      }
    }
    setIsLoading(false);
  }, []);

  // Set up token refresh
  useEffect(() => {
    if (!user) {
      return;
    }

    const token = localStorage.getItem('auth_token');
    if (!token) {
      return;
    }

    let timeout: ReturnType<typeof setTimeout> | undefined;

    try {
      const decoded = jwtDecode<{ exp: number }>(token);
      const expiresIn = decoded.exp * 1000 - Date.now();

      // Refresh token 5 minutes before expiry
      const refreshTime = expiresIn - 5 * 60 * 1000;

      if (refreshTime > 0) {
        timeout = setTimeout(async () => {
          try {
            const response = await api.post<{ token: string }>(
              '/auth/refresh',
            );
            localStorage.setItem('auth_token', response.data.token);
          } catch {
            logout();
          }
        }, refreshTime);
      } else {
        logout();
      }
    } catch {
      // Invalid token format
      logout();
    }

    return () => {
      if (timeout) {
        clearTimeout(timeout);
      }
    };
  }, [user]);

  const login = async (email: string, password: string) => {
    const response = await api.post<{ token: string; user: User }>(
      '/auth/login',
      { email, password },
    );

    localStorage.setItem('auth_token', response.data.token);
    setUser(response.data.user);
  };

  const logout = () => {
    localStorage.removeItem('auth_token');
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

/**
 * Hook to access auth context
 *
 * @throws {Error} If used outside of AuthProvider
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { user, isAuthenticated, login, logout } = useAuth();
 *
 *   if (!isAuthenticated) {
 *     return <LoginButton />;
 *   }
 *
 *   return <div>Welcome, {user.name}!</div>;
 * }
 * ```
 */
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
