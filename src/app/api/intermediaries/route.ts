import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-middleware';
import { db } from '@/lib/db';
import { intermediaries } from '@/lib/db/schema';
import { eq, ilike, or, and } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

export const GET = requireAuth(async (request, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // 'intermediary', 'financer', أو undefined للجميع
    const search = searchParams.get('search');

    let query = db.select().from(intermediaries);

    const conditions = [];

    // فلترة حسب النوع
    if (type) {
      conditions.push(eq(intermediaries.type, type));
    }

    // البحث في الاسم أو البريد الإلكتروني
    if (search) {
      conditions.push(
        or(
          ilike(intermediaries.name, `%${search}%`),
          ilike(intermediaries.email, `%${search}%`)
        )
      );
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions));
    }

    const intermediariesList = await query;

    return NextResponse.json({
      success: true,
      data: intermediariesList,
      message: 'تم جلب قائمة الوسطاء والممولين بنجاح',
      count: intermediariesList.length
    });

  } catch (error) {
    console.error('خطأ في جلب الوسطاء:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في جلب قائمة الوسطاء والممولين',
      message: 'حدث خطأ أثناء جلب البيانات'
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
    const now = new Date();
    const initialBalance = body.initialBalance || '0';

    const [newIntermediary] = await db.insert(intermediaries).values({
      id: uuidv4(),
      userId: user.id,
      name: body.name,
      type: body.type,
      email: body.email,
      phone: body.phone,
      initialBalance,
      currentBalance: initialBalance,
      notes: body.notes,
      createdAt: now,
      updatedAt: now,
    }).returning();

    return NextResponse.json({
      success: true,
      data: newIntermediary,
      message: 'تم إضافة الوسيط بنجاح'
    });

  } catch (error) {
    console.error('خطأ في إضافة الوسيط:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في إضافة الوسيط',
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
        error: 'معرف الوسيط مطلوب',
        message: 'لا يمكن التحديث بدون معرف الوسيط'
      }, { status: 400 });
    }

    // التحقق من وجود الوسيط
    const [existingIntermediary] = await db
      .select()
      .from(intermediaries)
      .where(eq(intermediaries.id, body.id))
      .limit(1);

    if (!existingIntermediary) {
      return NextResponse.json({
        success: false,
        error: 'الوسيط غير موجود',
        message: 'الوسيط المطلوب تحديثه غير موجود'
      }, { status: 404 });
    }

    // تحديث بيانات الوسيط
    const [updatedIntermediary] = await db
      .update(intermediaries)
      .set({
        name: body.name,
        type: body.type,
        email: body.email,
        phone: body.phone,
        notes: body.notes,
        updatedAt: new Date(),
      })
      .where(eq(intermediaries.id, body.id))
      .returning();

    return NextResponse.json({
      success: true,
      data: updatedIntermediary,
      message: 'تم تحديث بيانات الوسيط بنجاح'
    });

  } catch (error) {
    console.error('خطأ في تحديث الوسيط:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في تحديث الوسيط',
      message: 'حدث خطأ أثناء تحديث البيانات'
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

    // التحقق من وجود الوسيط
    const [existingIntermediary] = await db
      .select()
      .from(intermediaries)
      .where(eq(intermediaries.id, intermediaryId))
      .limit(1);

    if (!existingIntermediary) {
      return NextResponse.json({
        success: false,
        error: 'الوسيط غير موجود',
        message: 'الوسيط المطلوب حذفه غير موجود'
      }, { status: 404 });
    }

    // حذف الوسيط
    await db
      .delete(intermediaries)
      .where(eq(intermediaries.id, intermediaryId));

    return NextResponse.json({
      success: true,
      message: 'تم حذف الوسيط بنجاح'
    });

  } catch (error) {
    console.error('خطأ في حذف الوسيط:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في حذف الوسيط',
      message: 'حدث خطأ أثناء حذف البيانات'
    }, { status: 500 });
  }
});
