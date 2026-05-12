import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { AdminUser, ClusterId, LoginCredentials, LoginResponse } from '../../types';
import api from '../../api/axios';

interface AuthState {
  user: AdminUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  /** Master Admins have cluster_id = 'both'; Moderators are scoped to one cluster */
  clusterId: ClusterId | 'both' | null;
  isMasterAdmin: boolean;
}

interface AuthContextValue extends AuthState {
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
  /** Master Admin can switch which cluster they're browsing without logging out */
  setActiveCluster: (id: ClusterId | 'both') => void;
  activeCluster: ClusterId | 'both' | null;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    token: null,
    isAuthenticated: false,
    isLoading: true,
    clusterId: null,
    isMasterAdmin: false,
  });

  // Master Admin can filter by a specific cluster without it affecting their JWT scope
  const [activeCluster, setActiveCluster] = useState<ClusterId | 'both' | null>(null);

  useEffect(() => {
    const token = localStorage.getItem('admin_token');
    const userRaw = localStorage.getItem('admin_user');

    if (token && userRaw) {
      try {
        const user: AdminUser = JSON.parse(userRaw);
        const clusterId = user.cluster_id;
        setState({
          user,
          token,
          isAuthenticated: true,
          isLoading: false,
          clusterId,
          isMasterAdmin: user.role === 'master_admin',
        });
        setActiveCluster(clusterId);
        localStorage.setItem('admin_cluster_id', clusterId);
      } catch {
        localStorage.clear();
        setState((s) => ({ ...s, isLoading: false }));
      }
    } else {
      setState((s) => ({ ...s, isLoading: false }));
    }
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    let token: string;
    let user: AdminUser;

    // ── Dev mock bypass ──────────────────────────────────────────────────────
    // Set VITE_MOCK_AUTH=true in .env.local to skip the real backend during
    // frontend development. Any email/password combination will succeed.
    if (import.meta.env.VITE_MOCK_AUTH === 'true') {
      token = 'mock_dev_token';
      user = {
        id: 'mock-master-admin-id',
        cluster_id: 'both',
        email: credentials.email,
        name: credentials.email.split('@')[0] ?? 'Dev Admin',
        role: 'master_admin',
        created_at: new Date().toISOString(),
      };
    } else {
      const res = await api.post<LoginResponse>('/auth/admin/login', credentials);
      token = res.data.token;
      user = res.data.user;
    }
    // ────────────────────────────────────────────────────────────────────────

    localStorage.setItem('admin_token', token);
    localStorage.setItem('admin_user', JSON.stringify(user));
    localStorage.setItem('admin_cluster_id', user.cluster_id);

    setState({
      user,
      token,
      isAuthenticated: true,
      isLoading: false,
      clusterId: user.cluster_id,
      isMasterAdmin: user.role === 'master_admin',
    });
    setActiveCluster(user.cluster_id);
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem('admin_token');
    localStorage.removeItem('admin_user');
    localStorage.removeItem('admin_cluster_id');
    setState({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      clusterId: null,
      isMasterAdmin: false,
    });
    setActiveCluster(null);
  }, []);

  const handleSetActiveCluster = useCallback((id: ClusterId | 'both') => {
    setActiveCluster(id);
    localStorage.setItem('admin_cluster_id', id);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        ...state,
        activeCluster,
        login,
        logout,
        setActiveCluster: handleSetActiveCluster,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
