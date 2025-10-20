import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-middleware';
import { db } from '@/lib/db';
import { clients } from '@/lib/db/schema';
import { eq, ilike, or } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';

export const GET = requireAuth(async (request, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');

    let query = db.select().from(clients);

    // البحث في الاسم أو البريد الإلكتروني
    if (search) {
      query = query.where(
        or(
          ilike(clients.name, `%${search}%`),
          ilike(clients.email, `%${search}%`)
        )
      );
    }

    const clientsList = await query;

    return NextResponse.json({
      success: true,
      data: clientsList,
      message: 'تم جلب قائمة العملاء بنجاح',
      count: clientsList.length
    });

  } catch (error) {
    console.error('خطأ في جلب العملاء:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في جلب قائمة العملاء',
      message: 'حدث خطأ أثناء جلب البيانات'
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
    const now = new Date();

    const [newClient] = await db.insert(clients).values({
      id: uuidv4(),
      userId: user.id,
      name: body.name,
      address: body.address,
      email: body.email,
      phone: body.phone,
      iban: body.iban,
      vatNumber: body.vatNumber,
      btwNumber: body.btwNumber,
      kvkNumber: body.kvkNumber,
      isEuClient: body.isEuClient || false,
      notes: body.notes,
      customerNumber: body.customerNumber,
      createdAt: now,
      updatedAt: now,
    }).returning();

    return NextResponse.json({
      success: true,
      data: newClient,
      message: 'تم إضافة العميل بنجاح'
    });

  } catch (error) {
    console.error('خطأ في إضافة العميل:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في إضافة العميل',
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
        error: 'معرف العميل مطلوب',
        message: 'لا يمكن التحديث بدون معرف العميل'
      }, { status: 400 });
    }

    // التحقق من وجود العميل
    const [existingClient] = await db
      .select()
      .from(clients)
      .where(eq(clients.id, body.id))
      .limit(1);

    if (!existingClient) {
      return NextResponse.json({
        success: false,
        error: 'العميل غير موجود',
        message: 'العميل المطلوب تحديثه غير موجود'
      }, { status: 404 });
    }

    // تحديث بيانات العميل
    const [updatedClient] = await db
      .update(clients)
      .set({
        name: body.name,
        address: body.address,
        email: body.email,
        phone: body.phone,
        iban: body.iban,
        vatNumber: body.vatNumber,
        btwNumber: body.btwNumber,
        kvkNumber: body.kvkNumber,
        isEuClient: body.isEuClient || false,
        notes: body.notes,
        customerNumber: body.customerNumber,
        updatedAt: new Date(),
      })
      .where(eq(clients.id, body.id))
      .returning();

    return NextResponse.json({
      success: true,
      data: updatedClient,
      message: 'تم تحديث بيانات العميل بنجاح'
    });

  } catch (error) {
    console.error('خطأ في تحديث العميل:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في تحديث العميل',
      message: 'حدث خطأ أثناء تحديث البيانات'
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

    // التحقق من وجود العميل
    const [existingClient] = await db
      .select()
      .from(clients)
      .where(eq(clients.id, clientId))
      .limit(1);

    if (!existingClient) {
      return NextResponse.json({
        success: false,
        error: 'العميل غير موجود',
        message: 'العميل المطلوب حذفه غير موجود'
      }, { status: 404 });
    }

    // حذف العميل
    await db
      .delete(clients)
      .where(eq(clients.id, clientId));

    return NextResponse.json({
      success: true,
      message: 'تم حذف العميل بنجاح'
    });

  } catch (error) {
    console.error('خطأ في حذف العميل:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في حذف العميل',
      message: 'حدث خطأ أثناء حذف البيانات'
    }, { status: 500 });
  }
});
