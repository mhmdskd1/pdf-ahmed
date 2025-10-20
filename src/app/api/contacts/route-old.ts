import { NextRequest, NextResponse } from 'next/server';
import { insertContactSchema } from '@/lib/schemas/contact';
import { LocalStorage } from '@/lib/storage';

// GET - جلب جميع العملاء
export async function GET() {
  try {
    const contacts = LocalStorage.getContacts();
    return NextResponse.json({
      success: true,
      contacts: contacts
    });
  } catch (error) {
    console.error('Error fetching contacts:', error);
    return NextResponse.json(
      { success: false, error: 'خطأ في جلب بيانات العملاء' },
      { status: 500 }
    );
  }
}

// POST - إنشاء عميل جديد
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // التحقق من صحة البيانات
    const validatedContact = insertContactSchema.parse({
      ...body,
      userId: "demo-user", // في التطبيق الحقيقي احصل على userId من المصادقة
    });

    // حفظ العميل الجديد في التخزين الدائم
    const newContact = LocalStorage.addContact(validatedContact);
    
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
}

// PUT - تحديث عميل موجود
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...contactData } = body;
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'معرف العميل مطلوب' },
        { status: 400 }
      );
    }

    // التحقق من صحة البيانات
    const validatedContact = insertContactSchema.parse({
      ...contactData,
      userId: "demo-user",
    });

    // تحديث العميل
    const updatedContact = LocalStorage.updateContact(id, validatedContact);
    
    if (!updatedContact) {
      return NextResponse.json(
        { success: false, error: 'العميل غير موجود' },
        { status: 404 }
      );
    }
    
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
}

// DELETE - حذف عميل
export async function DELETE(request: NextRequest) {
  try {
    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'معرف العميل مطلوب' },
        { status: 400 }
      );
    }

    // حذف العميل
    const deleted = LocalStorage.deleteContact(id);
    
    if (!deleted) {
      return NextResponse.json(
        { success: false, error: 'العميل غير موجود' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      message: 'تم حذف العميل بنجاح'
    });
  } catch (error: any) {
    console.error('Error deleting contact:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'خطأ في حذف العميل' },
      { status: 400 }
    );
  }
}