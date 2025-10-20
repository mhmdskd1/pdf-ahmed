import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/lib/auth-middleware';
import { Database } from '@/lib/database';

export const GET = requireAuth(async (request, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search');

    let companies = Database.getCompanies(user.id);

    if (search) {
      const searchLower = search.toLowerCase();
      companies = companies.filter((company) =>
        company.name?.toLowerCase().includes(searchLower)
      );
    }

    return NextResponse.json({
      success: true,
      companies: companies,
      message: 'تم جلب قائمة الشركات بنجاح',
      count: companies.length
    });

  } catch (error) {
    console.error('خطأ في جلب الشركات:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في جلب قائمة الشركات',
      message: 'حدث خطأ أثناء جلب البيانات'
    }, { status: 500 });
  }
});

export const POST = requireAuth(async (request, user) => {
  try {
    const body = await request.json();
    
    // التحقق من البيانات المطلوبة
    if (!body.name || !body.address) {
      return NextResponse.json({
        success: false,
        error: 'بيانات مفقودة',
        message: 'اسم الشركة والعنوان مطلوبان'
      }, { status: 400 });
    }

    // إنشاء الشركة الجديدة
    const newCompany = Database.addCompany({
      userId: user.id,
      name: body.name,
      address: body.address,
      logo: body.logo || undefined,
      logoPosition: body.logoPosition || undefined,
      emailInfo: body.emailInfo || undefined,
      emailConfig: body.emailConfig || undefined
    });

    return NextResponse.json({
      success: true,
      company: newCompany,
      message: 'تم إضافة الشركة بنجاح'
    });

  } catch (error) {
    console.error('خطأ في إضافة الشركة:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في إضافة الشركة',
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
        error: 'معرف الشركة مطلوب',
        message: 'لا يمكن التحديث بدون معرف الشركة'
      }, { status: 400 });
    }

    // التحقق من أن الشركة تخص المستخدم الحالي
    const existingCompany = Database.findCompanyById(body.id);
    if (!existingCompany || existingCompany.userId !== user.id) {
      return NextResponse.json({
        success: false,
        error: 'الشركة غير موجودة',
        message: 'الشركة المطلوب تحديثها غير موجودة أو لا تملك صلاحية تعديلها'
      }, { status: 404 });
    }

    // تحديث بيانات الشركة
    const updatedCompany = Database.updateCompany(body.id, {
      name: body.name,
      address: body.address,
      logo: body.logo || undefined,
      logoPosition: body.logoPosition || undefined,
      emailInfo: body.emailInfo || undefined,
      emailConfig: body.emailConfig || undefined
    });

    return NextResponse.json({
      success: true,
      company: updatedCompany,
      message: 'تم تحديث بيانات الشركة بنجاح'
    });

  } catch (error) {
    console.error('خطأ في تحديث الشركة:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في تحديث الشركة',
      message: 'حدث خطأ أثناء تحديث البيانات'
    }, { status: 500 });
  }
});

export const DELETE = requireAuth(async (request, user) => {
  try {
    const { searchParams } = new URL(request.url);
    const companyId = searchParams.get('id');

    if (!companyId) {
      return NextResponse.json({
        success: false,
        error: 'معرف الشركة مطلوب',
        message: 'لا يمكن الحذف بدون معرف الشركة'
      }, { status: 400 });
    }

    // التحقق من أن الشركة تخص المستخدم الحالي
    const existingCompany = Database.findCompanyById(companyId);
    if (!existingCompany || existingCompany.userId !== user.id) {
      return NextResponse.json({
        success: false,
        error: 'الشركة غير موجودة',
        message: 'الشركة المطلوب حذفها غير موجودة أو لا تملك صلاحية حذفها'
      }, { status: 404 });
    }

    // حذف الشركة
    const deleted = Database.deleteCompany(companyId);
    if (!deleted) {
      return NextResponse.json({
        success: false,
        error: 'فشل في الحذف',
        message: 'حدث خطأ أثناء حذف الشركة'
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'تم حذف الشركة بنجاح'
    });

  } catch (error) {
    console.error('خطأ في حذف الشركة:', error);
    return NextResponse.json({
      success: false,
      error: 'خطأ في حذف الشركة',
      message: 'حدث خطأ أثناء حذف البيانات'
    }, { status: 500 });
  }
});
