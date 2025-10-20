'use client';

import { useAuth } from '@/hooks/use-auth';
import { ReactNode } from 'react';

interface PermissionGuardProps {
  permission: string;
  children: ReactNode;
  fallback?: ReactNode;
  requireAdmin?: boolean;
}

export function PermissionGuard({ 
  permission, 
  children, 
  fallback,
  requireAdmin = false 
}: PermissionGuardProps) {
  const { user, isInitialized, hasPermission, isAdmin } = useAuth();

  // عرض شاشة تحميل أثناء التهيئة
  if (!isInitialized) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
          <p className="text-sm text-gray-600">جاري التحميل...</p>
        </div>
      </div>
    );
  }

  // إذا لا يوجد مستخدم
  if (!user) {
    return (
      <div className="p-8 text-center">
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <h3 className="text-lg font-medium text-red-900 mb-2">
            غير مصرح لك
          </h3>
          <p className="text-red-700">
            يجب تسجيل الدخول أولاً للوصول إلى هذه الصفحة
          </p>
        </div>
      </div>
    );
  }

  // إذا كان يتطلب صلاحيات الأدمن
  if (requireAdmin && !isAdmin()) {
    return fallback || (
      <div className="p-8 text-center">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <h3 className="text-lg font-medium text-yellow-900 mb-2">
            غير مصرح لك
          </h3>
          <p className="text-yellow-700">
            هذه الصفحة مخصصة لمديري النظام فقط
          </p>
        </div>
      </div>
    );
  }

  // التحقق من الصلاحية المحددة
  if (!hasPermission(permission)) {
    return fallback || (
      <div className="p-8 text-center">
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
          <h3 className="text-lg font-medium text-yellow-900 mb-2">
            غير مصرح لك
          </h3>
          <p className="text-yellow-700">
            ليس لديك صلاحية للوصول إلى هذه الصفحة
          </p>
          <p className="text-sm text-yellow-600 mt-2">
            الصلاحية المطلوبة: <code className="bg-yellow-100 px-2 py-1 rounded">{permission}</code>
          </p>
        </div>
      </div>
    );
  }

  // إذا كان لديه الصلاحية، عرض المحتوى
  return <>{children}</>;
}

// HOC للصفحات الكاملة
export function withPermission(
  Component: React.ComponentType<any>,
  permission: string,
  requireAdmin?: boolean
) {
  return function PermissionWrapper(props: any) {
    return (
      <PermissionGuard permission={permission} requireAdmin={requireAdmin}>
        <Component {...props} />
      </PermissionGuard>
    );
  };
}