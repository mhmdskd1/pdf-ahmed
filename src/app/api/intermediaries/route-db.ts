import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-middleware';
import { db } from '@/lib/db';
import { intermediaries } from '@/lib/db/schema';
import { eq, and, like, or } from 'drizzle-orm';

export const GET = requireAuth(async (request, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // 'intermediary', 'financer', أو undefined للجميع
    const search = searchParams.get('search');

    let conditions = [eq(intermediaries.userId, user.id)];

    // فلترة حسب النوع
    if (type) {
      conditions.push(eq(intermediaries.type, type));
    }

    // البحث في الاسم أو البريد الإلكتروني
    if (search) {
      const searchLower = `%${search.toLowerCase()}%`;
      conditions.push(
        or(
          like(intermediaries.name, searchLower),
          like(intermediaries.email, searchLower)
        )
      );
    }

    const result = await db.select().from(intermediaries)
      .where(and(...conditions));

    return NextResponse.json({
      success: true,
      data: result,
      message: 'تم جلب قائمة الوسطاء والممولين بنجاح',
      count: result.length
    });

  } catch (error) {
    console.error('خطأ في جلب الوسطاء:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في جلب قائمة الوسطاء والممولين',
      message: 'حدث خطأ أثناء جلب البيانات من قاعدة البيانات'
    }, { status: 500 });
  }
});

export const POST = requireAuth(async (request, user) => {
  try {
    const body = await request.json();
    
    // التحقق من البيانات المطلوبة
    if (!body.name || !body.type) {
      return NextResponse.json({
        success: false,
        error: 'بيانات مفقودة',
        message: 'الاسم ونوع الوسيط مطلوبان'
      }, { status: 400 });
    }

    // التحقق من صحة نوع الوسيط
    if (!['intermediary', 'financer'].includes(body.type)) {
      return NextResponse.json({
        success: false,
        error: 'نوع غير صحيح',
        message: 'نوع الوسيط يجب أن يكون إما "intermediary" أو "financer"'
      }, { status: 400 });
    }

    // إنشاء الوسيط الجديد
    const newIntermediary = await db.insert(intermediaries).values({
      userId: user.id,
      name: body.name,
      type: body.type,
      email: body.email || null,
      phone: body.phone || null,
      initialBalance: body.initialBalance || '0',
      currentBalance: body.initialBalance || '0',
      notes: body.notes || null
    }).returning();

    return NextResponse.json({
      success: true,
      data: newIntermediary[0],
      message: 'تم إضافة الوسيط بنجاح'
    });

  } catch (error) {
    console.error('خطأ في إضافة الوسيط:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في إضافة الوسيط',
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
        error: 'معرف الوسيط مطلوب',
        message: 'لا يمكن التحديث بدون معرف الوسيط'
      }, { status: 400 });
    }

    // التحقق من أن الوسيط يخص المستخدم الحالي
    const existingIntermediary = await db.select().from(intermediaries)
      .where(and(eq(intermediaries.id, body.id), eq(intermediaries.userId, user.id)))
      .limit(1);

    if (existingIntermediary.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'الوسيط غير موجود',
        message: 'الوسيط المطلوب تحديثه غير موجود أو لا تملك صلاحية تعديله'
      }, { status: 404 });
    }

    // تحديث بيانات الوسيط
    const updatedIntermediary = await db.update(intermediaries)
      .set({
        name: body.name,
        type: body.type,
        email: body.email || null,
        phone: body.phone || null,
        notes: body.notes || null,
        updatedAt: new Date()
      })
      .where(and(eq(intermediaries.id, body.id), eq(intermediaries.userId, user.id)))
      .returning();

    return NextResponse.json({
      success: true,
      data: updatedIntermediary[0],
      message: 'تم تحديث بيانات الوسيط بنجاح'
    });

  } catch (error) {
    console.error('خطأ في تحديث الوسيط:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في تحديث الوسيط',
      message: 'حدث خطأ أثناء تحديث البيانات في قاعدة البيانات'
    }, { status: 500 });
  }
});

export const DELETE = requireAuth(async (request, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const intermediaryId = searchParams.get('id');

    if (!intermediaryId) {
      return NextResponse.json({
        success: false,
        error: 'معرف الوسيط مطلوب',
        message: 'لا يمكن الحذف بدون معرف الوسيط'
      }, { status: 400 });
    }

    // التحقق من أن الوسيط يخص المستخدم الحالي
    const existingIntermediary = await db.select().from(intermediaries)
      .where(and(eq(intermediaries.id, intermediaryId), eq(intermediaries.userId, user.id)))
      .limit(1);

    if (existingIntermediary.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'الوسيط غير موجود',
        message: 'الوسيط المطلوب حذفه غير موجود أو لا تملك صلاحية حذفه'
      }, { status: 404 });
    }

    // حذف الوسيط
    await db.delete(intermediaries)
      .where(and(eq(intermediaries.id, intermediaryId), eq(intermediaries.userId, user.id)));

    return NextResponse.json({
      success: true,
      message: 'تم حذف الوسيط بنجاح'
    });

  } catch (error) {
    console.error('خطأ في حذف الوسيط:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في حذف الوسيط',
      message: 'حدث خطأ أثناء حذف البيانات من قاعدة البيانات'
    }, { status: 500 });
  }
});
