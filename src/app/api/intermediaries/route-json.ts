import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-middleware';
import { Database } from '@/lib/database';

export const GET = requireAuth(async (request, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type'); // 'intermediary', 'financer', أو undefined للجميع
    const search = searchParams.get('search');

    let intermediaries = Database.getIntermediaries(user.id);

    // فلترة حسب النوع
    if (type) {
      intermediaries = intermediaries.filter(i => i.type === type);
    }

    // البحث في الاسم أو البريد الإلكتروني
    if (search) {
      const searchLower = search.toLowerCase();
      intermediaries = intermediaries.filter((intermediary) =>
        intermediary.name?.toLowerCase().includes(searchLower) ||
        intermediary.email?.toLowerCase().includes(searchLower)
      );
    }

    return NextResponse.json({
      success: true,
      data: intermediaries,
      message: 'تم جلب قائمة الوسطاء والممولين بنجاح',
      count: intermediaries.length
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
    const newIntermediary = Database.addIntermediary({
      userId: user.id,
      name: body.name,
      type: body.type,
      email: body.email || undefined,
      phone: body.phone || undefined,
      initialBalance: body.initialBalance || '0',
      currentBalance: body.initialBalance || '0',
      notes: body.notes || undefined
    });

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

    // التحقق من أن الوسيط يخص المستخدم الحالي
    const existingIntermediary = Database.findIntermediaryById(body.id);
    if (!existingIntermediary || existingIntermediary.userId !== user.id) {
      return NextResponse.json({
        success: false,
        error: 'الوسيط غير موجود',
        message: 'الوسيط المطلوب تحديثه غير موجود أو لا تملك صلاحية تعديله'
      }, { status: 404 });
    }

    // تحديث بيانات الوسيط
    const updatedIntermediary = Database.updateIntermediary(body.id, {
      name: body.name,
      type: body.type,
      email: body.email || undefined,
      phone: body.phone || undefined,
      notes: body.notes || undefined
    });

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

    // التحقق من أن الوسيط يخص المستخدم الحالي
    const existingIntermediary = Database.findIntermediaryById(intermediaryId);
    if (!existingIntermediary || existingIntermediary.userId !== user.id) {
      return NextResponse.json({
        success: false,
        error: 'الوسيط غير موجود',
        message: 'الوسيط المطلوب حذفه غير موجود أو لا تملك صلاحية حذفه'
      }, { status: 404 });
    }

    // حذف الوسيط
    const deleted = Database.deleteIntermediary(intermediaryId);
    if (!deleted) {
      return NextResponse.json({
        success: false,
        error: 'فشل في الحذف',
        message: 'حدث خطأ أثناء حذف الوسيط'
      }, { status: 500 });
    }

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
