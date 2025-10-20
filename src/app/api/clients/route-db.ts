import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-middleware';
import { db } from '@/lib/db';
import { clients } from '@/lib/db/schema';
import { eq, and, like, or } from 'drizzle-orm';

export const GET = requireAuth(async (request, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status'); // 'active', 'inactive', أو undefined للجميع
    const search = searchParams.get('search'); // البحث في الاسم أو البريد الإلكتروني

    let query = db.select().from(clients).where(eq(clients.userId, user.id));

    // إضافة شروط البحث إذا وُجدت
    const conditions = [eq(clients.userId, user.id)];

    if (search) {
      const searchLower = `%${search.toLowerCase()}%`;
      conditions.push(
        or(
          like(clients.name, searchLower),
          like(clients.email, searchLower)
        )
      );
    }

    const result = await db.select().from(clients).where(and(...conditions));

    return NextResponse.json({
      success: true,
      data: result,
      message: 'تم جلب قائمة العملاء بنجاح',
      count: result.length
    });

  } catch (error) {
    console.error('خطأ في جلب العملاء:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في جلب قائمة العملاء',
      message: 'حدث خطأ أثناء جلب البيانات من قاعدة البيانات'
    }, { status: 500 });
  }
});

export const POST = requireAuth(async (request, user) => {
  try {
    const body = await request.json();
    
    // التحقق من البيانات المطلوبة
    if (!body.name || !body.address || !body.iban) {
      return NextResponse.json({
        success: false,
        error: 'بيانات مفقودة',
        message: 'الاسم والعنوان ورقم الآيبان مطلوبين'
      }, { status: 400 });
    }

    // إنشاء العميل الجديد
    const newClient = await db.insert(clients).values({
      userId: user.id,
      name: body.name,
      address: body.address,
      email: body.email || null,
      phone: body.phone || null,
      iban: body.iban,
      vatNumber: body.vatNumber || null,
      btwNumber: body.btwNumber || null,
      kvkNumber: body.kvkNumber || null,
      isEuClient: body.isEuClient || false,
      notes: body.notes || null,
      customerNumber: body.customerNumber || null
    }).returning();

    return NextResponse.json({
      success: true,
      data: newClient[0],
      message: 'تم إضافة العميل بنجاح'
    });

  } catch (error) {
    console.error('خطأ في إضافة العميل:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في إضافة العميل',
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
        error: 'معرف العميل مطلوب',
        message: 'لا يمكن التحديث بدون معرف العميل'
      }, { status: 400 });
    }

    // التحقق من أن العميل يخص المستخدم الحالي
    const existingClient = await db.select().from(clients)
      .where(and(eq(clients.id, body.id), eq(clients.userId, user.id)))
      .limit(1);

    if (existingClient.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'العميل غير موجود',
        message: 'العميل المطلوب تحديثه غير موجود أو لا تملك صلاحية تعديله'
      }, { status: 404 });
    }

    // تحديث بيانات العميل
    const updatedClient = await db.update(clients)
      .set({
        name: body.name,
        address: body.address,
        email: body.email || null,
        phone: body.phone || null,
        iban: body.iban,
        vatNumber: body.vatNumber || null,
        btwNumber: body.btwNumber || null,
        kvkNumber: body.kvkNumber || null,
        isEuClient: body.isEuClient || false,
        notes: body.notes || null,
        customerNumber: body.customerNumber || null,
        updatedAt: new Date()
      })
      .where(and(eq(clients.id, body.id), eq(clients.userId, user.id)))
      .returning();

    return NextResponse.json({
      success: true,
      data: updatedClient[0],
      message: 'تم تحديث بيانات العميل بنجاح'
    });

  } catch (error) {
    console.error('خطأ في تحديث العميل:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في تحديث العميل',
      message: 'حدث خطأ أثناء تحديث البيانات في قاعدة البيانات'
    }, { status: 500 });
  }
});

export const DELETE = requireAuth(async (request, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const clientId = searchParams.get('id');

    if (!clientId) {
      return NextResponse.json({
        success: false,
        error: 'معرف العميل مطلوب',
        message: 'لا يمكن الحذف بدون معرف العميل'
      }, { status: 400 });
    }

    // التحقق من أن العميل يخص المستخدم الحالي
    const existingClient = await db.select().from(clients)
      .where(and(eq(clients.id, clientId), eq(clients.userId, user.id)))
      .limit(1);

    if (existingClient.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'العميل غير موجود',
        message: 'العميل المطلوب حذفه غير موجود أو لا تملك صلاحية حذفه'
      }, { status: 404 });
    }

    // حذف العميل
    await db.delete(clients)
      .where(and(eq(clients.id, clientId), eq(clients.userId, user.id)));

    return NextResponse.json({
      success: true,
      message: 'تم حذف العميل بنجاح'
    });

  } catch (error) {
    console.error('خطأ في حذف العميل:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في حذف العميل',
      message: 'حدث خطأ أثناء حذف البيانات من قاعدة البيانات'
    }, { status: 500 });
  }
});
