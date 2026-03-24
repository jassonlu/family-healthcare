#!/bin/bash

# 🦐 皮皮虾健康中心 - 快速启动脚本

echo "========================================"
echo "  🦐 皮皮虾健康中心 - 快速启动"
echo "========================================"

# 检查是否在正确目录
if [ ! -d "backend" ] || [ ! -d "frontend" ]; then
    echo "❌ 错误：请在项目根目录运行此脚本"
    exit 1
fi

# 启动后端
echo ""
echo "📡 正在启动后端服务..."
cd backend
if [ ! -d "node_modules" ]; then
    echo "   正在安装后端依赖..."
    npm install
fi

# 检查是否已有服务在运行
if pgrep -f "node server.js" > /dev/null; then
    echo "   ⚠️  后端服务已在运行"
else
    nohup node server.js > server.log 2>&1 &
    echo "   ✅ 后端服务已启动 (端口 3002)"
    sleep 2
fi
cd ..

# 启动前端
echo ""
echo "🎨 正在启动前端开发服务器..."
cd frontend
if [ ! -d "node_modules" ]; then
    echo "   正在安装前端依赖..."
    npm install
fi

echo "   正在启动 Vite 开发服务器..."
npm run dev
