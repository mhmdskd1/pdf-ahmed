import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { accountMovements, companies, intermediaries, pdfInvoices, paymentTransactions, companyTransfers, intermediaryClaims } from '@/lib/db/schema';
import { eq, desc, sum, sql, and, or } from 'drizzle-orm';
import { requirePermission } from '@/lib/auth-middleware';
import { 
  getCompanyBalance, 
  getIntermediaryBalance, 
  recordManualTransaction,
  transferBetweenCompanies,
  syncHistoricalData 
} from '@/lib/finance-utils';

// GET - جلب بيانات صندوق الشركة
export const GET = requirePermission('manage_finances')(async (request, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const companyId = searchParams.get('companyId');
    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const action = searchParams.get('action'); // للعمليات المختلفة

    // جلب قائمة الشركات للمستخدم
    const userCompanies = await db
      .select({
        id: companies.id,
        name: companies.name,
      })
      .from(companies) // جلب جميع الشركات مشتركة للجميع
      .orderBy(companies.name);

    if (userCompanies.length === 0) {
      return NextResponse.json({
        success: true,
        data: {
          companies: [],
          summary: {},
          movements: [],
          receivables: [],
        },
      });
    }

    // إذا كان المطلوب مزامنة البيانات التاريخية
    if (action === 'sync_historical') {
      const syncResult = await syncHistoricalData(user.id);
      return NextResponse.json({
        success: syncResult.success,
        message: syncResult.success ? syncResult.message : syncResult.error,
        data: syncResult
      });
    }

    // إذا لم يتم تحديد شركة معينة، نختار الأولى
    const selectedCompanyId = companyId || userCompanies[0].id;

    // التحقق من أن الشركة المختارة تنتمي للمستخدم
    const selectedCompany = userCompanies.find(c => c.id === selectedCompanyId);
    if (!selectedCompany) {
      return NextResponse.json(
        { success: false, message: 'الشركة غير موجودة' },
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

    // 1. جلب إجمالي الأرباح والأرصدة للشركة
    const companyMovements = await db
      .select({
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
          eq(accountMovements.accountType, 'company'),
          eq(accountMovements.accountId, selectedCompanyId)
        )
      )
      .orderBy(desc(accountMovements.createdAt));

    // حساب الإجماليات
    const totalCredits = companyMovements
      .filter(m => m.movementType === 'credit')
      .reduce((sum, m) => sum + parseFloat(m.amount), 0);

    const totalDebits = companyMovements
      .filter(m => m.movementType === 'debit')
      .reduce((sum, m) => sum + parseFloat(m.amount), 0);

    const netBalance = totalCredits - totalDebits;

    // 2. جلب المطالبات من الوسطاء (ما يدينون لنا به)
    const intermediaryDebts = await db
      .select({
        intermediaryId: accountMovements.accountId,
        intermediaryName: intermediaries.name,
        movementType: accountMovements.movementType,
        amount: accountMovements.amount,
        description: accountMovements.description,
        createdAt: accountMovements.createdAt,
      })
      .from(accountMovements)
      .leftJoin(intermediaries, eq(accountMovements.accountId, intermediaries.id))
      .where(
        and(
          dateConditions,
          eq(accountMovements.accountType, 'intermediary')
        )
      )
      .orderBy(desc(accountMovements.createdAt));

    // تجميع المطالبات حسب الوسيط
    const intermediaryBalances = intermediaryDebts.reduce((acc: any, movement) => {
      const key = movement.intermediaryId;
      if (!acc[key]) {
        acc[key] = {
          intermediaryId: movement.intermediaryId,
          intermediaryName: movement.intermediaryName || 'غير محدد',
          totalCredits: 0,
          totalDebits: 0,
          netBalance: 0,
          movements: [],
        };
      }

      acc[key].movements.push(movement);
      
      if (movement.movementType === 'credit') {
        acc[key].totalCredits += parseFloat(movement.amount);
      } else {
        acc[key].totalDebits += parseFloat(movement.amount);
      }
      
      acc[key].netBalance = acc[key].totalCredits - acc[key].totalDebits;
      return acc;
    }, {});

    // 3. جلب آخر الفواتير المسددة للشركة
    const recentInvoices = await db
      .select({
        id: pdfInvoices.id,
        invoiceNumber: pdfInvoices.invoiceNumber,
        totalAmount: pdfInvoices.totalAmount,
        paidAmount: pdfInvoices.paidAmount,
        paymentStatus: pdfInvoices.paymentStatus,
        createdAt: pdfInvoices.createdAt,
        ourPercentage: pdfInvoices.ourPercentage,
        theirPercentage: pdfInvoices.theirPercentage,
        vatRate: pdfInvoices.vatRate,
      })
      .from(pdfInvoices)
      .where(
        and(
          // جلب جميع الفواتير مشتركة للجميع
          eq(pdfInvoices.companyId, selectedCompanyId),
          sql`${pdfInvoices.paymentStatus} IN ('paid', 'partial')`
        )
      )
      .orderBy(desc(pdfInvoices.createdAt))
      .limit(10);

    // 4. جلب التحويلات الأخيرة
    const recentTransfers = await db
      .select({
        id: companyTransfers.id,
        fromCompanyId: companyTransfers.fromCompanyId,
        toCompanyId: companyTransfers.toCompanyId,
        amount: companyTransfers.amount,
        description: companyTransfers.description,
        status: companyTransfers.status,
        createdAt: companyTransfers.createdAt,
      })
      .from(companyTransfers)
      .where(
        or(
          eq(companyTransfers.fromCompanyId, selectedCompanyId),
          eq(companyTransfers.toCompanyId, selectedCompanyId)
        )
      )
      .orderBy(desc(companyTransfers.createdAt))
      .limit(10);

    // 5. جلب المطالبات النشطة
    const activeClaims = await db
      .select({
        id: intermediaryClaims.id,
        intermediaryId: intermediaryClaims.intermediaryId,
        claimType: intermediaryClaims.claimType,
        amount: intermediaryClaims.amount,
        description: intermediaryClaims.description,
        status: intermediaryClaims.status,
        dueDate: intermediaryClaims.dueDate,
        createdAt: intermediaryClaims.createdAt,
      })
      .from(intermediaryClaims)
      .leftJoin(intermediaries, eq(intermediaryClaims.intermediaryId, intermediaries.id))
      .where(
        and(
          eq(intermediaryClaims.companyId, selectedCompanyId),
          sql`${intermediaryClaims.status} IN ('pending', 'approved')`
        )
      )
      .orderBy(desc(intermediaryClaims.createdAt))
      .limit(20);

    // 6. حساب الأرصدة لجميع الشركات
    const allCompaniesBalances = await Promise.all(
      userCompanies.map(async (company) => {
        const balanceResult = await getCompanyBalance(company.id);
        return {
          id: company.id,
          name: company.name,
          balance: balanceResult.success ? balanceResult.balance : 0,
          credits: balanceResult.success ? balanceResult.credits : 0,
          debits: balanceResult.success ? balanceResult.debits : 0,
        };
      })
    );

    return NextResponse.json({
      success: true,
      data: {
        companies: userCompanies,
        selectedCompany: selectedCompany,
        summary: {
          totalProfits: totalCredits,
          totalDebits: totalDebits,
          netBalance: netBalance,
          totalIntermediaryDebt: Object.values(intermediaryBalances)
            .reduce((sum: number, int: any) => sum + Math.max(0, int.netBalance), 0), // فقط الأرصدة الموجبة (ما يدينون لنا)
          totalOurDebt: Object.values(intermediaryBalances)
            .reduce((sum: number, int: any) => sum + Math.abs(Math.min(0, int.netBalance)), 0), // فقط الأرصدة السالبة (ما ندين لهم)
        },
        movements: companyMovements,
        intermediaryBalances: Object.values(intermediaryBalances),
        recentInvoices: recentInvoices,
        recentTransfers: recentTransfers,
        activeClaims: activeClaims,
        allCompaniesBalances: allCompaniesBalances,
      },
    });

  } catch (error) {
    console.error('Company fund error:', error);
    return NextResponse.json(
      { success: false, message: 'خطأ في جلب بيانات الصندوق' },
      { status: 500 }
    );
  }
});

// POST - العمليات المالية الجديدة
export const POST = requirePermission('manage_finances')(async (request, user) => {
  try {
    const body = await request.json();
    const { action, ...data } = body;

    switch (action) {
      case 'manual_transaction':
        return await handleManualTransaction(data, user);
      
      case 'company_transfer':
        return await handleCompanyTransfer(data, user);
      
      case 'intermediary_claim':
        return await handleIntermediaryClaim(data, user);
      
      case 'sync_data':
        return await handleSyncData(user);
      
      default:
        return NextResponse.json(
          { success: false, message: 'عملية غير معروفة' },
          { status: 400 }
        );
    }

  } catch (error) {
    console.error('Company fund POST error:', error);
    return NextResponse.json(
      { success: false, message: 'خطأ في تنفيذ العملية' },
      { status: 500 }
    );
  }
});

// معالج المعاملات اليدوية
async function handleManualTransaction(data: any, user: any) {
  const { accountType, accountId, transactionType, movementType, amount, description, category, notes } = data;

  if (!accountType || !accountId || !transactionType || !movementType || !amount || !description) {
    return NextResponse.json(
      { success: false, message: 'بيانات غير مكتملة' },
      { status: 400 }
    );
  }

  const result = await recordManualTransaction({
    accountType,
    accountId,
    transactionType,
    movementType,
    amount: parseFloat(amount),
    description,
    category,
    notes,
    userId: user.id,
  });

  return NextResponse.json(result);
}

// معالج التحويلات بين الشركات
async function handleCompanyTransfer(data: any, user: any) {
  const { fromCompanyId, toCompanyId, amount, description } = data;

  if (!fromCompanyId || !toCompanyId || !amount || !description) {
    return NextResponse.json(
      { success: false, message: 'بيانات التحويل غير مكتملة' },
      { status: 400 }
    );
  }

  if (fromCompanyId === toCompanyId) {
    return NextResponse.json(
      { success: false, message: 'لا يمكن التحويل إلى نفس الشركة' },
      { status: 400 }
    );
  }

  const result = await transferBetweenCompanies({
    fromCompanyId,
    toCompanyId,
    amount: parseFloat(amount),
    description,
    userId: user.id,
  });

  return NextResponse.json(result);
}

// معالج مطالبات الوسطاء
async function handleIntermediaryClaim(data: any, user: any) {
  const { companyId, intermediaryId, claimType, amount, description, dueDate, notes } = data;

  if (!companyId || !intermediaryId || !claimType || !amount || !description) {
    return NextResponse.json(
      { success: false, message: 'بيانات المطالبة غير مكتملة' },
      { status: 400 }
    );
  }

  try {
    const [claim] = await db.insert(intermediaryClaims).values({
      userId: user.id,
      companyId,
      intermediaryId,
      claimType,
      amount: amount.toString(),
      description,
      status: 'pending',
      dueDate: dueDate ? new Date(dueDate) : null,
      notes,
      createdAt: new Date(),
      updatedAt: new Date(),
    }).returning();

    return NextResponse.json({
      success: true,
      message: 'تم إنشاء المطالبة بنجاح',
      claim
    });

  } catch (error) {
    console.error('Error creating intermediary claim:', error);
    return NextResponse.json(
      { success: false, message: 'فشل في إنشاء المطالبة' },
      { status: 500 }
    );
  }
}

// معالج مزامنة البيانات
async function handleSyncData(user: any) {
  const result = await syncHistoricalData(user.id);
  return NextResponse.json(result);
}