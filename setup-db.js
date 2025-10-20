const { Pool } = require('pg');
const fs = require('fs');
const path = require('path');

// إعداد الاتصال بقاعدة البيانات
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgresql://localhost:5432/invoice_system",
});

async function setupDatabase() {
  const client = await pool.connect();
  
  try {
    console.log('🚀 بدء إعداد قاعدة البيانات...');
    
    // قراءة ملف SQL
    const sqlPath = path.join(__dirname, 'setup_database.sql');
    const sqlContent = fs.readFileSync(sqlPath, 'utf8');
    
    // تنفيذ SQL
    console.log('📊 إنشاء الجداول وإدراج البيانات التجريبية...');
    await client.query(sqlContent);
    
    console.log('✅ تم إعداد قاعدة البيانات بنجاح!');
    console.log('');
    console.log('📋 البيانات التجريبية المضافة:');
    console.log('👤 مستخدم: admin (كلمة المرور: 123456)');
    console.log('🏢 شركتان تجريبيتان');
    console.log('👥 3 عملاء تجريبيين');
    console.log('🤝 2 وسطاء/ممولين تجريبيين');
    console.log('');
    console.log('🎯 يمكنك الآن استخدام النظام!');
    
  } catch (error) {
    console.error('❌ خطأ في إعداد قاعدة البيانات:', error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

// تشغيل الإعداد
setupDatabase().catch(console.error);
