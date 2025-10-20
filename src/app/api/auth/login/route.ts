import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

// مستخدمين مؤقتين للاختبار والعمل بدون قاعدة بيانات
const TEMP_USERS = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    username: 'admin',
    password: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/lewfBmdBX8DF1.mTe', // admin123
    email: 'admin@invoicesystem.com',
    fullName: 'مدير النظام',
    role: 'admin',
    permissions: ['*'], // جميع الصلاحيات
    isActive: true,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    username: 'employee',
    password: '$2a$12$QH0WvgT5Nh3L7VdG9oXhOOmQqr/k4VrLx2L/1nJ5.CryGKj7HVjxm', // emp123
    email: 'employee@invoicesystem.com',
    fullName: 'موظف النظام',
    role: 'employee',
    permissions: [
      '*' // جميع الصلاحيات للموظف أيضاً
    ],
    isActive: true,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
  }
];

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json();

    if (!username || !password) {
      return NextResponse.json(
        { success: false, message: 'اسم المستخدم وكلمة المرور مطلوبان' },
        { status: 400 }
      );
    }

    let user = null;

    // أولاً: البحث في المستخدمين المؤقتين
    const tempUser = TEMP_USERS.find(u => u.username === username);
    if (tempUser) {
      const isPasswordValid = await bcrypt.compare(password, tempUser.password);
      if (isPasswordValid) {
        user = tempUser;
      }
    }

    // ثانياً: إذا لم يجد في المؤقتين، ابحث في قاعدة البيانات
    if (!user) {
      try {
        const [dbUser] = await db
          .select()
          .from(users)
          .where(eq(users.username, username))
          .limit(1);

        if (dbUser) {
          const isPasswordValid = await bcrypt.compare(password, dbUser.password);
          if (isPasswordValid && dbUser.isActive) {
            user = dbUser;
          }
        }
      } catch (dbError) {
        console.log('Database not connected, using temp users only');
        // إذا فشل الاتصال بقاعدة البيانات، استمر مع المستخدمين المؤقتين فقط
      }
    }

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'اسم المستخدم أو كلمة المرور غير صحيحة' },
        { status: 401 }
      );
    }

    if (!user.isActive) {
      return NextResponse.json(
        { success: false, message: 'حسابك غير مفعل. يرجى التواصل مع المدير' },
        { status: 401 }
      );
    }

    // إنشاء JWT token
    const token = jwt.sign(
      { 
        userId: user.id,
        username: user.username,
        role: user.role
      },
      process.env.NEXTAUTH_SECRET || 'secret-key',
      { expiresIn: '24h' }
    );

    // إرجاع بيانات المستخدم (بدون كلمة المرور)
    const userResponse = {
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      permissions: user.permissions || [],
      isActive: user.isActive,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };

    return NextResponse.json({
      success: true,
      data: {
        user: userResponse,
        token,
      },
      message: 'تم تسجيل الدخول بنجاح',
    });

  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { success: false, message: 'خطأ في الخادم' },
      { status: 500 }
    );
  }
}