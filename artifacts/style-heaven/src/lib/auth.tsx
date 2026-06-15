import React, { createContext, useContext, useState, useEffect } from 'react';
import { useGetMe, getGetMeQueryKey, User } from '@workspace/api-client-react';
import { useQueryClient } from '@tanstack/react-query';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (token: string, user: User) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [token, setToken] = useState<string | null>(localStorage.getItem('style_heaven_token'));
  const queryClient = useQueryClient();

  const { data: user, isLoading } = useGetMe({
    query: {
      enabled: !!token,
      retry: false,
      queryKey: getGetMeQueryKey(),
    }
  });

  const login = (newToken: string, newUser: User) => {
    localStorage.setItem('style_heaven_token', newToken);
    setToken(newToken);
    queryClient.setQueryData(['/api/auth/me'], newUser);
  };

  const logout = () => {
    localStorage.removeItem('style_heaven_token');
    setToken(null);
    queryClient.setQueryData(['/api/auth/me'], null);
  };

  return (
    <AuthContext.Provider value={{ user: user || null, token, isLoading, login, logout }}>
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
