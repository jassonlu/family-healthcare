const express = require('express');
const Database = require('../utils/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// 获取指标类型列表
router.get('/types', authenticate, async (req, res) => {
  const db = new Database();
  try {
    const { familyId } = req.user;

    // 系统预设指标 + 当前家庭的自定义指标
    const metrics = await db.all(
      `SELECT * FROM metric_types 
       WHERE is_system = 1 OR family_id = ?
       ORDER BY sort_order ASC, name ASC`,
      [familyId]
    );

    res.json({
      metrics: metrics.map(m => ({
        id: m.id,
        name: m.name,
        category: m.category,
        unit: m.unit,
        minValue: m.min_value,
        maxValue: m.max_value,
        normalRangeMin: m.normal_range_min,
        normalRangeMax: m.normal_range_max,
        description: m.description,
        icon: m.icon,
        isSystem: m.is_system === 1,
        sortOrder: m.sort_order
      }))
    });

  } catch (err) {
    console.error('获取指标类型失败:', err);
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

// 获取按分类组织的指标
router.get('/types/by-category', authenticate, async (req, res) => {
  const db = new Database();
  try {
    const { familyId } = req.user;

    const metrics = await db.all(
      `SELECT * FROM metric_types 
       WHERE is_system = 1 OR family_id = ?
       ORDER BY sort_order ASC`,
      [familyId]
    );

    // 按分类分组
    const byCategory = {};
    const categoryNames = {
      'basic': '📊 基础指标',
      'body': '💪 身体成分',
      'vital': '❤️ 生命体征',
      'lab': '🧪 检验指标',
      'custom': '📝 自定义'
    };

    metrics.forEach(m => {
      if (!byCategory[m.category]) {
        byCategory[m.category] = {
          name: categoryNames[m.category] || m.category,
          metrics: []
        };
      }
      byCategory[m.category].metrics.push({
        id: m.id,
        name: m.name,
        unit: m.unit,
        icon: m.icon,
        normalRange: m.normal_range_min && m.normal_range_max 
          ? `${m.normal_range_min}-${m.normal_range_max}` 
          : null
      });
    });

    res.json({ categories: byCategory });

  } catch (err) {
    console.error('获取指标分类失败:', err);
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

module.exports = router;
