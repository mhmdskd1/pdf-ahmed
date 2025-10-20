import { NextRequest, NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { db } from '@/lib/db';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';

interface User {
  id: string;
  username: string;
  email: string;
  fullName: string;
  role: 'admin' | 'employee';
  permissions: string[];
  isActive: boolean;
}

// نفس المستخدمين المؤقتين من ملف تسجيل الدخول
const TEMP_USERS = [
  {
    id: '11111111-1111-1111-1111-111111111111',
    username: 'admin',
    email: 'admin@invoicesystem.com',
    fullName: 'مدير النظام',
    role: 'admin' as const,
    permissions: ['*'], // جميع الصلاحيات
    isActive: true,
  },
  {
    id: '22222222-2222-2222-2222-222222222222',
    username: 'employee',
    email: 'employee@invoicesystem.com',
    fullName: 'موظف النظام',
    role: 'employee' as const,
    permissions: [
      'view_invoices',
      'create_invoices',
      'edit_invoices',
      'view_clients',
      'create_clients',
      'edit_clients',
      'view_companies',
      'view_intermediaries',
      'view_dashboard',
      'manage_clients'
    ],
    isActive: true,
  }
];

export async function GET(req: NextRequest) {
  try {
    const token = req.headers.get('authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return NextResponse.json(
        { error: 'Token مطلوب' },
        { status: 401 }
      );
    }

    // التحقق من صحة الـ token
    let decoded: any;
    try {
      decoded = jwt.verify(token, process.env.NEXTAUTH_SECRET || 'secret-key');
    } catch (error) {
      return NextResponse.json(
        { error: 'Token غير صالح' },
        { status: 401 }
      );
    }

    let user = null;

    // أولاً: البحث في المستخدمين المؤقتين
    const tempUser = TEMP_USERS.find(u => u.id === decoded.userId || u.username === decoded.username);
    if (tempUser) {
      user = tempUser;
    }

    // ثانياً: إذا لم يجد في المؤقتين، ابحث في قاعدة البيانات
    if (!user) {
      try {
        const [dbUser] = await db
          .select()
          .from(users)
          .where(eq(users.id, decoded.userId))
          .limit(1);

        if (dbUser && dbUser.isActive) {
          user = {
            id: dbUser.id,
            username: dbUser.username,
            email: dbUser.email,
            fullName: dbUser.fullName,
            role: dbUser.role as 'admin' | 'employee',
            permissions: dbUser.permissions || [],
            isActive: dbUser.isActive,
          };
        }
      } catch (dbError) {
        console.log('Database not connected, using temp users only');
        // إذا فشل الاتصال بقاعدة البيانات، استمر مع المستخدمين المؤقتين فقط
      }
    }

    if (!user) {
      return NextResponse.json(
        { error: 'المستخدم غير موجود' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: user
    });

  } catch (error) {
    console.error('Auth verification error:', error);
    return NextResponse.json(
      { error: 'خطأ في التحقق من المصادقة' },
      { status: 500 }
    );
  }
}