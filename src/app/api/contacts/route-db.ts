import { NextRequest, NextResponse } from 'next/server';
import { insertContactSchema } from '@/lib/schemas/contact';
import { requireAuth } from '@/lib/auth-middleware';
import { db } from '@/lib/db';
import { clients } from '@/lib/db/schema';
import { eq, and, like, or } from 'drizzle-orm';

// GET - جلب جميع العملاء
export const GET = requireAuth(async (request, user) => {
  try {
    const result = await db.select().from(clients).where(eq(clients.userId, user.id));
    
    return NextResponse.json({
      success: true,
      contacts: result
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

    // حفظ العميل الجديد في قاعدة البيانات
    const newContact = await db.insert(clients).values({
      userId: user.id,
      name: validatedContact.name,
      address: validatedContact.address,
      iban: validatedContact.iban,
      email: validatedContact.email || null,
      phone: validatedContact.phone || null,
      vatNumber: validatedContact.vatNumber || null,
      btwNumber: validatedContact.btwNumber || null,
      kvkNumber: validatedContact.kvkNumber || null,
      customerNumber: validatedContact.customerNumber || null,
      notes: validatedContact.notes || null
    }).returning();
    
    return NextResponse.json({
      success: true,
      contact: newContact[0]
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
    const existingContact = await db.select().from(clients)
      .where(and(eq(clients.id, body.id), eq(clients.userId, user.id)))
      .limit(1);

    if (existingContact.length === 0) {
      return NextResponse.json(
        { success: false, error: 'العميل غير موجود' },
        { status: 404 }
      );
    }

    // تحديث بيانات العميل
    const updatedContact = await db.update(clients)
      .set({
        name: validatedContact.name,
        address: validatedContact.address,
        iban: validatedContact.iban,
        email: validatedContact.email || null,
        phone: validatedContact.phone || null,
        vatNumber: validatedContact.vatNumber || null,
        btwNumber: validatedContact.btwNumber || null,
        kvkNumber: validatedContact.kvkNumber || null,
        customerNumber: validatedContact.customerNumber || null,
        notes: validatedContact.notes || null,
        updatedAt: new Date()
      })
      .where(and(eq(clients.id, body.id), eq(clients.userId, user.id)))
      .returning();

    return NextResponse.json({
      success: true,
      contact: updatedContact[0]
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
    const existingContact = await db.select().from(clients)
      .where(and(eq(clients.id, contactId), eq(clients.userId, user.id)))
      .limit(1);

    if (existingContact.length === 0) {
      return NextResponse.json(
        { success: false, error: 'العميل غير موجود' },
        { status: 404 }
      );
    }

    // حذف العميل
    await db.delete(clients)
      .where(and(eq(clients.id, contactId), eq(clients.userId, user.id)));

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
