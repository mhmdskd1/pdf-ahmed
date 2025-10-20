import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { accountMovements, intermediaries, pdfInvoices, paymentTransactions } from '@/lib/db/schema';
import { eq, desc, sum, sql, and } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth-middleware';

// GET - جلب بيانات حسابات الوسطاء
export const GET = requirePermission('manage_finances')(async (request, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const intermediaryId = searchParams.get('intermediaryId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');

    // جلب قائمة الوسطاء للمستخدم
    const userIntermediaries = await db
      .select({
        id: intermediaries.id,
        name: intermediaries.name,
        type: intermediaries.type,
        currentBalance: intermediaries.currentBalance,
        email: intermediaries.email,
        phone: intermediaries.phone,
      })
      .from(intermediaries) // جلب جميع الوسطاء مشتركة للجميع
      .orderBy(intermediaries.name);

    if (userIntermediaries.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          intermediaries: [],
          selectedIntermediary: null,
          summary: {},
          movements: [],
          invoiceHistory: [],
        },
      });
    }

    // إذا لم يتم تحديد وسيط معين، نختار الأول
    const selectedIntermediaryId = intermediaryId || userIntermediaries[0].id;

    // التحقق من أن الوسيط المختار ينتمي للمستخدم
    const selectedIntermediary = userIntermediaries.find(i => i.id === selectedIntermediaryId);
    if (!selectedIntermediary) {
      return NextResponse.json(
        { success: false, message: 'الوسيط غير موجود' },
        { status: 404 }
      );
    }

    // بناء شروط التصفية بالتاريخ
    // إزالة قيود المستخدم لجعل البيانات مشتركة للجميع
    const conditions = [];
    if (startDate) {
      conditions.push(sql`${accountMovements.createdAt} >= ${startDate}`);
    }
    if (endDate) {
      conditions.push(sql`${accountMovements.createdAt} <= ${endDate}`);
    }
    const dateConditions = and(...conditions);

    // 1. جلب جميع الحركات للوسيط المختار
    const intermediaryMovements = await db
      .select({
        id: accountMovements.id,
        movementType: accountMovements.movementType,
        amount: accountMovements.amount,
        description: accountMovements.description,
        createdAt: accountMovements.createdAt,
        relatedType: accountMovements.relatedType,
        relatedId: accountMovements.relatedId,
      })
      .from(accountMovements)
      .where(
        and(
          dateConditions,
          eq(accountMovements.accountType, 'intermediary'),
          eq(accountMovements.accountId, selectedIntermediaryId)
        )
      )
      .orderBy(desc(accountMovements.createdAt));

    // حساب الإجماليات للوسيط المختار
    const totalCredits = intermediaryMovements
      .filter(m => m.movementType === 'credit')
      .reduce((sum, m) => sum + parseFloat(m.amount), 0);

    const totalDebits = intermediaryMovements
      .filter(m => m.movementType === 'debit')
      .reduce((sum, m) => sum + parseFloat(m.amount), 0);

    const netBalance = totalCredits - totalDebits;

    // 2. جلب تاريخ الفواتير المرتبطة بالوسيط
    const invoiceHistory = await db
      .select({
        invoiceId: pdfInvoices.id,
        invoiceNumber: pdfInvoices.invoiceNumber,
        totalAmount: pdfInvoices.totalAmount,
        paidAmount: pdfInvoices.paidAmount,
        paymentStatus: pdfInvoices.paymentStatus,
        ourPercentage: pdfInvoices.ourPercentage,
        theirPercentage: pdfInvoices.theirPercentage,
        vatRate: pdfInvoices.vatRate,
        createdAt: pdfInvoices.createdAt,
        // جلب معلومات آخر دفعة
        lastPaymentAmount: paymentTransactions.amount,
        lastPaymentType: paymentTransactions.paymentType,
        lastPaymentDate: paymentTransactions.transactionDate,
      })
      .from(pdfInvoices)
      .leftJoin(paymentTransactions, 
        and(
          eq(paymentTransactions.invoiceId, pdfInvoices.id),
          // نأخذ آخر دفعة فقط
          sql`${paymentTransactions.id} = (
            SELECT pt2.id 
            FROM payment_transactions pt2 
            WHERE pt2.invoice_id = ${pdfInvoices.id} 
            ORDER BY pt2.created_at DESC 
            LIMIT 1
          )`
        )
      )
      .where(
        and(
          // جلب جميع الفواتير مشتركة للجميع
          eq(pdfInvoices.intermediaryId, selectedIntermediaryId)
        )
      )
      .orderBy(desc(pdfInvoices.createdAt));

    // 3. حساب إجماليات جميع الوسطاء للمقارنة
    const allIntermediariesSummary = await Promise.all(
      userIntermediaries.map(async (inter) => {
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

        const credits = movements
          .filter(m => m.movementType === 'credit')
          .reduce((sum, m) => sum + parseFloat(m.amount), 0);

        const debits = movements
          .filter(m => m.movementType === 'debit')
          .reduce((sum, m) => sum + parseFloat(m.amount), 0);

        const balance = credits - debits;

        return {
          ...inter,
          totalCredits: credits,
          totalDebits: debits,
          netBalance: balance,
          owesUs: Math.max(0, balance), // ما يدين لنا
          weOwe: Math.abs(Math.min(0, balance)), // ما ندين له
        };
      })
    );

    // 4. حساب إحصائيات عامة
    const totalOwedToUs = allIntermediariesSummary
      .reduce((sum, inter) => sum + inter.owesUs, 0);
    
    const totalWeOwe = allIntermediariesSummary
      .reduce((sum, inter) => sum + inter.weOwe, 0);

    return NextResponse.json({
      success: true,
      data: {
        intermediaries: userIntermediaries,
        selectedIntermediary: selectedIntermediary,
        summary: {
          totalCredits: totalCredits,
          totalDebits: totalDebits,
          netBalance: netBalance,
          owesUs: Math.max(0, netBalance),
          weOwe: Math.abs(Math.min(0, netBalance)),
          totalOwedToUs: totalOwedToUs,
          totalWeOwe: totalWeOwe,
        },
        movements: intermediaryMovements,
        invoiceHistory: invoiceHistory,
        allIntermediariesSummary: allIntermediariesSummary,
      },
    });

  } catch (error) {
    console.error('Intermediary accounts error:', error);
    return NextResponse.json(
      { success: false, message: 'خطأ في جلب بيانات حسابات الوسطاء' },
      { status: 500 }
    );
  }
});

// POST - معالجة العمليات المختلفة (إضافة دفعة، تصفير رصيد، إلخ)
export const POST = requirePermission('manage_finances')(async (request, user) => {
  try {
    const body = await request.json();
    const { action } = body;

    switch (action) {
      case 'add-payment':
        return await handleAddPayment(body, user);
      case 'clear-balance':
        return await handleClearBalance(body, user);
      case 'manual-movement':
        return await handleManualMovement(body, user);
      default:
        return NextResponse.json(
          { success: false, message: 'نوع العملية غير مدعوم' },
          { status: 400 }
        );
    }

  } catch (error) {
    console.error('POST operation error:', error);
    return NextResponse.json(
      { success: false, message: 'خطأ في معالجة العملية' },
      { status: 500 }
    );
  }
});

// معالج إضافة دفعة
async function handleAddPayment(body: any, user: any) {
  const { intermediaryId, amount, description, paymentDate } = body;

  // التحقق من البيانات
  if (!intermediaryId || !amount) {
    return NextResponse.json(
      { success: false, message: 'معرف الوسيط والمبلغ مطلوبان' },
      { status: 400 }
    );
  }

  if (parseFloat(amount) <= 0) {
    return NextResponse.json(
      { success: false, message: 'المبلغ يجب أن يكون أكبر من صفر' },
      { status: 400 }
    );
  }

  // التحقق من وجود الوسيط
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

  // إضافة الدفعة كحركة دائنة
  await db.insert(accountMovements).values({
    userId: user.id,
    relatedId: null,
    relatedType: 'payment',
    accountType: 'intermediary',
    accountId: intermediaryId,
    movementType: 'credit',
    amount: parseFloat(amount).toString(),
    description: description || `دفعة من الوسيط ${intermediary.name}`,
    createdAt: paymentDate ? new Date(paymentDate) : new Date(),
  });

  return NextResponse.json({
    success: true,
    message: 'تم تسجيل الدفعة بنجاح',
  });
}

// معالج تصفير الرصيد
async function handleClearBalance(body: any, user: any) {
  const { intermediaryId, description } = body;

  if (!intermediaryId) {
    return NextResponse.json(
      { success: false, message: 'معرف الوسيط مطلوب' },
      { status: 400 }
    );
  }

  // التحقق من وجود الوسيط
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

  // حساب الرصيد الحالي
  const movements = await db
    .select({
      movementType: accountMovements.movementType,
      amount: accountMovements.amount,
    })
    .from(accountMovements)
    .where(
      and(
        eq(accountMovements.accountType, 'intermediary'),
        eq(accountMovements.accountId, intermediaryId)
      )
    );

  const totalCredits = movements
    .filter(m => m.movementType === 'credit')
    .reduce((sum, m) => sum + parseFloat(m.amount), 0);

  const totalDebits = movements
    .filter(m => m.movementType === 'debit')
    .reduce((sum, m) => sum + parseFloat(m.amount), 0);

  const currentBalance = totalCredits - totalDebits;

  // إذا كان الرصيد مديون لنا (موجب)، نضيف حركة دائنة لتصفيره
  // إذا كان الرصيد دائن لهم (سالب)، نضيف حركة مدينة لتصفيره
  if (currentBalance !== 0) {
    const clearanceAmount = Math.abs(currentBalance);
    const clearanceType = currentBalance > 0 ? 'credit' : 'debit';
    
    await db.insert(accountMovements).values({
      userId: user.id,
      relatedId: null,
      relatedType: 'balance_clearing',
      accountType: 'intermediary',
      accountId: intermediaryId,
      movementType: clearanceType,
      amount: clearanceAmount.toString(),
      description: description || `تصفير رصيد الوسيط ${intermediary.name}`,
    });
  }

  return NextResponse.json({
    success: true,
    message: 'تم تصفير الرصيد بنجاح',
    clearedAmount: currentBalance,
  });
}

// معالج الحركة اليدوية (الكود الأصلي)
async function handleManualMovement(body: any, user: any) {
  const { 
    intermediaryId, 
    movementType, 
    amount, 
    description 
  } = body;

  // التحقق من البيانات
  if (!intermediaryId || !movementType || !amount || !description) {
    return NextResponse.json(
      { success: false, message: 'جميع البيانات مطلوبة' },
      { status: 400 }
    );
  }

  if (!['credit', 'debit'].includes(movementType)) {
    return NextResponse.json(
      { success: false, message: 'نوع الحركة غير صحيح' },
      { status: 400 }
    );
  }

  if (parseFloat(amount) <= 0) {
    return NextResponse.json(
      { success: false, message: 'المبلغ يجب أن يكون أكبر من صفر' },
      { status: 400 }
    );
  }

  // التحقق من وجود الوسيط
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

  // إضافة الحركة
  await db.insert(accountMovements).values({
    userId: user.id,
    relatedId: null,
    relatedType: 'manual',
    accountType: 'intermediary',
    accountId: intermediaryId,
    movementType: movementType,
    amount: parseFloat(amount).toString(),
    description: `حركة يدوية: ${description}`,
  });

  return NextResponse.json({
    success: true,
    message: 'تم إضافة الحركة بنجاح',
  });
}