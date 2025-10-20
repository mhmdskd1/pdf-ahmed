import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-middleware';
import { db } from '@/lib/db';
import { companies } from '@/lib/db/schema';
import { eq, and, like } from 'drizzle-orm';

export const GET = requireAuth(async (request, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');

    let query = db.select().from(companies).where(eq(companies.userId, user.id));

    if (search) {
      const searchLower = `%${search.toLowerCase()}%`;
      query = db.select().from(companies).where(
        and(
          eq(companies.userId, user.id),
          like(companies.name, searchLower)
        )
      );
    } else {
      query = db.select().from(companies).where(eq(companies.userId, user.id));
    }

    const result = await query;

    return NextResponse.json({
      success: true,
      companies: result,
      message: 'تم جلب قائمة الشركات بنجاح',
      count: result.length
    });

  } catch (error) {
    console.error('خطأ في جلب الشركات:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في جلب قائمة الشركات',
      message: 'حدث خطأ أثناء جلب البيانات من قاعدة البيانات'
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
    const newCompany = await db.insert(companies).values({
      userId: user.id,
      name: body.name,
      address: body.address,
      logo: body.logo || null,
      logoPosition: body.logoPosition || null,
      emailInfo: body.emailInfo || null,
      emailConfig: body.emailConfig || null
    }).returning();

    return NextResponse.json({
      success: true,
      company: newCompany[0],
      message: 'تم إضافة الشركة بنجاح'
    });

  } catch (error) {
    console.error('خطأ في إضافة الشركة:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في إضافة الشركة',
      message: 'حدث خطأ أثناء حفظ البيانات في قاعدة البيانات'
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

    // التحقق من أن الشركة تخص المستخدم الحالي
    const existingCompany = await db.select().from(companies)
      .where(and(eq(companies.id, body.id), eq(companies.userId, user.id)))
      .limit(1);

    if (existingCompany.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'الشركة غير موجودة',
        message: 'الشركة المطلوب تحديثها غير موجودة أو لا تملك صلاحية تعديلها'
      }, { status: 404 });
    }

    // تحديث بيانات الشركة
    const updatedCompany = await db.update(companies)
      .set({
        name: body.name,
        address: body.address,
        logo: body.logo || null,
        logoPosition: body.logoPosition || null,
        emailInfo: body.emailInfo || null,
        emailConfig: body.emailConfig || null,
        updatedAt: new Date()
      })
      .where(and(eq(companies.id, body.id), eq(companies.userId, user.id)))
      .returning();

    return NextResponse.json({
      success: true,
      company: updatedCompany[0],
      message: 'تم تحديث بيانات الشركة بنجاح'
    });

  } catch (error) {
    console.error('خطأ في تحديث الشركة:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في تحديث الشركة',
      message: 'حدث خطأ أثناء تحديث البيانات في قاعدة البيانات'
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

    // التحقق من أن الشركة تخص المستخدم الحالي
    const existingCompany = await db.select().from(companies)
      .where(and(eq(companies.id, companyId), eq(companies.userId, user.id)))
      .limit(1);

    if (existingCompany.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'الشركة غير موجودة',
        message: 'الشركة المطلوب حذفها غير موجودة أو لا تملك صلاحية حذفها'
      }, { status: 404 });
    }

    // حذف الشركة
    await db.delete(companies)
      .where(and(eq(companies.id, companyId), eq(companies.userId, user.id)));

    return NextResponse.json({
      success: true,
      message: 'تم حذف الشركة بنجاح'
    });

  } catch (error) {
    console.error('خطأ في حذف الشركة:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في حذف الشركة',
      message: 'حدث خطأ أثناء حذف البيانات من قاعدة البيانات'
    }, { status: 500 });
  }
});
