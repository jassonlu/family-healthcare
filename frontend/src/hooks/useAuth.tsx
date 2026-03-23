import { useState, useEffect, createContext, useContext, ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { message } from 'antd';
import type { User, Family } from '../types';
import { authApi } from '../api';

interface AuthContextType {
  user: User | null;
  family: Family | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (data: {
    familyName: string;
    userName: string;
    email: string;
    password: string;
  }) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [family, setFamily] = useState<Family | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          await refreshUser();
        } catch (err) {
          localStorage.removeItem('token');
        }
      }
      setIsLoading(false);
    };
    initAuth();
  }, []);

  const refreshUser = async () => {
    const response = await authApi.getMe();
    setUser(response.data.user);
    setFamily(response.data.family);
  };

  const login = async (email: string, password: string) => {
    const response = await authApi.login({ email, password });
    const { token, user, family } = response.data;
    localStorage.setItem('token', token);
    setUser(user);
    setFamily(family);
    message.success('Welcome back, ' + user.name + '!');
    navigate('/');
  };

  const register = async (data: {
    familyName: string;
    userName: string;
    email: string;
    password: string;
  }) => {
    const response = await authApi.register(data);
    const { token, user, family } = response.data;
    localStorage.setItem('token', token);
    setUser(user);
    setFamily(family);
    message.success('Registration successful!');
    navigate('/');
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setFamily(null);
    message.success('Logged out');
    navigate('/login');
  };

  const value: AuthContextType = {
    user,
    family,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
    refreshUser,
  };

  return (
    <AuthContext.Provider value={value}>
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
