import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-middleware';
import { LocalStorage } from '@/lib/storage';

export const GET = requireAuth(async (request, user) => {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status'); // 'active', 'inactive', أو undefined للجميع
  const search = searchParams.get('search'); // البحث في الاسم أو البريد الإلكتروني

  let clients = LocalStorage.getClients();

  // فلترة حسب الحالة
  if (status) {
    clients = clients.filter((client: any) => client.status === status);
  }

  // البحث في الاسم أو البريد الإلكتروني
  if (search) {
    const searchLower = search.toLowerCase();
    clients = clients.filter((client: any) =>
      client.name?.toLowerCase().includes(searchLower) ||
      client.email?.toLowerCase().includes(searchLower) ||
      client.contactPerson?.toLowerCase().includes(searchLower)
    );
  }

  return NextResponse.json({
    success: true,
    data: clients,
    message: 'تم جلب قائمة العملاء بنجاح',
  });
});

export const POST = requireAuth(async (request, user) => {
  const data = await request.json();
  
  // تحقق من البيانات المطلوبة
  if (!data.name || !data.email || !data.phone) {
    return NextResponse.json(
      { success: false, message: 'البيانات المطلوبة غير مكتملة' },
      { status: 400 }
    );
  }

  try {
    // حفظ العميل الجديد في التخزين الدائم
    const newClient = LocalStorage.addClient({
      ...data,
      userId: user.id,
      status: 'active'
    });

    return NextResponse.json({
      success: true,
      data: newClient,
      message: 'تم إضافة العميل بنجاح',
    });
  } catch (error: any) {
    console.error('Error creating client:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'خطأ في إضافة العميل' },
      { status: 500 }
    );
  }
});

export const PUT = requireAuth(async (request, user) => {
  const data = await request.json();
  const { id, ...clientData } = data;
  
  if (!id) {
    return NextResponse.json(
      { success: false, message: 'معرف العميل مطلوب' },
      { status: 400 }
    );
  }

  try {
    const updatedClient = LocalStorage.updateClient(id, clientData);
    
    if (!updatedClient) {
      return NextResponse.json(
        { success: false, message: 'العميل غير موجود' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: updatedClient,
      message: 'تم تحديث العميل بنجاح',
    });
  } catch (error: any) {
    console.error('Error updating client:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'خطأ في تحديث العميل' },
      { status: 500 }
    );
  }
});

export const DELETE = requireAuth(async (request, user) => {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  
  if (!id) {
    return NextResponse.json(
      { success: false, message: 'معرف العميل مطلوب' },
      { status: 400 }
    );
  }

  try {
    const deleted = LocalStorage.deleteClient(id);
    
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: 'العميل غير موجود' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'تم حذف العميل بنجاح',
    });
  } catch (error: any) {
    console.error('Error deleting client:', error);
    return NextResponse.json(
      { success: false, message: error.message || 'خطأ في حذف العميل' },
      { status: 500 }
    );
  }
});