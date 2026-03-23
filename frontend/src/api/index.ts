import axios, { AxiosInstance, AxiosError } from 'axios';
import type {
  User, Family, MetricType, HealthRecord, DashboardData,
  LoginRequest, RegisterRequest, AuthResponse, CreateRecordRequest
} from '../types';

const API_BASE_URL = (import.meta as any).env?.VITE_API_URL || 'http://localhost:3002/api';

// 创建 axios 实例
const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// 请求拦截器 - 添加 token
apiClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// 响应拦截器 - 处理错误
apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// 认证 API
export const authApi = {
  login: (data: LoginRequest) =>
    apiClient.post<AuthResponse>('/auth/login', data),
  
  register: (data: RegisterRequest) =>
    apiClient.post<AuthResponse>('/auth/register', data),
  
  getMe: () =>
    apiClient.get<{ user: User; family: Family }>('/auth/me'),
  
  joinFamily: (inviteCode: string) =>
    apiClient.post<{ user: User; family: Family }>('/auth/join-family', { inviteCode }),
};

// 家庭 API
export const familyApi = {
  getFamily: () =>
    apiClient.get<{ family: Family }>('/families/my'),
  
  updateFamily: (data: { name?: string; description?: string }) =>
    apiClient.put<{ message: string; family: Family }>('/families/my', data),
  
  regenerateInviteCode: () =>
    apiClient.post<{ message: string; inviteCode: string }>('/families/my/regenerate-code'),
};

// 用户 API
export const userApi = {
  getMembers: () =>
    apiClient.get<{ users: User[] }>('/users'),
  
  createMember: (data: {
    name: string;
    email?: string;
    password?: string;
    role?: 'admin' | 'member';
    birthDate?: string;
    gender?: 'male' | 'female';
  }) => apiClient.post<{ message: string; user: User }>('/users', data),
  
  updateMember: (id: string, data: Partial<User>) =>
    apiClient.put<{ message: string; user: User }>(`/users/${id}`, data),
  
  deleteMember: (id: string) =>
    apiClient.delete<{ message: string }>(`/users/${id}`),
};

// 指标类型 API
export const metricApi = {
  getTypes: () =>
    apiClient.get<{ metricTypes: MetricType[] }>('/metrics'),
  
  createType: (data: Omit<MetricType, 'id' | 'isSystem' | 'sortOrder'>) =>
    apiClient.post<{ message: string; metricType: MetricType }>('/metrics', data),
};

// 健康记录 API
export const recordApi = {
  getRecords: (params?: {
    memberId?: string;
    metricType?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
  }) => apiClient.get<{ records: HealthRecord[] }>('/records', { params }),
  
  createRecord: (data: CreateRecordRequest) =>
    apiClient.post<{ message: string; record: HealthRecord }>('/records', data),
  
  deleteRecord: (id: string) =>
    apiClient.delete<{ message: string }>(`/records/${id}`),
  
  getDashboard: (memberId?: string) =>
    apiClient.get<DashboardData>('/records/summary/dashboard', {
      params: memberId ? { memberId } : undefined
    }),
};

export default apiClient;
