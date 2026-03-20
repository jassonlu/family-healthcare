#!/bin/bash

# 皮皮虾健康中心 - API测试脚本

BASE_URL="http://localhost:3002/api"

echo "🦐 皮皮虾健康中心 API测试"
echo "=========================="
echo ""

# 1. 健康检查
echo "1️⃣ 测试健康检查..."
curl -s ${BASE_URL}/health | jq .
echo ""

# 2. 注册家庭（管理员）
echo "2️⃣ 测试注册家庭..."
REGISTER_RESPONSE=$(curl -s -X POST ${BASE_URL}/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "familyName": "老虾家",
    "adminUsername": "jassonlu",
    "adminName": "虾哥",
    "password": "password123"
  }')
echo $REGISTER_RESPONSE | jq .

# 提取Token
TOKEN=$(echo $REGISTER_RESPONSE | jq -r '.token')
echo "Token: ${TOKEN:0:50}..."
echo ""

# 3. 获取当前用户信息
echo "3️⃣ 测试获取用户信息..."
curl -s ${BASE_URL}/auth/me \
  -H "Authorization: Bearer $TOKEN" | jq .
echo ""

# 4. 创建家庭成员
echo "4️⃣ 测试创建家庭成员..."
curl -s -X POST ${BASE_URL}/users \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "username": "daughter",
    "name": "女儿",
    "password": "123456",
    "gender": "female",
    "birthday": "2009-03-15"
  }' | jq .
echo ""

# 5. 获取家庭成员列表
echo "5️⃣ 测试获取家庭成员列表..."
curl -s ${BASE_URL}/users \
  -H "Authorization: Bearer $TOKEN" | jq .
echo ""

# 6. 获取指标类型
echo "6️⃣ 测试获取指标类型..."
curl -s ${BASE_URL}/metrics/types/by-category \
  -H "Authorization: Bearer $TOKEN" | jq .
echo ""

# 7. 添加健康记录
echo "7️⃣ 测试添加健康记录..."
MEMBER_ID=$(curl -s ${BASE_URL}/users -H "Authorization: Bearer $TOKEN" | jq -r '.users[0].id')
echo "为成员 $MEMBER_ID 添加记录..."

curl -s -X POST ${BASE_URL}/records \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d "{
    \"metricTypeId\": \"weight\",
    \"value\": 72.5,
    \"notes\": \"早上空腹称重\"
  }" | jq .
echo ""

# 8. 获取记录列表
echo "8️⃣ 测试获取记录列表..."
curl -s ${BASE_URL}/records \
  -H "Authorization: Bearer $TOKEN" | jq .
echo ""

# 9. 获取仪表板数据
echo "9️⃣ 测试获取仪表板数据..."
curl -s "${BASE_URL}/records/summary/dashboard" \
  -H "Authorization: Bearer $TOKEN" | jq .
echo ""

echo "=========================="
echo "✅ API测试完成！"
