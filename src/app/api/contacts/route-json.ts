import { NextRequest, NextResponse } from 'next/server';
import { insertContactSchema } from '@/lib/schemas/contact';
import { requireAuth } from '@/lib/auth-middleware';
import { Database } from '@/lib/database';

// GET - جلب جميع العملاء
export const GET = requireAuth(async (request, user) => {
  try {
    const clients = Database.getClients(user.id);
    
    return NextResponse.json({
      success: true,
      contacts: clients
    });
  } catch (error) {
    console.error('Error fetching contacts:', error);
    return NextResponse.json(
      { success: false, error: 'خطأ في جلب بيانات العملاء' },
      { status: 500 }
    );
  }
});

// POST - إنشاء عميل جديد
export const POST = requireAuth(async (request, user) => {
  try {
    const body = await request.json();
    
    // التحقق من صحة البيانات
    const validatedContact = insertContactSchema.parse({
      ...body,
      userId: user.id,
    });

    // حفظ العميل الجديد
    const newContact = Database.addClient({
      userId: user.id,
      name: validatedContact.name,
      address: validatedContact.address,
      iban: validatedContact.iban,
      email: validatedContact.email || undefined,
      phone: validatedContact.phone || undefined,
      vatNumber: validatedContact.vatNumber || undefined,
      btwNumber: validatedContact.btwNumber || undefined,
      kvkNumber: validatedContact.kvkNumber || undefined,
      customerNumber: validatedContact.customerNumber || undefined,
      notes: validatedContact.notes || undefined,
      isEuClient: false
    });
    
    return NextResponse.json({
      success: true,
      contact: newContact
    });
  } catch (error: any) {
    console.error('Error creating contact:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'خطأ في إنشاء العميل' },
      { status: 400 }
    );
  }
});

// PUT - تحديث عميل موجود
export const PUT = requireAuth(async (request, user) => {
  try {
    const body = await request.json();
    
    if (!body.id) {
      return NextResponse.json(
        { success: false, error: 'معرف العميل مطلوب' },
        { status: 400 }
      );
    }

    // التحقق من صحة البيانات
    const validatedContact = insertContactSchema.parse(body);

    // التحقق من أن العميل يخص المستخدم الحالي
    const existingContact = Database.findClientById(body.id);
    if (!existingContact || existingContact.userId !== user.id) {
      return NextResponse.json(
        { success: false, error: 'العميل غير موجود' },
        { status: 404 }
      );
    }

    // تحديث بيانات العميل
    const updatedContact = Database.updateClient(body.id, {
      name: validatedContact.name,
      address: validatedContact.address,
      iban: validatedContact.iban,
      email: validatedContact.email || undefined,
      phone: validatedContact.phone || undefined,
      vatNumber: validatedContact.vatNumber || undefined,
      btwNumber: validatedContact.btwNumber || undefined,
      kvkNumber: validatedContact.kvkNumber || undefined,
      customerNumber: validatedContact.customerNumber || undefined,
      notes: validatedContact.notes || undefined
    });

    return NextResponse.json({
      success: true,
      contact: updatedContact
    });
  } catch (error: any) {
    console.error('Error updating contact:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'خطأ في تحديث العميل' },
      { status: 400 }
    );
  }
});

// DELETE - حذف عميل
export const DELETE = requireAuth(async (request, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const contactId = searchParams.get('id');

    if (!contactId) {
      return NextResponse.json(
        { success: false, error: 'معرف العميل مطلوب' },
        { status: 400 }
      );
    }

    // التحقق من أن العميل يخص المستخدم الحالي
    const existingContact = Database.findClientById(contactId);
    if (!existingContact || existingContact.userId !== user.id) {
      return NextResponse.json(
        { success: false, error: 'العميل غير موجود' },
        { status: 404 }
      );
    }

    // حذف العميل
    const deleted = Database.deleteClient(contactId);
    if (!deleted) {
      return NextResponse.json(
        { success: false, error: 'فشل في حذف العميل' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'تم حذف العميل بنجاح'
    });
  } catch (error: any) {
    console.error('Error deleting contact:', error);
    return NextResponse.json(
      { success: false, error: 'خطأ في حذف العميل' },
      { status: 400 }
    );
  }
});
