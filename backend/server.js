require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3002;

// 中间件
app.use(cors());
app.use(express.json());

// API路由
app.use('/api/auth', require('./routes/auth'));
app.use('/api/families', require('./routes/families'));
app.use('/api/users', require('./routes/users'));
app.use('/api/metrics', require('./routes/metrics'));
app.use('/api/records', require('./routes/records'));

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: '皮皮虾健康中心 API', timestamp: new Date() });
});

// 启动服务器
app.listen(PORT, () => {
  console.log('🦐 皮皮虾健康中心 API 服务已启动');
  console.log(`📡 监听端口: ${PORT}`);
  console.log(`🔗 API地址: http://localhost:${PORT}/api`);
});

module.exports = app;
