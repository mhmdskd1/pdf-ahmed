import { db } from '@/lib/db';
import { accountMovements, manualTransactions, companies, intermediaries } from '@/lib/db/schema';
import { eq, sum, desc, and } from 'drizzle-orm';

export interface FinancialMovement {
  accountType: 'company' | 'intermediary';
  accountId: string;
  movementType: 'credit' | 'debit';
  amount: number;
  description: string;
  relatedType: 'pdf_invoice' | 'digital_invoice' | 'transfer' | 'manual' | 'payment';
  relatedId?: string;
  userId: string;
}

export interface CompanyTransferData {
  fromCompanyId: string;
  toCompanyId: string;
  amount: number;
  description: string;
  userId: string;
}

/**
 * تسجيل حركة مالية جديدة في جدول الحركات
 */
export async function recordFinancialMovement(movement: FinancialMovement) {
  try {
    const [result] = await db.insert(accountMovements).values({
      userId: movement.userId,
      accountType: movement.accountType,
      accountId: movement.accountId,
      movementType: movement.movementType,
      amount: movement.amount.toString(),
      description: movement.description,
      relatedType: movement.relatedType,
      relatedId: movement.relatedId,
      createdAt: new Date(),
    }).returning();

    return { success: true, movement: result };
  } catch (error) {
    console.error('Error recording financial movement:', error);
    return { success: false, error: 'فشل في تسجيل الحركة المالية' };
  }
}

/**
 * تسجيل أرباح الفاتورة تلقائياً
 */
export async function recordInvoiceProfit(invoiceData: {
  invoiceId: string;
  companyId: string;
  totalAmount: number;
  ourProfit: number;
  theirAmount?: number;
  intermediaryId?: string;
  userId: string;
}) {
  const movements: FinancialMovement[] = [];

  // تسجيل ربح الشركة
  if (invoiceData.ourProfit > 0) {
    movements.push({
      accountType: 'company',
      accountId: invoiceData.companyId,
      movementType: 'credit',
      amount: invoiceData.ourProfit,
      description: `ربح من الفاتورة - المبلغ: ${invoiceData.totalAmount}€`,
      relatedType: 'pdf_invoice',
      relatedId: invoiceData.invoiceId,
      userId: invoiceData.userId,
    });
  }

  // تسجيل مستحقات الوسيط إذا وجد
  if (invoiceData.intermediaryId && invoiceData.theirAmount && invoiceData.theirAmount > 0) {
    movements.push({
      accountType: 'intermediary',
      accountId: invoiceData.intermediaryId,
      movementType: 'credit',
      amount: invoiceData.theirAmount,
      description: `مستحقات من الفاتورة - المبلغ: ${invoiceData.totalAmount}€`,
      relatedType: 'pdf_invoice',
      relatedId: invoiceData.invoiceId,
      userId: invoiceData.userId,
    });
  }

  // تسجيل جميع الحركات
  const results = [];
  for (const movement of movements) {
    const result = await recordFinancialMovement(movement);
    results.push(result);
  }

  return results;
}

/**
 * تسجيل دفعة فاتورة
 */
export async function recordInvoicePayment(paymentData: {
  invoiceId: string;
  companyId: string;
  amount: number;
  paymentMethod: string;
  userId: string;
}) {
  return await recordFinancialMovement({
    accountType: 'company',
    accountId: paymentData.companyId,
    movementType: 'credit',
    amount: paymentData.amount,
    description: `دفعة فاتورة - ${paymentData.paymentMethod}`,
    relatedType: 'payment',
    relatedId: paymentData.invoiceId,
    userId: paymentData.userId,
  });
}

/**
 * تحويل أموال بين الشركات
 */
export async function transferBetweenCompanies(transferData: CompanyTransferData) {
  try {
    // التحقق من وجود الشركات
    const [fromCompany, toCompany] = await Promise.all([
      db.select().from(companies).where(eq(companies.id, transferData.fromCompanyId)).limit(1),
      db.select().from(companies).where(eq(companies.id, transferData.toCompanyId)).limit(1)
    ]);

    if (fromCompany.length === 0 || toCompany.length === 0) {
      return { success: false, error: 'إحدى الشركات غير موجودة' };
    }

    // تسجيل الحركات المالية
    const movements = [
      // خصم من الشركة المرسلة
      {
        accountType: 'company' as const,
        accountId: transferData.fromCompanyId,
        movementType: 'debit' as const,
        amount: transferData.amount,
        description: `تحويل إلى شركة ${toCompany[0].name} - ${transferData.description}`,
        relatedType: 'transfer' as const,
        userId: transferData.userId,
      },
      // إضافة للشركة المستقبلة
      {
        accountType: 'company' as const,
        accountId: transferData.toCompanyId,
        movementType: 'credit' as const,
        amount: transferData.amount,
        description: `تحويل من شركة ${fromCompany[0].name} - ${transferData.description}`,
        relatedType: 'transfer' as const,
        userId: transferData.userId,
      }
    ];

    // تسجيل الحركات
    const movementResults = [];
    for (const movement of movements) {
      const result = await recordFinancialMovement(movement);
      movementResults.push(result);
    }

    return { 
      success: true, 
      movements: movementResults,
      fromCompany: fromCompany[0].name,
      toCompany: toCompany[0].name
    };

  } catch (error) {
    console.error('Error in company transfer:', error);
    return { success: false, error: 'فشل في تحويل الأموال' };
  }
}

/**
 * حساب رصيد شركة معينة
 */
export async function getCompanyBalance(companyId: string) {
  try {
    const movements = await db
      .select({
        movementType: accountMovements.movementType,
        amount: accountMovements.amount,
      })
      .from(accountMovements)
      .where(
        and(
          eq(accountMovements.accountType, 'company'),
          eq(accountMovements.accountId, companyId)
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
      success: true, 
      balance, 
      credits, 
      debits,
      totalMovements: movements.length 
    };

  } catch (error) {
    console.error('Error calculating company balance:', error);
    return { success: false, error: 'فشل في حساب الرصيد' };
  }
}

/**
 * حساب رصيد وسيط معين
 */
export async function getIntermediaryBalance(intermediaryId: string) {
  try {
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

    const credits = movements
      .filter(m => m.movementType === 'credit')
      .reduce((sum, m) => sum + parseFloat(m.amount), 0);

    const debits = movements
      .filter(m => m.movementType === 'debit')
      .reduce((sum, m) => sum + parseFloat(m.amount), 0);

    const balance = credits - debits;

    return { 
      success: true, 
      balance, 
      credits, 
      debits,
      totalMovements: movements.length 
    };

  } catch (error) {
    console.error('Error calculating intermediary balance:', error);
    return { success: false, error: 'فشل في حساب الرصيد' };
  }
}

/**
 * تسجيل معاملة يدوية
 */
export async function recordManualTransaction(transactionData: {
  accountType: 'company' | 'intermediary';
  accountId: string;
  transactionType: 'income' | 'expense' | 'adjustment';
  movementType: 'credit' | 'debit';
  amount: number;
  description: string;
  category?: string;
  notes?: string;
  userId: string;
}) {
  try {
    // تسجيل في جدول المعاملات اليدوية
    const [manualTx] = await db.insert(manualTransactions).values({
      userId: transactionData.userId,
      accountType: transactionData.accountType,
      accountId: transactionData.accountId,
      transactionType: transactionData.transactionType,
      movementType: transactionData.movementType,
      amount: transactionData.amount.toString(),
      description: transactionData.description,
      category: transactionData.category,
      notes: transactionData.notes,
      isApproved: true,
      approvedBy: transactionData.userId,
      createdAt: new Date(),
      approvedAt: new Date(),
    }).returning();

    // تسجيل في جدول الحركات
    const movementResult = await recordFinancialMovement({
      accountType: transactionData.accountType,
      accountId: transactionData.accountId,
      movementType: transactionData.movementType,
      amount: transactionData.amount,
      description: `معاملة يدوية: ${transactionData.description}`,
      relatedType: 'manual',
      relatedId: manualTx.id,
      userId: transactionData.userId,
    });

    return { 
      success: true, 
      transaction: manualTx, 
      movement: movementResult 
    };

  } catch (error) {
    console.error('Error recording manual transaction:', error);
    return { success: false, error: 'فشل في تسجيل المعاملة اليدوية' };
  }
}

/**
 * مزامنة البيانات التاريخية من الفواتير الموجودة
 */
export async function syncHistoricalData(userId: string) {
  try {
    // جلب الفواتير المدفوعة التي لم يتم تسجيل حركاتها بعد
    const paidInvoices = await db.query.pdfInvoices.findMany({
      where: (pdfInvoices, { eq, and, or }) => and(
        or(
          eq(pdfInvoices.paymentStatus, 'paid'),
          eq(pdfInvoices.paymentStatus, 'partial')
        )
      ),
    });

    let successCount = 0;
    let errorCount = 0;

    for (const invoice of paidInvoices) {
      try {
        // التحقق من عدم وجود حركة مسجلة لهذه الفاتورة مسبقاً
        const existingMovement = await db
          .select()
          .from(accountMovements)
          .where(
            and(
              eq(accountMovements.relatedType, 'pdf_invoice'),
              eq(accountMovements.relatedId, invoice.id)
            )
          )
          .limit(1);

        if (existingMovement.length === 0) {
          // تسجيل الأرباح للفاتورة
          await recordInvoiceProfit({
            invoiceId: invoice.id,
            companyId: invoice.companyId,
            totalAmount: parseFloat(invoice.totalAmount),
            ourProfit: parseFloat(invoice.ourProfit || '0'),
            theirAmount: parseFloat(invoice.theirAmount || '0'),
            intermediaryId: invoice.intermediaryId || undefined,
            userId: userId,
          });

          successCount++;
        }
      } catch (error) {
        console.error(`Error syncing invoice ${invoice.id}:`, error);
        errorCount++;
      }
    }

    return {
      success: true,
      message: `تمت مزامنة ${successCount} فاتورة بنجاح، ${errorCount} فواتير فشلت`,
      synced: successCount,
      errors: errorCount
    };

  } catch (error) {
    console.error('Error in historical data sync:', error);
    return { success: false, error: 'فشل في مزامنة البيانات التاريخية' };
  }
}

/**
 * إضافة دفعة من وسيط
 */
export async function addIntermediaryPayment(paymentData: {
  intermediaryId: string;
  amount: number;
  description?: string;
  paymentDate?: Date;
  userId: string;
}) {
  try {
    const movement = await recordFinancialMovement({
      accountType: 'intermediary',
      accountId: paymentData.intermediaryId,
      movementType: 'credit',
      amount: paymentData.amount,
      description: paymentData.description || `دفعة من الوسيط`,
      relatedType: 'payment',
      userId: paymentData.userId,
    });

    return movement;

  } catch (error) {
    console.error('Error adding intermediary payment:', error);
    return { success: false, error: 'فشل في تسجيل الدفعة' };
  }
}

/**
 * تصفير رصيد وسيط
 */
export async function clearIntermediaryBalance(clearanceData: {
  intermediaryId: string;
  description?: string;
  userId: string;
}) {
  try {
    // حساب الرصيد الحالي
    const balanceResult = await getIntermediaryBalance(clearanceData.intermediaryId);
    
    if (!balanceResult.success) {
      return balanceResult;
    }

    const currentBalance = balanceResult.balance;

    // إذا كان الرصيد صفر، لا حاجة لعمل شيء
    if (currentBalance === 0) {
      return { 
        success: true, 
        message: 'الرصيد صفر بالفعل',
        clearedAmount: 0 
      };
    }

    // تحديد نوع الحركة المطلوبة لتصفير الرصيد
    const clearanceAmount = Math.abs(currentBalance);
    const clearanceType = currentBalance > 0 ? 'credit' : 'debit';

    // إضافة حركة التصفير
    const clearanceMovement = await recordFinancialMovement({
      accountType: 'intermediary',
      accountId: clearanceData.intermediaryId,
      movementType: clearanceType,
      amount: clearanceAmount,
      description: clearanceData.description || `تصفير رصيد الوسيط`,
      relatedType: 'manual',
      userId: clearanceData.userId,
    });

    if (clearanceMovement.success) {
      return { 
        success: true, 
        message: 'تم تصفير الرصيد بنجاح',
        clearedAmount: currentBalance,
        clearanceMovement: clearanceMovement.movement
      };
    } else {
      return clearanceMovement;
    }

  } catch (error) {
    console.error('Error clearing intermediary balance:', error);
    return { success: false, error: 'فشل في تصفير الرصيد' };
  }
}

/**
 * حساب الأرصدة لجميع الوسطاء
 */
export async function getAllIntermediariesBalances(userId: string) {
  try {
    // جلب جميع الوسطاء
    const allIntermediaries = await db
      .select({
        id: intermediaries.id,
        name: intermediaries.name,
        type: intermediaries.type,
      })
      .from(intermediaries)
      .where(eq(intermediaries.userId, userId));

    const balances = [];

    for (const intermediary of allIntermediaries) {
      const balanceResult = await getIntermediaryBalance(intermediary.id);
      
      if (balanceResult.success) {
        balances.push({
          ...intermediary,
          balance: balanceResult.balance,
          credits: balanceResult.credits,
          debits: balanceResult.debits,
          totalMovements: balanceResult.totalMovements,
          owesUs: Math.max(0, balanceResult.balance),
          weOwe: Math.abs(Math.min(0, balanceResult.balance)),
          status: balanceResult.balance > 0 ? 'مدين لنا' : 
                 balanceResult.balance < 0 ? 'دائن له' : 'رصيد صفر',
        });
      }
    }

    // حساب الإحصائيات العامة
    const totalOwedToUs = balances.reduce((sum, b) => sum + b.owesUs, 0);
    const totalWeOwe = balances.reduce((sum, b) => sum + b.weOwe, 0);
    const netPosition = totalOwedToUs - totalWeOwe;

    return {
      success: true,
      balances,
      summary: {
        totalIntermediaries: balances.length,
        totalOwedToUs,
        totalWeOwe,
        netPosition,
        intermediariesWithPositiveBalance: balances.filter(b => b.balance > 0).length,
        intermediariesWithNegativeBalance: balances.filter(b => b.balance < 0).length,
        intermediariesWithZeroBalance: balances.filter(b => b.balance === 0).length,
      }
    };

  } catch (error) {
    console.error('Error getting all intermediaries balances:', error);
    return { success: false, error: 'فشل في حساب الأرصدة' };
  }
}

/**
 * تنسيق العملة
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('ar-EG', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
  }).format(amount);
}

/**
 * تنسيق التاريخ
 */
export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('ar-EG', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}