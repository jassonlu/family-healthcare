// 皮皮虾健康中心 - 类型定义

// 用户类型
export interface User {
  id: string;
  name: string;
  email?: string;
  avatar?: string;
  role: 'admin' | 'member';
  birthDate?: string;
  gender?: 'male' | 'female';
  familyId: string;
  createdAt: string;
}

// 家庭类型
export interface Family {
  id: string;
  name: string;
  description?: string;
  inviteCode: string;
  createdAt: string;
  updatedAt: string;
  members?: User[];
}

// 健康指标类型
export interface MetricType {
  id: string;
  name: string;
  unit: string;
  icon: string;
  category: 'basic' | 'vital' | 'lab' | 'body';
  sortOrder: number;
  isSystem: boolean;
  normalRange?: {
    min?: number;
    max?: number;
  };
  description?: string;
}

// 健康记录类型
export interface HealthRecord {
  id: string;
  userId: string;
  userName: string;
  userRole: string;
  metricTypeId: string;
  metricName: string;
  metricUnit: string;
  metricIcon: string;
  value: number;
  unit: string;
  recordedAt: string;
  notes?: string;
  source?: string;
  createdAt: string;
}

// 仪表板数据
export interface DashboardData {
  user: {
    id: string;
    name: string;
    avatar?: string;
  };
  latestMetrics: LatestMetric[];
  weeklyStats: {
    recordCount: number;
    metricTypes: number;
  };
  weightTrend: WeightPoint[];
}

export interface LatestMetric {
  metricId: string;
  metricName: string;
  value: number;
  unit: string;
  icon: string;
  category: string;
  recordedAt: string;
}

export interface WeightPoint {
  date: string;
  value: number;
}

// 登录/注册
export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  familyName: string;
  userName: string;
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
  family: Family;
}

// 创建记录请求
export interface CreateRecordRequest {
  memberId?: string;
  metricTypeId: string;
  value: number;
  unit?: string;
  recordedAt?: string;
  notes?: string;
}

// API 响应包装
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}
