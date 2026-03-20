const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const Database = require('../utils/db');
const { generateToken, authenticate } = require('../middleware/auth');

const router = express.Router();

// 创建家庭（注册）
router.post('/register', async (req, res) => {
  const db = new Database();
  try {
    const { familyName, adminUsername, adminName, password } = req.body;

    // 验证必填字段
    if (!familyName || !adminUsername || !adminName || !password) {
      return res.status(400).json({ error: '缺少必填字段' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: '密码至少需要6位' });
    }

    // 创建家庭
    const familyId = uuidv4();
    await db.run(
      'INSERT INTO families (id, name) VALUES (?, ?)',
      [familyId, familyName]
    );

    // 创建管理员账户（家长）
    const userId = uuidv4();
    const passwordHash = await bcrypt.hash(password, 10);
    
    await db.run(
      `INSERT INTO users (id, family_id, username, password_hash, role, name) 
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, familyId, adminUsername, passwordHash, 'admin', adminName]
    );

    // 生成Token
    const token = generateToken({
      userId,
      familyId,
      username: adminUsername,
      role: 'admin',
      name: adminName
    });

    res.status(201).json({
      message: '家庭创建成功',
      token,
      user: {
        id: userId,
        username: adminUsername,
        name: adminName,
        role: 'admin',
        family: {
          id: familyId,
          name: familyName
        }
      }
    });

  } catch (err) {
    console.error('注册失败:', err);
    if (err.message.includes('UNIQUE constraint failed')) {
      res.status(409).json({ error: '用户名已存在' });
    } else {
      res.status(500).json({ error: '注册失败: ' + err.message });
    }
  } finally {
    db.close();
  }
});

// 登录
router.post('/login', async (req, res) => {
  const db = new Database();
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: '请提供用户名和密码' });
    }

    // 查找用户
    const user = await db.get(
      `SELECT u.*, f.name as family_name 
       FROM users u 
       JOIN families f ON u.family_id = f.id 
       WHERE u.username = ? AND u.is_active = 1`,
      [username]
    );

    if (!user) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    // 验证密码
    const isValid = await bcrypt.compare(password, user.password_hash);
    if (!isValid) {
      return res.status(401).json({ error: '用户名或密码错误' });
    }

    // 生成Token
    const token = generateToken({
      userId: user.id,
      familyId: user.family_id,
      username: user.username,
      role: user.role,
      name: user.name
    });

    res.json({
      message: '登录成功',
      token,
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        avatar: user.avatar,
        family: {
          id: user.family_id,
          name: user.family_name
        }
      }
    });

  } catch (err) {
    console.error('登录失败:', err);
    res.status(500).json({ error: '登录失败: ' + err.message });
  } finally {
    db.close();
  }
});

// 获取当前用户信息
router.get('/me', authenticate, async (req, res) => {
  const db = new Database();
  try {
    const user = await db.get(
      `SELECT u.id, u.username, u.name, u.role, u.avatar, u.birthday, 
              u.gender, u.height_cm, u.target_weight_kg, u.phone, u.email,
              f.id as family_id, f.name as family_name
       FROM users u
       JOIN families f ON u.family_id = f.id
       WHERE u.id = ?`,
      [req.user.userId]
    );

    if (!user) {
      return res.status(404).json({ error: '用户不存在' });
    }

    res.json({
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        avatar: user.avatar,
        birthday: user.birthday,
        gender: user.gender,
        heightCm: user.height_cm,
        targetWeightKg: user.target_weight_kg,
        phone: user.phone,
        email: user.email,
        family: {
          id: user.family_id,
          name: user.family_name
        }
      }
    });

  } catch (err) {
    console.error('获取用户信息失败:', err);
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

module.exports = router;
