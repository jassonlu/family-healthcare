// 皮皮虾健康中心 - 类型定义

// 用户类型
export interface User {
  id: string;
  username: string;
  name: string;
  email?: string;
  avatar?: string;
  role: 'admin' | 'member';
  birthday?: string;
  gender?: 'male' | 'female';
  heightCm?: number;
  targetWeightKg?: number;
  phone?: string;
  familyId: string;
  isActive?: boolean;
  createdAt: string;
}

// 家庭类型
export interface Family {
  id: string;
  name: string;
  memberCount?: number;
  createdAt: string;
  updatedAt?: string;
}

// 健康指标类型
export interface MetricType {
  id: string;
  name: string;
  unit: string;
  icon: string;
  category: 'basic' | 'vital' | 'lab' | 'body' | 'custom';
  sortOrder: number;
  isSystem: boolean;
  normalRangeMin?: number;
  normalRangeMax?: number;
  description?: string;
  minValue?: number;
  maxValue?: number;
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
  username: string;
  password: string;
}

export interface RegisterRequest {
  familyName: string;
  adminUsername: string;
  adminName: string;
  password: string;
}

export interface AuthResponse {
  message: string;
  token: string;
  user: User;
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

// 创建成员请求
export interface CreateMemberRequest {
  username: string;
  name: string;
  password: string;
  birthday?: string;
  gender?: 'male' | 'female';
  heightCm?: number;
  phone?: string;
  email?: string;
}

// 更新成员请求
export interface UpdateMemberRequest {
  name?: string;
  birthday?: string;
  gender?: 'male' | 'female';
  heightCm?: number;
  targetWeightKg?: number;
  phone?: string;
  email?: string;
  avatar?: string;
  isActive?: boolean;
  role?: 'admin' | 'member';
}

// API 响应包装
export interface ApiResponse<T> {
  data?: T;
  error?: string;
  message?: string;
}
