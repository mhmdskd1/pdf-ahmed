import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-middleware';
import { Database } from '@/lib/database';

export const GET = requireAuth(async (request, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');

    let clients = Database.getClients(user.id);

    // البحث في الاسم أو البريد الإلكتروني
    if (search) {
      const searchLower = search.toLowerCase();
      clients = clients.filter((client) =>
        client.name?.toLowerCase().includes(searchLower) ||
        client.email?.toLowerCase().includes(searchLower)
      );
    }

    return NextResponse.json({
      success: true,
      data: clients,
      message: 'تم جلب قائمة العملاء بنجاح',
      count: clients.length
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
    const newClient = Database.addClient({
      userId: user.id,
      name: body.name,
      address: body.address,
      email: body.email || undefined,
      phone: body.phone || undefined,
      iban: body.iban,
      vatNumber: body.vatNumber || undefined,
      btwNumber: body.btwNumber || undefined,
      kvkNumber: body.kvkNumber || undefined,
      isEuClient: body.isEuClient || false,
      notes: body.notes || undefined,
      customerNumber: body.customerNumber || undefined
    });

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

    // التحقق من أن العميل يخص المستخدم الحالي
    const existingClient = Database.findClientById(body.id);
    if (!existingClient || existingClient.userId !== user.id) {
      return NextResponse.json({
        success: false,
        error: 'العميل غير موجود',
        message: 'العميل المطلوب تحديثه غير موجود أو لا تملك صلاحية تعديله'
      }, { status: 404 });
    }

    // تحديث بيانات العميل
    const updatedClient = Database.updateClient(body.id, {
      name: body.name,
      address: body.address,
      email: body.email || undefined,
      phone: body.phone || undefined,
      iban: body.iban,
      vatNumber: body.vatNumber || undefined,
      btwNumber: body.btwNumber || undefined,
      kvkNumber: body.kvkNumber || undefined,
      isEuClient: body.isEuClient || false,
      notes: body.notes || undefined,
      customerNumber: body.customerNumber || undefined
    });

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

    // التحقق من أن العميل يخص المستخدم الحالي
    const existingClient = Database.findClientById(clientId);
    if (!existingClient || existingClient.userId !== user.id) {
      return NextResponse.json({
        success: false,
        error: 'العميل غير موجود',
        message: 'العميل المطلوب حذفه غير موجود أو لا تملك صلاحية حذفه'
      }, { status: 404 });
    }

    // حذف العميل
    const deleted = Database.deleteClient(clientId);
    if (!deleted) {
      return NextResponse.json({
        success: false,
        error: 'فشل في الحذف',
        message: 'حدث خطأ أثناء حذف العميل'
      }, { status: 500 });
    }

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
