const express = require('express');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const Database = require('../utils/db');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// 获取家庭成员列表
router.get('/', authenticate, async (req, res) => {
  const db = new Database();
  try {
    const { familyId, role } = req.user;

    let users;
    if (role === 'admin') {
      // 家长可以看到所有成员
      users = await db.all(
        `SELECT id, username, name, role, avatar, birthday, gender, 
                height_cm, target_weight_kg, phone, email, is_active, created_at
         FROM users 
         WHERE family_id = ?
         ORDER BY role DESC, created_at ASC`,
        [familyId]
      );
    } else {
      // 普通成员只能看到自己
      users = await db.all(
        `SELECT id, username, name, role, avatar, birthday, gender, 
                height_cm, target_weight_kg, phone, email, is_active, created_at
         FROM users 
         WHERE id = ?`,
        [req.user.userId]
      );
    }

    res.json({
      users: users.map(u => ({
        id: u.id,
        username: u.username,
        name: u.name,
        role: u.role,
        avatar: u.avatar,
        birthday: u.birthday,
        gender: u.gender,
        heightCm: u.height_cm,
        targetWeightKg: u.target_weight_kg,
        phone: u.phone,
        email: u.email,
        isActive: u.is_active === 1,
        createdAt: u.created_at
      }))
    });

  } catch (err) {
    console.error('获取家庭成员失败:', err);
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

// 创建家庭成员（仅家长）
router.post('/', authenticate, requireAdmin, async (req, res) => {
  const db = new Database();
  try {
    const { familyId } = req.user;
    const { username, name, password, birthday, gender, heightCm, phone, email } = req.body;

    // 验证必填字段
    if (!username || !name || !password) {
      return res.status(400).json({ error: '用户名、姓名和密码为必填项' });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: '密码至少需要6位' });
    }

    // 创建成员账户
    const userId = uuidv4();
    const passwordHash = await bcrypt.hash(password, 10);

    await db.run(
      `INSERT INTO users (id, family_id, username, password_hash, role, name, 
                          birthday, gender, height_cm, phone, email) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [userId, familyId, username, passwordHash, 'member', name, 
       birthday || null, gender || null, heightCm || null, phone || null, email || null]
    );

    res.status(201).json({
      message: '家庭成员添加成功',
      user: {
        id: userId,
        username,
        name,
        role: 'member',
        birthday,
        gender,
        heightCm,
        phone,
        email
      }
    });

  } catch (err) {
    console.error('创建成员失败:', err);
    if (err.message.includes('UNIQUE constraint failed')) {
      res.status(409).json({ error: '用户名已存在' });
    } else {
      res.status(500).json({ error: err.message });
    }
  } finally {
    db.close();
  }
});

// 更新成员信息
router.put('/:id', authenticate, async (req, res) => {
  const db = new Database();
  try {
    const { id } = req.params;
    const { userId, role, familyId } = req.user;

    // 权限检查：家长或本人才能修改
    if (role !== 'admin' && userId !== id) {
      return res.status(403).json({ error: '没有权限修改此用户' });
    }

    // 检查用户是否属于同一家庭
    const targetUser = await db.get(
      'SELECT * FROM users WHERE id = ? AND family_id = ?',
      [id, familyId]
    );

    if (!targetUser) {
      return res.status(404).json({ error: '用户不存在' });
    }

    // 普通成员不能修改自己的 role
    const updates = req.body;
    if (role !== 'admin' && updates.role) {
      delete updates.role;
    }

    const fields = [];
    const values = [];

    if (updates.name) { fields.push('name = ?'); values.push(updates.name); }
    if (updates.birthday !== undefined) { fields.push('birthday = ?'); values.push(updates.birthday); }
    if (updates.gender) { fields.push('gender = ?'); values.push(updates.gender); }
    if (updates.heightCm !== undefined) { fields.push('height_cm = ?'); values.push(updates.heightCm); }
    if (updates.targetWeightKg !== undefined) { fields.push('target_weight_kg = ?'); values.push(updates.targetWeightKg); }
    if (updates.phone !== undefined) { fields.push('phone = ?'); values.push(updates.phone); }
    if (updates.email !== undefined) { fields.push('email = ?'); values.push(updates.email); }
    if (updates.avatar !== undefined) { fields.push('avatar = ?'); values.push(updates.avatar); }
    if (updates.isActive !== undefined) { fields.push('is_active = ?'); values.push(updates.isActive ? 1 : 0); }
    if (updates.role && role === 'admin') { fields.push('role = ?'); values.push(updates.role); }

    if (fields.length === 0) {
      return res.status(400).json({ error: '没有要更新的字段' });
    }

    values.push(id);
    await db.run(
      `UPDATE users SET ${fields.join(', ')}, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      values
    );

    res.json({ message: '用户信息更新成功' });

  } catch (err) {
    console.error('更新用户失败:', err);
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

// 重置密码（仅家长）
router.post('/:id/reset-password', authenticate, requireAdmin, async (req, res) => {
  const db = new Database();
  try {
    const { id } = req.params;
    const { familyId } = req.user;
    const { newPassword } = req.body;

    if (!newPassword || newPassword.length < 6) {
      return res.status(400).json({ error: '新密码至少需要6位' });
    }

    // 检查用户是否属于同一家庭
    const targetUser = await db.get(
      'SELECT * FROM users WHERE id = ? AND family_id = ?',
      [id, familyId]
    );

    if (!targetUser) {
      return res.status(404).json({ error: '用户不存在' });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await db.run(
      'UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [passwordHash, id]
    );

    res.json({ message: '密码重置成功' });

  } catch (err) {
    console.error('重置密码失败:', err);
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

module.exports = router;
