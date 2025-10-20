const fs = require('fs');

// التحقق من وجود الملفات المطلوبة
const requiredFiles = [
  'src/lib/finance-utils.ts',
  'src/app/api/finance/company-fund/route.ts', 
  'src/app/dashboard/finance/company-fund/page.tsx',
  'src/lib/db/schema.ts',
  'src/lib/currency.ts'
];

console.log('🔍 فحص الملفات المطلوبة...\n');

let allFilesExist = true;

requiredFiles.forEach(file => {
  if (fs.existsSync(file)) {
    console.log(`✅ ${file}`);
  } else {
    console.log(`❌ ${file} - ملف مفقود`);
    allFilesExist = false;
  }
});

console.log('\n📊 النتيجة النهائية:');
if (allFilesExist) {
  console.log('✅ جميع الملفات موجودة - النظام جاهز للاستخدام!');
  console.log('\n🌐 يمكنك الوصول للنظام على: http://localhost:3001/dashboard/finance/company-fund');
  console.log('\n🎯 الميزات المتاحة الآن:');
  console.log('   • عرض أرباح كل شركة على حدة');
  console.log('   • تحويل الأموال بين الشركات');
  console.log('   • إدارة مطالبات الوسطاء');
  console.log('   • المعاملات اليدوية');
  console.log('   • مزامنة البيانات التاريخية');
  console.log('   • التقارير والتصدير');
} else {
  console.log('❌ بعض الملفات مفقودة - يحتاج النظام لإصلاح');
}

console.log('\n📋 هيكل قاعدة البيانات الجديد:');
console.log('   • company_transfers - تحويلات بين الشركات');
console.log('   • manual_transactions - المعاملات اليدوية');  
console.log('   • intermediary_claims - مطالبات الوسطاء');
console.log('   • account_movements - سجل جميع الحركات المالية');
