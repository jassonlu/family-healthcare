const express = require('express');
const Database = require('../utils/db');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// 获取家庭信息
router.get('/', authenticate, async (req, res) => {
  const db = new Database();
  try {
    const { familyId } = req.user;

    const family = await db.get(
      `SELECT f.*, COUNT(u.id) as member_count
       FROM families f
       LEFT JOIN users u ON f.id = u.family_id AND u.is_active = 1
       WHERE f.id = ?
       GROUP BY f.id`,
      [familyId]
    );

    if (!family) {
      return res.status(404).json({ error: '家庭不存在' });
    }

    res.json({
      family: {
        id: family.id,
        name: family.name,
        memberCount: family.member_count,
        createdAt: family.created_at
      }
    });

  } catch (err) {
    console.error('获取家庭信息失败:', err);
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

// 更新家庭名称
router.put('/', authenticate, requireAdmin, async (req, res) => {
  const db = new Database();
  try {
    const { familyId } = req.user;
    const { name } = req.body;

    if (!name || name.trim().length === 0) {
      return res.status(400).json({ error: '家庭名称不能为空' });
    }

    await db.run(
      'UPDATE families SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [name.trim(), familyId]
    );

    res.json({ message: '家庭名称已更新', name: name.trim() });

  } catch (err) {
    console.error('更新家庭信息失败:', err);
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

module.exports = router;
