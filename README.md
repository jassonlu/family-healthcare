# 🦐 皮皮虾健康中心

家庭健康管理系统 - 前端开发完成

## 📁 项目结构

```
ppx-health-center/
├── backend/           # 后端 API (Node.js + Express + SQLite)
│   ├── server.js     # 主服务入口
│   ├── routes/       # API 路由
│   │   ├── auth.js       # 认证相关 (登录/注册)
│   │   ├── users.js      # 用户管理
│   │   ├── families.js   # 家庭管理
│   │   ├── metrics.js    # 指标类型
│   │   └── records.js    # 健康记录
│   ├── middleware/   # 中间件
│   ├── utils/        # 工具函数
│   └── data/         # 数据库文件
└── frontend/         # 前端 (React + TypeScript + Ant Design)
    ├── src/
    │   ├── api/          # API 接口封装
    │   ├── components/   # 公共组件
    │   ├── hooks/        # 自定义 Hooks
    │   ├── layouts/      # 布局组件
    │   ├── pages/        # 页面组件
    │   │   ├── Login.tsx       # 登录/注册页
    │   │   ├── Dashboard.tsx   # 仪表板首页
    │   │   ├── Records.tsx     # 健康记录管理
    │   │   ├── Members.tsx     # 家庭成员管理
    │   │   ├── Statistics.tsx  # 统计分析
    │   │   └── Settings.tsx    # 设置页
    │   ├── types/        # TypeScript 类型定义
    │   └── utils/        # 工具函数
    └── dist/           # 构建输出 (生产环境)
```

## 🚀 快速启动

### 1. 启动后端服务

```bash
cd backend
npm install
node server.js
```

服务默认运行在 `http://localhost:3002`

### 2. 启动前端开发服务器

```bash
cd frontend
npm install
npm run dev
```

开发服务器默认运行在 `http://localhost:5173`

### 3. 前端生产构建

```bash
cd frontend
npm run build
```

构建输出位于 `frontend/dist/`

## ✨ 功能清单

### ✅ 已完成

- [x] 用户认证 (登录/注册)
- [x] 家庭管理 (创建/修改家庭名称)
- [x] 家庭成员管理 (添加/编辑/删除/重置密码)
- [x] 健康指标类型管理 (系统预设 + 自定义)
- [x] 健康记录 (添加/删除/筛选)
- [x] 仪表板 (最新指标/体重趋势/统计卡片)
- [x] 统计分析 (趋势图/分布图/时间筛选)
- [x] 权限控制 (家长/成员角色区分)

## 📊 系统预设指标类型

| 分类 | 指标 |
|------|------|
| 基础指标 | 体重、身高、BMI |
| 身体成分 | 体脂率、肌肉量、水分率 |
| 生命体征 | 体温、血压(收缩压/舒张压)、心率、血氧 |
| 检验指标 | 血糖(空腹/餐后)、胆固醇、尿酸 |

## 🔧 技术栈

### 后端
- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: SQLite3
- **Auth**: JWT + bcryptjs

### 前端
- **Framework**: React 19
- **Language**: TypeScript
- **UI Library**: Ant Design 6
- **Charts**: Recharts
- **Build Tool**: Vite 8
- **HTTP Client**: Axios

## 📡 API 端点

### 认证
- `POST /api/auth/register` - 注册/创建家庭
- `POST /api/auth/login` - 登录
- `GET /api/auth/me` - 获取当前用户

### 家庭
- `GET /api/families` - 获取家庭信息
- `PUT /api/families` - 更新家庭名称

### 用户
- `GET /api/users` - 获取家庭成员列表
- `POST /api/users` - 添加成员
- `PUT /api/users/:id` - 更新成员信息
- `DELETE /api/users/:id` - 删除成员
- `POST /api/users/:id/reset-password` - 重置密码

### 指标类型
- `GET /api/metrics/types` - 获取指标类型列表
- `GET /api/metrics/types/by-category` - 按分类获取指标

### 健康记录
- `GET /api/records` - 获取记录列表 (支持筛选)
- `POST /api/records` - 添加记录
- `DELETE /api/records/:id` - 删除记录
- `GET /api/records/summary/dashboard` - 获取仪表板数据

## 📝 更新日志

### 2026-03-24
- ✅ 前端开发完成
- ✅ 修复前后端 API 接口不匹配问题
- ✅ 统一类型定义
- ✅ 完善权限控制
- ✅ 添加统计分析页面

## 🦐 关于皮皮虾健康中心

一个为家庭设计的健康管理工具，帮助您记录和追踪全家人的健康数据。

**核心设计理念**:
- 家庭为单位，数据隔离
- 家长管理，成员参与
- 简单易用，数据可视化
