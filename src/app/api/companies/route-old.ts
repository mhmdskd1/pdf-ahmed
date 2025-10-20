import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { LocalStorage } from '@/lib/storage';

// Enhanced schema for company validation
const CompanySchema = z.object({
  name: z.string().min(1, "اسم الشركة مطلوب"),
  address: z.string().min(1, "عنوان الشركة مطلوب"),
  logo: z.string().optional(),
  email: z.string().email("البريد الإلكتروني غير صحيح"),
  phone: z.string().optional(),
  email_config: z.object({
    smtp_host: z.string(),
    smtp_port: z.number(),
    smtp_username: z.string(),
    smtp_password: z.string(),
    from_name: z.string(),
    from_email: z.string().email(),
  }).optional(),
  payment_methods: z.array(z.object({
    // بيانات البنك الخاص بشركتنا
    our_bank_name: z.string().min(1, "اسم البنك مطلوب"),
    our_account_number: z.string().min(1, "رقم الحساب مطلوب"),
    our_account_type: z.enum(['iban', 'swift', 'bic']),
    // بيانات البنك الخاص بالعميل
    client_bank_name: z.string().optional(),
    client_account_number: z.string().optional(),
    client_account_type: z.enum(['iban', 'swift', 'bic']),
    // ربط العميل
    client_name: z.string().optional(),
    client_id: z.string(),
    // ترقيم الفواتير
    invoice_prefix: z.string().min(1, "بادئة الفاتورة مطلوبة"),
    next_invoice_number: z.number().min(1),
  })).min(1, "طريقة دفع واحدة على الأقل مطلوبة"),
});

// GET - جلب جميع الشركات
export async function GET() {
  try {
    const companies = LocalStorage.getCompanies();
    
    // إضافة بيانات وهمية إذا كانت قائمة الشركات فارغة
    if (companies.length === 0) {
      const initialCompanies = [
        {
          id: '1',
          name: 'شركة النور للتجارة',
          address: 'شارع الملك فهد، الرياض 12345، المملكة العربية السعودية',
          logo: '/logos/company1.png',
          email: 'info@alnoor-trading.com',
          phone: '+966-11-234-5678',
          payment_methods: [
            {
              id: 'pm1',
              our_bank_name: 'البنك الأهلي السعودي',
              our_account_number: 'SA0380000000608010167519',
              our_account_type: 'iban',
              client_bank_name: 'ABN AMRO Bank',
              client_account_number: 'NL91ABNA0417164300',
              client_account_type: 'iban',
              client_name: 'شركة أمستردام للتجارة',
              client_id: '1',
              invoice_prefix: 'AL-NL',
              next_invoice_number: 1001,
            }
          ],
          createdAt: new Date().toISOString(),
          status: 'active',
        }
      ];
      
      // حفظ البيانات الأولية
      LocalStorage.saveCompanies(initialCompanies);
      return NextResponse.json({
        success: true,
        companies: initialCompanies
      });
    }

    return NextResponse.json({
      success: true,
      companies: companies
    });
  } catch (error) {
    console.error('Error fetching companies:', error);
    return NextResponse.json(
      { success: false, error: 'خطأ في جلب بيانات الشركات' },
      { status: 500 }
    );
  }
}

// وظيفة لزيادة رقم الفاتورة تلقائياً
const incrementInvoiceNumber = async (companyId: string, paymentMethodId: string) => {
  try {
    const companies = LocalStorage.getCompanies();
    const company = companies.find((c: any) => c.id === companyId);
    
    if (company) {
      const paymentMethod = company.payment_methods?.find((pm: any) => pm.id === paymentMethodId);
      if (paymentMethod) {
        const usedNumber = paymentMethod.next_invoice_number;
        paymentMethod.next_invoice_number += 1;
        
        // حفظ التحديث
        LocalStorage.saveCompanies(companies);
        return usedNumber;
      }
    }
    return null;
  } catch (error) {
    console.error('Error incrementing invoice number:', error);
    return null;
  }
};

// POST - إنشاء شركة جديدة
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validatedData = CompanySchema.parse(body);

    // إنشاء الشركة الجديدة مع الميزات المحسنة
    const newCompany = LocalStorage.addCompany({
      name: validatedData.name,
      address: validatedData.address,
      logo: validatedData.logo || '',
      email: validatedData.email,
      phone: validatedData.phone || '',
      email_config: validatedData.email_config,
      payment_methods: validatedData.payment_methods.map((pm, index) => ({
        id: `pm_${Date.now()}_${index + 1}`,
        ...pm,
      })),
      status: 'active',
    });

    return NextResponse.json({
      success: true,
      company: newCompany,
      message: 'تم إنشاء الشركة بنجاح مع جميع الميزات المحسنة',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }

    console.error('Error creating company:', error);
    return NextResponse.json(
      { success: false, error: 'خطأ في إنشاء الشركة' },
      { status: 500 }
    );
  }
}

// PUT - تحديث شركة موجودة
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, ...companyData } = body;
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'معرف الشركة مطلوب' },
        { status: 400 }
      );
    }

    const validatedData = CompanySchema.parse(companyData);
    const updatedCompany = LocalStorage.updateCompany(id, {
      name: validatedData.name,
      address: validatedData.address,
      logo: validatedData.logo || '',
      email: validatedData.email,
      phone: validatedData.phone || '',
      email_config: validatedData.email_config,
      payment_methods: validatedData.payment_methods,
    });
    
    if (!updatedCompany) {
      return NextResponse.json(
        { success: false, error: 'الشركة غير موجودة' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      company: updatedCompany,
      message: 'تم تحديث الشركة بنجاح',
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, error: error.errors[0].message },
        { status: 400 }
      );
    }

    console.error('Error updating company:', error);
    return NextResponse.json(
      { success: false, error: 'خطأ في تحديث الشركة' },
      { status: 500 }
    );
  }
}

// DELETE - حذف شركة
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
    if (!id) {
      return NextResponse.json(
        { success: false, error: 'معرف الشركة مطلوب' },
        { status: 400 }
      );
    }

    const deleted = LocalStorage.deleteCompany(id);
    
    if (!deleted) {
      return NextResponse.json(
        { success: false, error: 'الشركة غير موجودة' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'تم حذف الشركة بنجاح',
    });
  } catch (error) {
    console.error('Error deleting company:', error);
    return NextResponse.json(
      { success: false, error: 'خطأ في حذف الشركة' },
      { status: 500 }
    );
  }
}

// Enhanced API endpoint for auto-incrementing invoice numbers
export async function PATCH(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    if (action === 'increment-invoice') {
      const { companyId, paymentMethodId } = await request.json();
      const usedNumber = await incrementInvoiceNumber(companyId, paymentMethodId);
      
      if (usedNumber !== null) {
        return NextResponse.json({
          success: true,
          usedInvoiceNumber: usedNumber,
          message: 'تم تحديث رقم الفاتورة تلقائياً',
        });
      } else {
        return NextResponse.json(
          { success: false, error: 'لم يتم العثور على طريقة الدفع' },
          { status: 404 }
        );
      }
    }

    return NextResponse.json(
      { success: false, error: 'إجراء غير مدعوم' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error in PATCH operation:', error);
    return NextResponse.json(
      { success: false, error: 'خطأ في العملية' },
      { status: 500 }
    );
  }
}