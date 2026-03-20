const express = require('express');
const { v4: uuidv4 } = require('uuid');
const Database = require('../utils/db');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();

// 获取记录列表
router.get('/', authenticate, async (req, res) => {
  const db = new Database();
  try {
    const { userId, role, familyId } = req.user;
    const { memberId, metricType, startDate, endDate, limit = 50 } = req.query;

    let sql = `
      SELECT r.*, u.name as user_name, u.role as user_role,
             mt.name as metric_name, mt.unit as metric_unit, mt.icon
      FROM health_records r
      JOIN users u ON r.user_id = u.id
      JOIN metric_types mt ON r.metric_type_id = mt.id
      WHERE u.family_id = ?
    `;
    const params = [familyId];

    // 非管理员只能看自己的数据
    if (role !== 'admin') {
      sql += ' AND r.user_id = ?';
      params.push(userId);
    } else if (memberId) {
      // 管理员可以筛选特定成员
      sql += ' AND r.user_id = ?';
      params.push(memberId);
    }

    if (metricType) {
      sql += ' AND r.metric_type_id = ?';
      params.push(metricType);
    }

    if (startDate) {
      sql += ' AND r.recorded_at >= ?';
      params.push(startDate);
    }

    if (endDate) {
      sql += ' AND r.recorded_at <= ?';
      params.push(endDate);
    }

    sql += ' ORDER BY r.recorded_at DESC LIMIT ?';
    params.push(parseInt(limit));

    const records = await db.all(sql, params);

    res.json({
      records: records.map(r => ({
        id: r.id,
        userId: r.user_id,
        userName: r.user_name,
        userRole: r.user_role,
        metricTypeId: r.metric_type_id,
        metricName: r.metric_name,
        metricUnit: r.metric_unit,
        metricIcon: r.icon,
        value: r.value,
        unit: r.unit,
        recordedAt: r.recorded_at,
        notes: r.notes,
        source: r.source,
        createdAt: r.created_at
      }))
    });

  } catch (err) {
    console.error('获取记录失败:', err);
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

// 添加记录
router.post('/', authenticate, async (req, res) => {
  const db = new Database();
  try {
    const { userId, role, familyId } = req.user;
    const { memberId, metricTypeId, value, unit, recordedAt, notes } = req.body;

    // 确定记录归属用户
    let targetUserId = memberId;
    
    // 如果没有指定memberId，记录到自己名下
    if (!targetUserId) {
      targetUserId = userId;
    }

    // 权限检查：非管理员只能给自己记录
    if (role !== 'admin' && targetUserId !== userId) {
      return res.status(403).json({ error: '只能为自己添加记录' });
    }

    // 验证目标用户属于同一家庭
    const targetUser = await db.get(
      'SELECT * FROM users WHERE id = ? AND family_id = ?',
      [targetUserId, familyId]
    );

    if (!targetUser) {
      return res.status(404).json({ error: '用户不存在或不属于本家庭' });
    }

    // 验证指标类型
    const metricType = await db.get(
      'SELECT * FROM metric_types WHERE id = ? AND (is_system = 1 OR family_id = ?)',
      [metricTypeId, familyId]
    );

    if (!metricType) {
      return res.status(404).json({ error: '指标类型不存在' });
    }

    // 验证数值
    if (value === undefined || value === null || isNaN(value)) {
      return res.status(400).json({ error: '请输入有效的数值' });
    }

    const recordId = uuidv4();
    await db.run(
      `INSERT INTO health_records (id, user_id, metric_type_id, value, unit, recorded_at, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        recordId,
        targetUserId,
        metricTypeId,
        parseFloat(value),
        unit || metricType.unit,
        recordedAt || new Date().toISOString(),
        notes || null
      ]
    );

    res.status(201).json({
      message: '记录添加成功',
      record: {
        id: recordId,
        userId: targetUserId,
        userName: targetUser.name,
        metricTypeId,
        metricName: metricType.name,
        metricIcon: metricType.icon,
        value: parseFloat(value),
        unit: unit || metricType.unit,
        recordedAt: recordedAt || new Date().toISOString()
      }
    });

  } catch (err) {
    console.error('添加记录失败:', err);
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

// 删除记录
router.delete('/:id', authenticate, async (req, res) => {
  const db = new Database();
  try {
    const { id } = req.params;
    const { userId, role, familyId } = req.user;

    // 查找记录
    const record = await db.get(
      `SELECT r.*, u.family_id 
       FROM health_records r
       JOIN users u ON r.user_id = u.id
       WHERE r.id = ?`,
      [id]
    );

    if (!record) {
      return res.status(404).json({ error: '记录不存在' });
    }

    if (record.family_id !== familyId) {
      return res.status(403).json({ error: '无权操作此记录' });
    }

    // 非管理员只能删除自己的记录
    if (role !== 'admin' && record.user_id !== userId) {
      return res.status(403).json({ error: '只能删除自己的记录' });
    }

    await db.run('DELETE FROM health_records WHERE id = ?', [id]);

    res.json({ message: '记录已删除' });

  } catch (err) {
    console.error('删除记录失败:', err);
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

// 获取统计摘要（仪表板用）
router.get('/summary/dashboard', authenticate, async (req, res) => {
  const db = new Database();
  try {
    const { userId, role, familyId } = req.user;
    const { memberId } = req.query;

    // 确定查询的用户
    let targetUserId = memberId;
    if (!targetUserId || role !== 'admin') {
      targetUserId = userId;
    }

    // 验证用户
    const targetUser = await db.get(
      'SELECT * FROM users WHERE id = ? AND family_id = ?',
      [targetUserId, familyId]
    );

    if (!targetUser) {
      return res.status(404).json({ error: '用户不存在' });
    }

    // 最新各项指标
    const latestRecords = await db.all(`
      SELECT r.*, mt.name as metric_name, mt.unit, mt.icon, mt.category
      FROM health_records r
      JOIN metric_types mt ON r.metric_type_id = mt.id
      WHERE r.user_id = ?
      AND r.recorded_at = (
        SELECT MAX(recorded_at) 
        FROM health_records 
        WHERE user_id = r.user_id AND metric_type_id = r.metric_type_id
      )
      ORDER BY mt.category, mt.sort_order
    `, [targetUserId]);

    // 本周记录数
    const weekStats = await db.get(`
      SELECT COUNT(*) as count, COUNT(DISTINCT metric_type_id) as metric_types
      FROM health_records
      WHERE user_id = ? AND recorded_at >= date('now', '-7 days')
    `, [targetUserId]);

    // 月度趋势（体重/BMI如果有数据）
    const weightTrend = await db.all(`
      SELECT value, recorded_at
      FROM health_records
      WHERE user_id = ? AND metric_type_id = 'weight'
      AND recorded_at >= date('now', '-30 days')
      ORDER BY recorded_at ASC
    `, [targetUserId]);

    res.json({
      user: {
        id: targetUser.id,
        name: targetUser.name,
        avatar: targetUser.avatar
      },
      latestMetrics: latestRecords.map(r => ({
        metricId: r.metric_type_id,
        metricName: r.metric_name,
        value: r.value,
        unit: r.unit,
        icon: r.icon,
        category: r.category,
        recordedAt: r.recorded_at
      })),
      weeklyStats: {
        recordCount: weekStats.count,
        metricTypes: weekStats.metric_types
      },
      weightTrend: weightTrend.map(w => ({
        date: w.recorded_at,
        value: w.value
      }))
    });

  } catch (err) {
    console.error('获取仪表板数据失败:', err);
    res.status(500).json({ error: err.message });
  } finally {
    db.close();
  }
});

module.exports = router;
