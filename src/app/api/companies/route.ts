import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-middleware';
import { db } from '@/lib/db';
import { companies, companyPaymentMethods, clients } from '@/lib/db/schema';
import { eq, ilike, and } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

export const GET = requireAuth(async (request, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');

    let query = db
      .select({
        id: companies.id,
        userId: companies.userId,
        name: companies.name,
        address: companies.address,
        logo: companies.logo,
        logoPosition: companies.logoPosition,
        emailInfo: companies.emailInfo,
        emailConfig: companies.emailConfig,
        createdAt: companies.createdAt,
        updatedAt: companies.updatedAt,
      })
      .from(companies);

    // Add search filter if provided
    if (search) {
      query = query.where(ilike(companies.name, `%${search}%`));
    }

    const companiesList = await query;

    // Get payment methods for each company
    const companiesWithPaymentMethods = await Promise.all(
      companiesList.map(async (company) => {
        const paymentMethods = await db
          .select({
            id: companyPaymentMethods.id,
            bankName: companyPaymentMethods.bankName,
            ourIban: companyPaymentMethods.ourIban,
            clientId: companyPaymentMethods.clientId,
            clientBankName: companyPaymentMethods.clientBankName,
            clientAccountNumber: companyPaymentMethods.clientAccountNumber,
            accountType: companyPaymentMethods.accountType,
            invoicePrefix: companyPaymentMethods.invoicePrefix,
            lastInvoiceNumber: companyPaymentMethods.lastInvoiceNumber,
            createdAt: companyPaymentMethods.createdAt,
          })
          .from(companyPaymentMethods)
          .where(eq(companyPaymentMethods.companyId, company.id));

        return {
          ...company,
          paymentMethods,
        };
      })
    );

    return NextResponse.json({
      success: true,
      companies: companiesWithPaymentMethods,
      message: 'تم جلب قائمة الشركات بنجاح',
      count: companiesWithPaymentMethods.length
    });

  } catch (error) {
    console.error('خطأ في جلب الشركات:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في جلب قائمة الشركات',
      message: 'حدث خطأ أثناء جلب البيانات'
    }, { status: 500 });
  }
});

export const POST = requireAuth(async (request, user) => {
  try {
    const body = await request.json();
    
    // التحقق من البيانات المطلوبة
    if (!body.name || !body.address) {
      return NextResponse.json({
        success: false,
        error: 'بيانات مفقودة',
        message: 'اسم الشركة والعنوان مطلوبان'
      }, { status: 400 });
    }

    // إنشاء الشركة الجديدة
    const companyId = uuidv4();
    const now = new Date();

    const [newCompany] = await db.insert(companies).values({
      id: companyId,
      userId: user.id,
      name: body.name,
      address: body.address,
      logo: body.logo,
      logoPosition: body.logoPosition,
      emailInfo: body.emailInfo,
      emailConfig: body.emailConfig,
      createdAt: now,
      updatedAt: now,
    }).returning();

    // إضافة طرق الدفع إذا كانت موجودة
    if (body.paymentMethods && Array.isArray(body.paymentMethods)) {
      for (const paymentMethod of body.paymentMethods) {
        await db.insert(companyPaymentMethods).values({
          id: uuidv4(),
          companyId: companyId,
          bankName: paymentMethod.bankName,
          ourIban: paymentMethod.ourIban,
          clientId: paymentMethod.clientId,
          clientBankName: paymentMethod.clientBankName,
          clientAccountNumber: paymentMethod.clientAccountNumber,
          accountType: paymentMethod.accountType || 'iban',
          invoicePrefix: paymentMethod.invoicePrefix,
          lastInvoiceNumber: paymentMethod.lastInvoiceNumber || 0,
          createdAt: now,
        });
      }
    }

    // جلب الشركة مع طرق الدفع
    const paymentMethodsList = await db
      .select()
      .from(companyPaymentMethods)
      .where(eq(companyPaymentMethods.companyId, companyId));

    const companyWithPaymentMethods = {
      ...newCompany,
      paymentMethods: paymentMethodsList,
    };

    return NextResponse.json({
      success: true,
      company: companyWithPaymentMethods,
      message: 'تم إضافة الشركة بنجاح'
    }, { status: 201 });

  } catch (error) {
    console.error('خطأ في إنشاء الشركة:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في إنشاء الشركة',
      message: 'حدث خطأ أثناء حفظ البيانات'
    }, { status: 500 });
  }
});

export const PUT = requireAuth(async (request, user) => {
  try {
    const body = await request.json();
    
    if (!body.id) {
      return NextResponse.json({
        success: false,
        error: 'معرف الشركة مطلوب',
        message: 'لا يمكن التحديث بدون معرف الشركة'
      }, { status: 400 });
    }

    // التحقق من وجود الشركة
    const [existingCompany] = await db
      .select()
      .from(companies)
      .where(eq(companies.id, body.id))
      .limit(1);

    if (!existingCompany) {
      return NextResponse.json({
        success: false,
        error: 'الشركة غير موجودة',
        message: 'الشركة المطلوب تحديثها غير موجودة'
      }, { status: 404 });
    }

    // تحديث بيانات الشركة
    const [updatedCompany] = await db
      .update(companies)
      .set({
        name: body.name,
        address: body.address,
        logo: body.logo,
        logoPosition: body.logoPosition,
        emailInfo: body.emailInfo,
        emailConfig: body.emailConfig,
        updatedAt: new Date(),
      })
      .where(eq(companies.id, body.id))
      .returning();

    // حذف طرق الدفع القديمة
    await db
      .delete(companyPaymentMethods)
      .where(eq(companyPaymentMethods.companyId, body.id));

    // إضافة طرق الدفع الجديدة
    if (body.paymentMethods && Array.isArray(body.paymentMethods)) {
      for (const paymentMethod of body.paymentMethods) {
        await db.insert(companyPaymentMethods).values({
          id: uuidv4(),
          companyId: body.id,
          bankName: paymentMethod.bankName,
          ourIban: paymentMethod.ourIban,
          clientId: paymentMethod.clientId,
          clientBankName: paymentMethod.clientBankName,
          clientAccountNumber: paymentMethod.clientAccountNumber,
          accountType: paymentMethod.accountType || 'iban',
          invoicePrefix: paymentMethod.invoicePrefix,
          lastInvoiceNumber: paymentMethod.lastInvoiceNumber || 0,
          createdAt: new Date(),
        });
      }
    }

    // جلب الشركة مع طرق الدفع المحدثة
    const paymentMethodsList = await db
      .select()
      .from(companyPaymentMethods)
      .where(eq(companyPaymentMethods.companyId, body.id));

    const companyWithPaymentMethods = {
      ...updatedCompany,
      paymentMethods: paymentMethodsList,
    };

    return NextResponse.json({
      success: true,
      company: companyWithPaymentMethods,
      message: 'تم تحديث بيانات الشركة بنجاح'
    });

  } catch (error) {
    console.error('خطأ في تحديث الشركة:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في تحديث الشركة',
      message: 'حدث خطأ أثناء تحديث البيانات'
    }, { status: 500 });
  }
});

export const DELETE = requireAuth(async (request, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const companyId = searchParams.get('id');

    if (!companyId) {
      return NextResponse.json({
        success: false,
        error: 'معرف الشركة مطلوب',
        message: 'لا يمكن الحذف بدون معرف الشركة'
      }, { status: 400 });
    }

    // التحقق من وجود الشركة
    const [existingCompany] = await db
      .select()
      .from(companies)
      .where(eq(companies.id, companyId))
      .limit(1);

    if (!existingCompany) {
      return NextResponse.json({
        success: false,
        error: 'الشركة غير موجودة',
        message: 'الشركة المطلوب حذفها غير موجودة'
      }, { status: 404 });
    }

    // حذف طرق الدفع أولاً (cascade delete سيحدث هذا تلقائياً ولكن للتأكيد)
    await db
      .delete(companyPaymentMethods)
      .where(eq(companyPaymentMethods.companyId, companyId));

    // حذف الشركة
    await db
      .delete(companies)
      .where(eq(companies.id, companyId));

    return NextResponse.json({
      success: true,
      message: 'تم حذف الشركة بنجاح'
    });

  } catch (error) {
    console.error('خطأ في حذف الشركة:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في حذف الشركة',
      message: 'حدث خطأ أثناء حذف البيانات'
    }, { status: 500 });
  }
});
