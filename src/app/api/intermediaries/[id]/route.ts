import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { intermediaries } from '@/lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { verifyAuth, hasPermission } from '@/lib/auth-middleware';
import { intermediarySchema } from '@/types';

interface Params {
  id: string;
}

// GET - جلب وسيط محدد
export async function GET(request: NextRequest, { params }: { params: Params }) {
  const user = await verifyAuth(request);
  if (!user) {
    return NextResponse.json(
      { success: false, message: 'غير مصرح لك بالوصول' },
      { status: 401 }
    );
  }
  
  if (!hasPermission(user, 'manage_intermediaries')) {
    return NextResponse.json(
      { success: false, message: 'ليس لديك صلاحية للوصول' },
      { status: 403 }
    );
  }

  try {
    const { id } = params;

    const [intermediary] = await db
      .select()
      .from(intermediaries)
      .where(and(eq(intermediaries.id, id), eq(intermediaries.userId, user.id)))
      .limit(1);

    if (!intermediary) {
      return NextResponse.json(
        { success: false, message: 'الوسيط غير موجود' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: intermediary,
    });
  } catch (error) {
    console.error('Get intermediary error:', error);
    return NextResponse.json(
      { success: false, message: 'خطأ في جلب البيانات' },
      { status: 500 }
    );
  }
}

// PATCH - تحديث وسيط
export async function PATCH(request: NextRequest, { params }: { params: Params }) {
  const user = await verifyAuth(request);
  if (!user) {
    return NextResponse.json(
      { success: false, message: 'غير مصرح لك بالوصول' },
      { status: 401 }
    );
  }
  
  if (!hasPermission(user, 'manage_intermediaries')) {
    return NextResponse.json(
      { success: false, message: 'ليس لديك صلاحية للوصول' },
      { status: 403 }
    );
  }

  try {
    const { id } = params;
    const body = await request.json();

    // التحقق من وجود الوسيط
    const [existingIntermediary] = await db
      .select()
      .from(intermediaries)
      .where(and(eq(intermediaries.id, id), eq(intermediaries.userId, user.id)))
      .limit(1);

    if (!existingIntermediary) {
      return NextResponse.json(
        { success: false, message: 'الوسيط غير موجود' },
        { status: 404 }
      );
    }

    // التحقق من صحة البيانات
    const validatedData = intermediarySchema.parse(body);

      // حساب الفرق في الرصيد الافتتاحي
      const balanceDifference = (validatedData.initialBalance || 0) - (parseFloat(existingIntermediary.initialBalance as string) || 0);
      const newCurrentBalance = (parseFloat(existingIntermediary.currentBalance as string) || 0) + balanceDifference;

      // تحديث الوسيط
      const [updatedIntermediary] = await db
        .update(intermediaries)
        .set({
          ...validatedData,
          initialBalance: validatedData.initialBalance?.toString(),
          currentBalance: newCurrentBalance.toString(),
          updatedAt: new Date(),
        })
        .where(and(eq(intermediaries.id, id), eq(intermediaries.userId, user.id)))
        .returning();

      return NextResponse.json({
        success: true,
        data: updatedIntermediary,
        message: 'تم تحديث الوسيط بنجاح',
      });
    } catch (error) {
      console.error('Update intermediary error:', error);
      
      if (error instanceof Error && error.name === 'ZodError') {
        return NextResponse.json(
          { success: false, message: 'بيانات غير صحيحة' },
          { status: 400 }
        );
      }

      return NextResponse.json(
        { success: false, message: 'خطأ في تحديث الوسيط' },
        { status: 500 }
      );
    }
}

// DELETE - حذف وسيط
export async function DELETE(request: NextRequest, { params }: { params: Params }) {
  const user = await verifyAuth(request);
  if (!user) {
    return NextResponse.json(
      { success: false, message: 'غير مصرح لك بالوصول' },
      { status: 401 }
    );
  }
  
  if (!hasPermission(user, 'manage_intermediaries')) {
    return NextResponse.json(
      { success: false, message: 'ليس لديك صلاحية للوصول' },
      { status: 403 }
    );
  }

  try {
    const { id } = params;

    // التحقق من وجود الوسيط
    const [existingIntermediary] = await db
      .select()
      .from(intermediaries)
      .where(and(eq(intermediaries.id, id), eq(intermediaries.userId, user.id)))
      .limit(1);

    if (!existingIntermediary) {
      return NextResponse.json(
        { success: false, message: 'الوسيط غير موجود' },
        { status: 404 }
      );
    }

    // حذف الوسيط
    await db
      .delete(intermediaries)
      .where(and(eq(intermediaries.id, id), eq(intermediaries.userId, user.id)));

    return NextResponse.json({
      success: true,
      message: 'تم حذف الوسيط بنجاح',
    });
  } catch (error) {
    console.error('Delete intermediary error:', error);
    return NextResponse.json(
      { success: false, message: 'خطأ في حذف الوسيط' },
      { status: 500 }
    );
  }
}