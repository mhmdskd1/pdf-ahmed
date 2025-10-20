import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { accountMovements, intermediaries, pdfInvoices, paymentTransactions } from '@/lib/db/schema';
import { eq, desc, sum, sql, and, gte, lte } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth-middleware';

// GET - جلب التقارير الشاملة للوسطاء
export const GET = requirePermission('manage_finances')(async (request, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const reportType = searchParams.get('type') || 'comprehensive';
    const intermediaryId = searchParams.get('intermediaryId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const period = searchParams.get('period'); // daily, weekly, monthly

    // بناء شروط التصفية بالتاريخ
    const conditions = [];
    if (startDate) {
      conditions.push(gte(accountMovements.createdAt, new Date(startDate)));
    }
    if (endDate) {
      conditions.push(lte(accountMovements.createdAt, new Date(endDate)));
    }
    const dateConditions = and(...conditions);

    switch (reportType) {
      case 'comprehensive':
        return await generateComprehensiveReport(dateConditions);
      case 'individual':
        if (!intermediaryId) {
          return NextResponse.json(
            { success: false, message: 'معرف الوسيط مطلوب للتقرير الفردي' },
            { status: 400 }
          );
        }
        return await generateIndividualReport(intermediaryId, dateConditions, period);
      case 'balances':
        return await generateBalancesReport(dateConditions);
      case 'payments':
        return await generatePaymentsReport(dateConditions, intermediaryId);
      default:
        return NextResponse.json(
          { success: false, message: 'نوع التقرير غير مدعوم' },
          { status: 400 }
        );
    }

  } catch (error) {
    console.error('Reports error:', error);
    return NextResponse.json(
      { success: false, message: 'خطأ في إنشاء التقرير' },
      { status: 500 }
    );
  }
});

// تقرير شامل لجميع الوسطاء
async function generateComprehensiveReport(dateConditions: any) {
  // جلب جميع الوسطاء
  const allIntermediaries = await db
    .select({
      id: intermediaries.id,
      name: intermediaries.name,
      type: intermediaries.type,
      email: intermediaries.email,
      phone: intermediaries.phone,
    })
    .from(intermediaries)
    .orderBy(intermediaries.name);

  // حساب الأرصدة لكل وسيط
  const intermediaryBalances = await Promise.all(
    allIntermediaries.map(async (inter) => {
      const movements = await db
        .select({
          movementType: accountMovements.movementType,
          amount: accountMovements.amount,
          createdAt: accountMovements.createdAt,
        })
        .from(accountMovements)
        .where(
          and(
            dateConditions,
            eq(accountMovements.accountType, 'intermediary'),
            eq(accountMovements.accountId, inter.id)
          )
        );

      const totalCredits = movements
        .filter(m => m.movementType === 'credit')
        .reduce((sum, m) => sum + parseFloat(m.amount), 0);

      const totalDebits = movements
        .filter(m => m.movementType === 'debit')
        .reduce((sum, m) => sum + parseFloat(m.amount), 0);

      const balance = totalCredits - totalDebits;

      // إحصائيات إضافية
      const totalMovements = movements.length;
      const lastMovementDate = movements.length > 0 
        ? movements.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())[0].createdAt
        : null;

      return {
        ...inter,
        totalCredits,
        totalDebits,
        balance,
        owesUs: Math.max(0, balance), // ما يدين لنا
        weOwe: Math.abs(Math.min(0, balance)), // ما ندين له
        totalMovements,
        lastMovementDate,
        status: balance > 0 ? 'مدين لنا' : balance < 0 ? 'دائن له' : 'رصيد صفر',
      };
    })
  );

  // إحصائيات عامة
  const totalOwedToUs = intermediaryBalances.reduce((sum, inter) => sum + inter.owesUs, 0);
  const totalWeOwe = intermediaryBalances.reduce((sum, inter) => sum + inter.weOwe, 0);
  const netPosition = totalOwedToUs - totalWeOwe;

  return NextResponse.json({
    success: true,
    data: {
      reportType: 'comprehensive',
      generatedAt: new Date().toISOString(),
      summary: {
        totalIntermediaries: allIntermediaries.length,
        totalOwedToUs,
        totalWeOwe,
        netPosition,
        intermediariesWithPositiveBalance: intermediaryBalances.filter(i => i.balance > 0).length,
        intermediariesWithNegativeBalance: intermediaryBalances.filter(i => i.balance < 0).length,
        intermediariesWithZeroBalance: intermediaryBalances.filter(i => i.balance === 0).length,
      },
      intermediaries: intermediaryBalances,
    },
  });
}

// تقرير فردي لوسيط معين
async function generateIndividualReport(intermediaryId: string, dateConditions: any, period?: string) {
  // جلب بيانات الوسيط
  const [intermediary] = await db
    .select()
    .from(intermediaries)
    .where(eq(intermediaries.id, intermediaryId))
    .limit(1);

  if (!intermediary) {
    return NextResponse.json(
      { success: false, message: 'الوسيط غير موجود' },
      { status: 404 }
    );
  }

  // جلب جميع الحركات للوسيط
  const movements = await db
    .select({
      id: accountMovements.id,
      movementType: accountMovements.movementType,
      amount: accountMovements.amount,
      description: accountMovements.description,
      relatedType: accountMovements.relatedType,
      createdAt: accountMovements.createdAt,
    })
    .from(accountMovements)
    .where(
      and(
        dateConditions,
        eq(accountMovements.accountType, 'intermediary'),
        eq(accountMovements.accountId, intermediaryId)
      )
    )
    .orderBy(desc(accountMovements.createdAt));

  // تجميع البيانات حسب الفترة إذا طُلب ذلك
  let groupedData = null;
  if (period && movements.length > 0) {
    groupedData = groupMovementsByPeriod(movements, period);
  }

  // حساب الإحصائيات
  const totalCredits = movements
    .filter(m => m.movementType === 'credit')
    .reduce((sum, m) => sum + parseFloat(m.amount), 0);

  const totalDebits = movements
    .filter(m => m.movementType === 'debit')
    .reduce((sum, m) => sum + parseFloat(m.amount), 0);

  const balance = totalCredits - totalDebits;

  // إحصائيات بأنواع الحركات
  const movementsByType = movements.reduce((acc, movement) => {
    const type = movement.relatedType;
    if (!acc[type]) {
      acc[type] = { count: 0, totalAmount: 0 };
    }
    acc[type].count++;
    acc[type].totalAmount += parseFloat(movement.amount);
    return acc;
  }, {} as Record<string, { count: number; totalAmount: number }>);

  return NextResponse.json({
    success: true,
    data: {
      reportType: 'individual',
      intermediary,
      period: {
        start: dateConditions ? 'محدد بالتصفية' : 'غير محدد',
        end: dateConditions ? 'محدد بالتصفية' : 'غير محدد',
      },
      summary: {
        totalCredits,
        totalDebits,
        balance,
        owesUs: Math.max(0, balance),
        weOwe: Math.abs(Math.min(0, balance)),
        totalMovements: movements.length,
        status: balance > 0 ? 'مدين لنا' : balance < 0 ? 'دائن له' : 'رصيد صفر',
      },
      movements,
      movementsByType,
      groupedData,
      generatedAt: new Date().toISOString(),
    },
  });
}

// تقرير الأرصدة السريع
async function generateBalancesReport(dateConditions: any) {
  const allIntermediaries = await db
    .select({
      id: intermediaries.id,
      name: intermediaries.name,
      type: intermediaries.type,
    })
    .from(intermediaries)
    .orderBy(intermediaries.name);

  const balances = await Promise.all(
    allIntermediaries.map(async (inter) => {
      const movements = await db
        .select({
          movementType: accountMovements.movementType,
          amount: accountMovements.amount,
        })
        .from(accountMovements)
        .where(
          and(
            dateConditions,
            eq(accountMovements.accountType, 'intermediary'),
            eq(accountMovements.accountId, inter.id)
          )
        );

      const totalCredits = movements
        .filter(m => m.movementType === 'credit')
        .reduce((sum, m) => sum + parseFloat(m.amount), 0);

      const totalDebits = movements
        .filter(m => m.movementType === 'debit')
        .reduce((sum, m) => sum + parseFloat(m.amount), 0);

      const balance = totalCredits - totalDebits;

      return {
        ...inter,
        balance,
        owesUs: Math.max(0, balance),
        weOwe: Math.abs(Math.min(0, balance)),
        status: balance > 0 ? 'مدين لنا' : balance < 0 ? 'دائن له' : 'رصيد صفر',
      };
    })
  );

  return NextResponse.json({
    success: true,
    data: {
      reportType: 'balances',
      balances: balances.filter(b => b.balance !== 0), // عرض الأرصدة غير الصفرية فقط
      summary: {
        totalOwedToUs: balances.reduce((sum, b) => sum + b.owesUs, 0),
        totalWeOwe: balances.reduce((sum, b) => sum + b.weOwe, 0),
      },
      generatedAt: new Date().toISOString(),
    },
  });
}

// تقرير الدفعات
async function generatePaymentsReport(dateConditions: any, intermediaryId?: string) {
  const whereCondition = and(
    dateConditions,
    eq(accountMovements.accountType, 'intermediary'),
    eq(accountMovements.relatedType, 'payment'),
    intermediaryId ? eq(accountMovements.accountId, intermediaryId) : undefined
  );

  const payments = await db
    .select({
      id: accountMovements.id,
      accountId: accountMovements.accountId,
      amount: accountMovements.amount,
      description: accountMovements.description,
      createdAt: accountMovements.createdAt,
    })
    .from(accountMovements)
    .where(whereCondition)
    .orderBy(desc(accountMovements.createdAt));

  // جلب أسماء الوسطاء
  const intermediaryNames = await db
    .select({
      id: intermediaries.id,
      name: intermediaries.name,
    })
    .from(intermediaries);

  const nameMap = intermediaryNames.reduce((acc, inter) => {
    acc[inter.id] = inter.name;
    return acc;
  }, {} as Record<string, string>);

  const paymentsWithNames = payments.map(payment => ({
    ...payment,
    intermediaryName: nameMap[payment.accountId] || 'غير معروف',
  }));

  const totalPayments = payments.reduce((sum, p) => sum + parseFloat(p.amount), 0);

  return NextResponse.json({
    success: true,
    data: {
      reportType: 'payments',
      payments: paymentsWithNames,
      summary: {
        totalPayments,
        paymentsCount: payments.length,
      },
      generatedAt: new Date().toISOString(),
    },
  });
}

// دالة تجميع الحركات حسب الفترة
function groupMovementsByPeriod(movements: any[], period: string) {
  const grouped = movements.reduce((acc, movement) => {
    const date = new Date(movement.createdAt);
    let key = '';

    switch (period) {
      case 'daily':
        key = date.toISOString().split('T')[0]; // YYYY-MM-DD
        break;
      case 'weekly':
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        key = weekStart.toISOString().split('T')[0];
        break;
      case 'monthly':
        key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        break;
      default:
        key = date.toISOString().split('T')[0];
    }

    if (!acc[key]) {
      acc[key] = {
        period: key,
        movements: [],
        totalCredits: 0,
        totalDebits: 0,
      };
    }

    acc[key].movements.push(movement);
    if (movement.movementType === 'credit') {
      acc[key].totalCredits += parseFloat(movement.amount);
    } else {
      acc[key].totalDebits += parseFloat(movement.amount);
    }

    return acc;
  }, {} as Record<string, any>);

  return Object.values(grouped).sort((a: any, b: any) => b.period.localeCompare(a.period));
}