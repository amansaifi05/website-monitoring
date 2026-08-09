import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { User } from '@/types/monitor';
import { getCurrentUser, login as apiLogin, logout as apiLogout } from '@/services/websiteApi';

type AuthContextType = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  isAuthenticated: boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function initAuth() {
      const token = localStorage.getItem('websage_token');
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const u = await getCurrentUser();
        setUser(u);
      } catch (err) {
        console.error('Failed to restore session:', err);
        localStorage.removeItem('websage_token');
        setUser(null);
      } finally {
        setLoading(false);
      }
    }
    initAuth();
  }, []);

  async function login(email: string, password: string) {
    try {
      const response = await apiLogin({ email, password });
      localStorage.setItem('websage_token', response.token);
      setUser(response.user);
    } catch (err) {
      localStorage.removeItem('websage_token');
      setUser(null);
      throw err;
    }
  }

  async function logout() {
    try {
      await apiLogout();
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      localStorage.removeItem('websage_token');
      setUser(null);
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
