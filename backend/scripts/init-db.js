const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

const DB_DIR = path.join(__dirname, '../data');
const DB_PATH = path.join(DB_DIR, 'health_center.db');

// 确保数据目录存在
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const db = new sqlite3.Database(DB_PATH);

db.serialize(() => {
  console.log('🦐 皮皮虾健康中心 - 数据库初始化');
  console.log('================================');

  // 1. 家庭表
  db.run(`
    CREATE TABLE IF NOT EXISTS families (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `, (err) => {
    if (err) console.error('❌ 创建 families 表失败:', err.message);
    else console.log('✅ families 表已就绪');
  });

  // 2. 用户表（家庭成员）
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      family_id TEXT NOT NULL,
      username TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('admin', 'member')),
      name TEXT NOT NULL,
      avatar TEXT,
      birthday DATE,
      gender TEXT CHECK(gender IN ('male', 'female', 'other')),
      height_cm REAL,
      target_weight_kg REAL,
      phone TEXT,
      email TEXT,
      is_active BOOLEAN DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE,
      UNIQUE(family_id, username)
    )
  `, (err) => {
    if (err) console.error('❌ 创建 users 表失败:', err.message);
    else console.log('✅ users 表已就绪');
  });

  // 3. 健康指标类型表（系统预设 + 自定义）
  db.run(`
    CREATE TABLE IF NOT EXISTS metric_types (
      id TEXT PRIMARY KEY,
      family_id TEXT,
      name TEXT NOT NULL,
      category TEXT NOT NULL CHECK(category IN ('basic', 'body', 'vital', 'lab', 'custom')),
      unit TEXT,
      min_value REAL,
      max_value REAL,
      normal_range_min REAL,
      normal_range_max REAL,
      description TEXT,
      icon TEXT,
      is_system BOOLEAN DEFAULT 0,
      sort_order INTEGER DEFAULT 0,
      FOREIGN KEY (family_id) REFERENCES families(id) ON DELETE CASCADE
    )
  `, (err) => {
    if (err) console.error('❌ 创建 metric_types 表失败:', err.message);
    else console.log('✅ metric_types 表已就绪');
  });

  // 4. 健康记录表
  db.run(`
    CREATE TABLE IF NOT EXISTS health_records (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      metric_type_id TEXT NOT NULL,
      value REAL NOT NULL,
      unit TEXT,
      recorded_at DATETIME NOT NULL,
      notes TEXT,
      source TEXT DEFAULT 'manual',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (metric_type_id) REFERENCES metric_types(id) ON DELETE CASCADE
    )
  `, (err) => {
    if (err) console.error('❌ 创建 health_records 表失败:', err.message);
    else console.log('✅ health_records 表已就绪');
  });

  // 5. 初始化系统预设指标类型
  const systemMetrics = [
    // 基础指标
    { id: 'weight', name: '体重', category: 'basic', unit: 'kg', icon: '⚖️', sort: 1 },
    { id: 'height', name: '身高', category: 'basic', unit: 'cm', icon: '📏', sort: 2 },
    { id: 'bmi', name: 'BMI', category: 'basic', unit: '', icon: '📊', sort: 3 },
    
    // 生命体征
    { id: 'systolic_bp', name: '收缩压', category: 'vital', unit: 'mmHg', icon: '❤️', sort: 4 },
    { id: 'diastolic_bp', name: '舒张压', category: 'vital', unit: 'mmHg', icon: '💓', sort: 5 },
    { id: 'heart_rate', name: '心率', category: 'vital', unit: 'bpm', icon: '💗', sort: 6 },
    { id: 'body_temp', name: '体温', category: 'vital', unit: '°C', icon: '🌡️', sort: 7 },
    
    // 血糖
    { id: 'fasting_glucose', name: '空腹血糖', category: 'lab', unit: 'mmol/L', icon: '🩸', sort: 8 },
    { id: 'post_meal_glucose', name: '餐后血糖', category: 'lab', unit: 'mmol/L', icon: '🍬', sort: 9 },
    { id: 'hba1c', name: '糖化血红蛋白', category: 'lab', unit: '%', icon: '📈', sort: 10 },
    
    // 血脂
    { id: 'total_cholesterol', name: '总胆固醇', category: 'lab', unit: 'mmol/L', icon: '🧈', sort: 11 },
    { id: 'ldl_cholesterol', name: '低密度脂蛋白', category: 'lab', unit: 'mmol/L', icon: '🔻', sort: 12 },
    { id: 'hdl_cholesterol', name: '高密度脂蛋白', category: 'lab', unit: 'mmol/L', icon: '🔺', sort: 13 },
    { id: 'triglycerides', name: '甘油三酯', category: 'lab', unit: 'mmol/L', icon: '🛢️', sort: 14 },
    
    // 身体成分
    { id: 'body_fat', name: '体脂率', category: 'body', unit: '%', icon: '👤', sort: 15 },
    { id: 'muscle_mass', name: '肌肉量', category: 'body', unit: 'kg', icon: '💪', sort: 16 },
    { id: 'visceral_fat', name: '内脏脂肪', category: 'body', unit: 'level', icon: '🎯', sort: 17 },
    
    // 运动
    { id: 'steps', name: '步数', category: 'body', unit: '步', icon: '🚶', sort: 18 },
    { id: 'sleep_hours', name: '睡眠时长', category: 'body', unit: '小时', icon: '😴', sort: 19 },
    { id: 'water_intake', name: '饮水量', category: 'body', unit: 'ml', icon: '💧', sort: 20 }
  ];

  const insertMetric = db.prepare(`
    INSERT OR IGNORE INTO metric_types 
    (id, name, category, unit, icon, is_system, sort_order)
    VALUES (?, ?, ?, ?, ?, 1, ?)
  `);

  systemMetrics.forEach(m => {
    insertMetric.run(m.id, m.name, m.category, m.unit, m.icon, m.sort);
  });
  insertMetric.finalize();

  console.log('================================');
  console.log('🎉 数据库初始化完成！');
  console.log(`📁 数据文件: ${DB_PATH}`);
});

db.close();
