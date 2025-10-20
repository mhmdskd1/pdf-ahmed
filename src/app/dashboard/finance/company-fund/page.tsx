'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Building2, 
  Users, 
  FileText,
  Calendar,
  Download,
  Plus,
  ArrowRightLeft,
  AlertCircle,
  RefreshCw,
  Eye
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { formatCurrency } from '@/lib/currency';

interface CompanyFundData {
  companies: Array<{
    id: string;
    name: string;
  }>;
  selectedCompany: {
    id: string;
    name: string;
  };
  summary: {
    totalProfits: number;
    totalDebits: number;
    netBalance: number;
    totalIntermediaryDebt: number;
    totalOurDebt: number;
  };
  movements: Array<{
    movementType: 'credit' | 'debit';
    amount: string;
    description: string;
    createdAt: string;
    relatedType: string;
    relatedId?: string;
  }>;
  intermediaryBalances: Array<{
    intermediaryId: string;
    intermediaryName: string;
    totalCredits: number;
    totalDebits: number;
    netBalance: number;
    movements: Array<{
      movementType: 'credit' | 'debit';
      amount: string;
      description: string;
      createdAt: string;
    }>;
  }>;
  recentInvoices: Array<{
    id: string;
    invoiceNumber: string;
    totalAmount: string;
    paidAmount: string;
    paymentStatus: string;
    createdAt: string;
    ourPercentage: string;
    theirPercentage: string;
    vatRate: string;
  }>;
  recentTransfers: Array<{
    id: string;
    fromCompanyId: string;
    toCompanyId: string;
    amount: string;
    description: string;
    status: string;
    createdAt: string;
  }>;
  activeClaims: Array<{
    id: string;
    intermediaryId: string;
    claimType: string;
    amount: string;
    description: string;
    status: string;
    dueDate?: string;
    createdAt: string;
  }>;
  allCompaniesBalances: Array<{
    id: string;
    name: string;
    balance: number;
    credits: number;
    debits: number;
  }>;
}

interface ManualTransactionForm {
  accountType: 'company' | 'intermediary';
  accountId: string;
  transactionType: 'income' | 'expense' | 'adjustment';
  movementType: 'credit' | 'debit';
  amount: string;
  description: string;
  category: string;
  notes: string;
}

interface CompanyTransferForm {
  fromCompanyId: string;
  toCompanyId: string;
  amount: string;
  description: string;
}

interface ClaimForm {
  companyId: string;
  intermediaryId: string;
  claimType: 'debt_to_us' | 'debt_to_them' | 'payment_request';
  amount: string;
  description: string;
  dueDate: string;
  notes: string;
}

export default function CompanyFundPage() {
  const [data, setData] = useState<CompanyFundData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [activeTab, setActiveTab] = useState<string>('overview');
  
  // Dialogs state
  const [showManualTransactionDialog, setShowManualTransactionDialog] = useState(false);
  const [showTransferDialog, setShowTransferDialog] = useState(false);
  const [showClaimDialog, setShowClaimDialog] = useState(false);
  
  // Forms state
  const [manualTransactionForm, setManualTransactionForm] = useState<ManualTransactionForm>({
    accountType: 'company',
    accountId: '',
    transactionType: 'income',
    movementType: 'credit',
    amount: '',
    description: '',
    category: '',
    notes: '',
  });
  
  const [transferForm, setTransferForm] = useState<CompanyTransferForm>({
    fromCompanyId: '',
    toCompanyId: '',
    amount: '',
    description: '',
  });
  
  const [claimForm, setClaimForm] = useState<ClaimForm>({
    companyId: '',
    intermediaryId: '',
    claimType: 'debt_to_us',
    amount: '',
    description: '',
    dueDate: '',
    notes: '',
  });
  
  // Operation loading states
  const [operationLoading, setOperationLoading] = useState(false);
  const [syncingData, setSyncingData] = useState(false);
  
  const { toast } = useToast();

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      
      if (selectedCompanyId) params.append('companyId', selectedCompanyId);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const response = await fetch(`/api/finance/company-fund?${params}`);
      const result = await response.json();

      if (result.success) {
        setData(result.data);
        if (!selectedCompanyId && result.data.selectedCompany) {
          setSelectedCompanyId(result.data.selectedCompany.id);
        }
      } else {
        toast({
          title: 'خطأ',
          description: result.message || 'حدث خطأ في جلب البيانات',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error fetching company fund data:', error);
      toast({
        title: 'خطأ',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [selectedCompanyId, startDate, endDate, toast]);

  // دالة إرسال معاملة يدوية
  const submitManualTransaction = async () => {
    if (!manualTransactionForm.accountId || !manualTransactionForm.amount || !manualTransactionForm.description) {
      toast({
        title: 'خطأ',
        description: 'يرجى ملء جميع الحقول المطلوبة',
        variant: 'destructive',
      });
      return;
    }

    setOperationLoading(true);
    try {
      const response = await fetch('/api/finance/company-fund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'manual_transaction',
          ...manualTransactionForm,
        }),
      });

      const result = await response.json();
      
      if (result.success) {
        toast({
          title: 'نجح',
          description: 'تم تسجيل المعاملة بنجاح',
        });
        setShowManualTransactionDialog(false);
        setManualTransactionForm({
          accountType: 'company',
          accountId: '',
          transactionType: 'income',
          movementType: 'credit',
          amount: '',
          description: '',
          category: '',
          notes: '',
        });
        fetchData();
      } else {
        toast({
          title: 'خطأ',
          description: result.message || 'فشل في تسجيل المعاملة',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'خطأ',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    } finally {
      setOperationLoading(false);
    }
  };

  // دالة تحويل بين الشركات
  const submitCompanyTransfer = async () => {
    if (!transferForm.fromCompanyId || !transferForm.toCompanyId || !transferForm.amount || !transferForm.description) {
      toast({
        title: 'خطأ',
        description: 'يرجى ملء جميع حقول التحويل',
        variant: 'destructive',
      });
      return;
    }

    setOperationLoading(true);
    try {
      const response = await fetch('/api/finance/company-fund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'company_transfer',
          ...transferForm,
        }),
      });

      const result = await response.json();
      
      if (result.success) {
        toast({
          title: 'نجح',
          description: `تم التحويل بنجاح من ${result.fromCompany} إلى ${result.toCompany}`,
        });
        setShowTransferDialog(false);
        setTransferForm({
          fromCompanyId: '',
          toCompanyId: '',
          amount: '',
          description: '',
        });
        fetchData();
      } else {
        toast({
          title: 'خطأ',
          description: result.message || 'فشل في التحويل',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'خطأ',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    } finally {
      setOperationLoading(false);
    }
  };

  // دالة مزامنة البيانات التاريخية
  const syncHistoricalData = async () => {
    setSyncingData(true);
    try {
      const response = await fetch('/api/finance/company-fund', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sync_data' }),
      });

      const result = await response.json();
      
      if (result.success) {
        toast({
          title: 'تمت المزامنة',
          description: result.message,
        });
        fetchData();
      } else {
        toast({
          title: 'خطأ',
          description: result.message || 'فشل في مزامنة البيانات',
          variant: 'destructive',
        });
      }
    } catch (error) {
      toast({
        title: 'خطأ',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    } finally {
      setSyncingData(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const generateStatement = () => {
    if (!data || !data.selectedCompany) return;
    
    const statement = {
      company: data.selectedCompany.name,
      period: `${startDate || 'البداية'} - ${endDate || 'الآن'}`,
      summary: data.summary,
      movements: data.movements,
      intermediaryBalances: data.intermediaryBalances,
      generatedAt: new Date().toISOString(),
    };

    const blob = new Blob([JSON.stringify(statement, null, 2)], {
      type: 'application/json',
    });
    
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `كشف_حساب_${data.selectedCompany.name}_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast({
      title: 'تم التصدير',
      description: 'تم تحميل كشف الحساب بنجاح',
    });
  };

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-lg">جاري تحميل البيانات...</div>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center text-gray-500">
          <p className="mb-4">لا توجد بيانات متاحة</p>
          <Button 
            onClick={syncHistoricalData} 
            disabled={syncingData}
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${syncingData ? 'animate-spin' : ''}`} />
            {syncingData ? 'جاري المزامنة...' : 'مزامنة البيانات التاريخية'}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Building2 className="h-8 w-8" />
            صندوق الشركات - النظام المالي الشامل
          </h1>
          <p className="text-gray-600 mt-1">
            إدارة الأرباح والتحويلات والمطالبات المالية
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <Button 
            onClick={syncHistoricalData} 
            disabled={syncingData}
            variant="outline"
            className="flex items-center gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${syncingData ? 'animate-spin' : ''}`} />
            {syncingData ? 'مزامنة...' : 'مزامنة البيانات'}
          </Button>
          <Button 
            onClick={generateStatement}
            className="flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            تصدير كشف الحساب
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">خيارات التصفية والعرض</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium mb-2 block">اختر الشركة</label>
              <Select 
                value={selectedCompanyId} 
                onValueChange={setSelectedCompanyId}
              >
                <SelectTrigger>
                  <SelectValue placeholder="اختر شركة" />
                </SelectTrigger>
                <SelectContent>
                  {data.companies.map((company) => (
                    <SelectItem key={company.id} value={company.id}>
                      {company.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <label className="text-sm font-medium mb-2 block">من تاريخ</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md"
              />
            </div>
            
            <div>
              <label className="text-sm font-medium mb-2 block">إلى تاريخ</label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full p-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards for All Companies */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Building2 className="h-5 w-5" />
            ملخص جميع الشركات
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {data.allCompaniesBalances?.map((company) => (
              <Card key={company.id} className="border-l-4 border-l-blue-500">
                <CardContent className="p-4">
                  <div className="space-y-2">
                    <h4 className="font-semibold text-sm">{company.name}</h4>
                    <p className={`text-lg font-bold ${
                      company.balance >= 0 ? 'text-green-600' : 'text-red-600'
                    }`}>
                      {formatCurrency(company.balance)}
                    </p>
                    <div className="text-xs text-gray-600 space-y-1">
                      <div>إيداعات: {formatCurrency(company.credits)}</div>
                      <div>سحوبات: {formatCurrency(company.debits)}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Tabs for Different Views */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">نظرة عامة</TabsTrigger>
          <TabsTrigger value="transactions">المعاملات</TabsTrigger>
          <TabsTrigger value="transfers">التحويلات</TabsTrigger>
          <TabsTrigger value="claims">المطالبات</TabsTrigger>
          <TabsTrigger value="operations">العمليات</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Summary Cards for Selected Company */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">إجمالي الأرباح</p>
                    <p className="text-2xl font-bold text-green-600">
                      {formatCurrency(data.summary.totalProfits)}
                    </p>
                  </div>
                  <TrendingUp className="h-8 w-8 text-green-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">الرصيد الصافي</p>
                    <p className={`text-2xl font-bold ${data.summary.netBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {formatCurrency(data.summary.netBalance)}
                    </p>
                  </div>
                  <DollarSign className="h-8 w-8 text-blue-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">مطالبات من الوسطاء</p>
                    <p className="text-2xl font-bold text-blue-600">
                      {formatCurrency(data.summary.totalIntermediaryDebt)}
                    </p>
                  </div>
                  <Users className="h-8 w-8 text-blue-600" />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-gray-600">ما ندين للوسطاء</p>
                    <p className="text-2xl font-bold text-orange-600">
                      {formatCurrency(data.summary.totalOurDebt)}
                    </p>
                  </div>
                  <TrendingDown className="h-8 w-8 text-orange-600" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Movements */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                آخر الحركات المالية
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {data.movements.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    لا توجد حركات مالية
                  </div>
                ) : (
                  data.movements.slice(0, 10).map((movement, index) => (
                    <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <p className="font-medium">{movement.description}</p>
                        <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                          <span className="flex items-center gap-1">
                            <Calendar className="h-4 w-4" />
                            {formatDate(movement.createdAt)}
                          </span>
                          <Badge variant={movement.relatedType === 'pdf_invoice' ? 'default' : 'secondary'}>
                            {movement.relatedType === 'pdf_invoice' ? 'فاتورة' : 
                             movement.relatedType === 'transfer' ? 'تحويل' : 
                             movement.relatedType === 'manual' ? 'يدوي' : 'أخرى'}
                          </Badge>
                        </div>
                      </div>
                      <div className="text-left">
                        <p className={`text-lg font-bold ${
                          movement.movementType === 'credit' ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {movement.movementType === 'credit' ? '+' : '-'}
                          {formatCurrency(parseFloat(movement.amount))}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transactions" className="space-y-6">
          {/* Manual Transaction Form */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Plus className="h-5 w-5" />
                  إضافة معاملة يدوية
                </span>
                <Dialog open={showManualTransactionDialog} onOpenChange={setShowManualTransactionDialog}>
                  <DialogTrigger asChild>
                    <Button>إضافة معاملة</Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle>إضافة معاملة مالية يدوية</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label>نوع الحساب</Label>
                        <Select 
                          value={manualTransactionForm.accountType} 
                          onValueChange={(value: 'company' | 'intermediary') => 
                            setManualTransactionForm(prev => ({ ...prev, accountType: value, accountId: '' }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="company">شركة</SelectItem>
                            <SelectItem value="intermediary">وسيط</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      
                      <div>
                        <Label>الحساب</Label>
                        <Select 
                          value={manualTransactionForm.accountId} 
                          onValueChange={(value) => 
                            setManualTransactionForm(prev => ({ ...prev, accountId: value }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="اختر الحساب" />
                          </SelectTrigger>
                          <SelectContent>
                            {manualTransactionForm.accountType === 'company' 
                              ? data.companies.map((company) => (
                                  <SelectItem key={company.id} value={company.id}>
                                    {company.name}
                                  </SelectItem>
                                ))
                              : data.intermediaryBalances.map((intermediary) => (
                                  <SelectItem key={intermediary.intermediaryId} value={intermediary.intermediaryId}>
                                    {intermediary.intermediaryName}
                                  </SelectItem>
                                ))
                            }
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <Label>نوع المعاملة</Label>
                          <Select 
                            value={manualTransactionForm.transactionType} 
                            onValueChange={(value: 'income' | 'expense' | 'adjustment') => 
                              setManualTransactionForm(prev => ({ ...prev, transactionType: value }))
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="income">دخل</SelectItem>
                              <SelectItem value="expense">مصروف</SelectItem>
                              <SelectItem value="adjustment">تعديل</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                        
                        <div>
                          <Label>نوع الحركة</Label>
                          <Select 
                            value={manualTransactionForm.movementType} 
                            onValueChange={(value: 'credit' | 'debit') => 
                              setManualTransactionForm(prev => ({ ...prev, movementType: value }))
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="credit">إيداع</SelectItem>
                              <SelectItem value="debit">سحب</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      <div>
                        <Label>المبلغ (€)</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={manualTransactionForm.amount}
                          onChange={(e) => 
                            setManualTransactionForm(prev => ({ ...prev, amount: e.target.value }))
                          }
                          placeholder="0.00"
                        />
                      </div>

                      <div>
                        <Label>الوصف</Label>
                        <Input
                          value={manualTransactionForm.description}
                          onChange={(e) => 
                            setManualTransactionForm(prev => ({ ...prev, description: e.target.value }))
                          }
                          placeholder="وصف المعاملة"
                        />
                      </div>

                      <div>
                        <Label>التصنيف (اختياري)</Label>
                        <Input
                          value={manualTransactionForm.category}
                          onChange={(e) => 
                            setManualTransactionForm(prev => ({ ...prev, category: e.target.value }))
                          }
                          placeholder="تصنيف المعاملة"
                        />
                      </div>

                      <div>
                        <Label>ملاحظات (اختياري)</Label>
                        <Textarea
                          value={manualTransactionForm.notes}
                          onChange={(e) => 
                            setManualTransactionForm(prev => ({ ...prev, notes: e.target.value }))
                          }
                          placeholder="ملاحظات إضافية"
                          rows={3}
                        />
                      </div>

                      <Button 
                        onClick={submitManualTransaction} 
                        disabled={operationLoading}
                        className="w-full"
                      >
                        {operationLoading ? 'جاري الحفظ...' : 'حفظ المعاملة'}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardTitle>
            </CardHeader>
          </Card>

          {/* Intermediary Balances */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                أرصدة الوسطاء
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {data.intermediaryBalances.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    لا توجد حركات مع الوسطاء
                  </div>
                ) : (
                  data.intermediaryBalances.map((intermediary) => (
                    <div key={intermediary.intermediaryId} className="border rounded-lg p-4">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="font-medium text-lg">{intermediary.intermediaryName}</h3>
                        <div className="text-left">
                          <p className={`text-lg font-bold ${
                            intermediary.netBalance >= 0 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {formatCurrency(intermediary.netBalance)}
                          </p>
                          <p className="text-sm text-gray-600">
                            {intermediary.netBalance >= 0 ? 'يدين لنا' : 'ندين له'}
                          </p>
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-gray-600">إجمالي الديون له</p>
                          <p className="font-medium text-blue-600">
                            {formatCurrency(intermediary.totalCredits)}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-600">إجمالي المطالبات منه</p>
                          <p className="font-medium text-orange-600">
                            {formatCurrency(intermediary.totalDebits)}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transfers" className="space-y-6">
          {/* Company Transfer Form */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <ArrowRightLeft className="h-5 w-5" />
                  تحويل بين الشركات
                </span>
                <Dialog open={showTransferDialog} onOpenChange={setShowTransferDialog}>
                  <DialogTrigger asChild>
                    <Button>تحويل جديد</Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle>تحويل أموال بين الشركات</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label>من شركة</Label>
                        <Select 
                          value={transferForm.fromCompanyId} 
                          onValueChange={(value) => 
                            setTransferForm(prev => ({ ...prev, fromCompanyId: value }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="اختر الشركة المرسلة" />
                          </SelectTrigger>
                          <SelectContent>
                            {data.companies.map((company) => (
                              <SelectItem key={company.id} value={company.id}>
                                {company.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label>إلى شركة</Label>
                        <Select 
                          value={transferForm.toCompanyId} 
                          onValueChange={(value) => 
                            setTransferForm(prev => ({ ...prev, toCompanyId: value }))
                          }
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="اختر الشركة المستقبلة" />
                          </SelectTrigger>
                          <SelectContent>
                            {data.companies
                              .filter(company => company.id !== transferForm.fromCompanyId)
                              .map((company) => (
                                <SelectItem key={company.id} value={company.id}>
                                  {company.name}
                                </SelectItem>
                              ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label>المبلغ (€)</Label>
                        <Input
                          type="number"
                          step="0.01"
                          value={transferForm.amount}
                          onChange={(e) => 
                            setTransferForm(prev => ({ ...prev, amount: e.target.value }))
                          }
                          placeholder="0.00"
                        />
                      </div>

                      <div>
                        <Label>وصف التحويل</Label>
                        <Textarea
                          value={transferForm.description}
                          onChange={(e) => 
                            setTransferForm(prev => ({ ...prev, description: e.target.value }))
                          }
                          placeholder="سبب التحويل"
                          rows={3}
                        />
                      </div>

                      <Button 
                        onClick={submitCompanyTransfer} 
                        disabled={operationLoading}
                        className="w-full"
                      >
                        {operationLoading ? 'جاري التحويل...' : 'تأكيد التحويل'}
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
              </CardTitle>
            </CardHeader>
          </Card>

          {/* Recent Transfers */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ArrowRightLeft className="h-5 w-5" />
                آخر التحويلات
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {data.recentTransfers?.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    لا توجد تحويلات
                  </div>
                ) : (
                  data.recentTransfers?.map((transfer) => (
                    <div key={transfer.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <p className="font-medium">{transfer.description}</p>
                        <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                          <span>{formatDate(transfer.createdAt)}</span>
                          <Badge variant={transfer.status === 'completed' ? 'default' : 'secondary'}>
                            {transfer.status === 'completed' ? 'مكتمل' : 'معلق'}
                          </Badge>
                        </div>
                      </div>
                      <div className="text-left">
                        <p className="font-medium text-blue-600">
                          {formatCurrency(parseFloat(transfer.amount))}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="claims" className="space-y-6">
          {/* Active Claims */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertCircle className="h-5 w-5" />
                المطالبات النشطة
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {data.activeClaims?.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    لا توجد مطالبات نشطة
                  </div>
                ) : (
                  data.activeClaims?.map((claim) => (
                    <div key={claim.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <p className="font-medium">{claim.description}</p>
                        <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                          <span>{formatDate(claim.createdAt)}</span>
                          <Badge variant={
                            claim.status === 'pending' ? 'secondary' : 
                            claim.status === 'approved' ? 'default' : 'destructive'
                          }>
                            {claim.status === 'pending' ? 'معلق' : 
                             claim.status === 'approved' ? 'موافق' : 'مرفوض'}
                          </Badge>
                          <Badge variant="outline">
                            {claim.claimType === 'debt_to_us' ? 'يدين لنا' :
                             claim.claimType === 'debt_to_them' ? 'ندين له' : 'طلب دفع'}
                          </Badge>
                        </div>
                      </div>
                      <div className="text-left">
                        <p className={`font-medium ${
                          claim.claimType === 'debt_to_us' ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {formatCurrency(parseFloat(claim.amount))}
                        </p>
                        {claim.dueDate && (
                          <p className="text-sm text-gray-600">
                            مستحق: {formatDate(claim.dueDate)}
                          </p>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="operations" className="space-y-6">
          {/* Operations Panel */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">العمليات المالية</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button 
                  onClick={() => setShowManualTransactionDialog(true)} 
                  className="w-full"
                  variant="outline"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  معاملة يدوية
                </Button>
                <Button 
                  onClick={() => setShowTransferDialog(true)} 
                  className="w-full"
                  variant="outline"
                >
                  <ArrowRightLeft className="h-4 w-4 mr-2" />
                  تحويل بين الشركات
                </Button>
                <Button 
                  onClick={() => setShowClaimDialog(true)} 
                  className="w-full"
                  variant="outline"
                >
                  <AlertCircle className="h-4 w-4 mr-2" />
                  إضافة مطالبة
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">التقارير والتصدير</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button 
                  onClick={generateStatement} 
                  className="w-full"
                  variant="outline"
                >
                  <Download className="h-4 w-4 mr-2" />
                  تصدير كشف حساب
                </Button>
                <Button 
                  className="w-full"
                  variant="outline"
                >
                  <Eye className="h-4 w-4 mr-2" />
                  عرض التقرير الشامل
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">إدارة البيانات</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button 
                  onClick={syncHistoricalData} 
                  disabled={syncingData}
                  className="w-full"
                  variant="outline"
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${syncingData ? 'animate-spin' : ''}`} />
                  {syncingData ? 'مزامنة...' : 'مزامنة البيانات'}
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Recent Invoices */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                آخر الفواتير
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {data.recentInvoices.length === 0 ? (
                  <div className="text-center text-gray-500 py-8">
                    لا توجد فواتير
                  </div>
                ) : (
                  data.recentInvoices.map((invoice) => (
                    <div key={invoice.id} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex-1">
                        <p className="font-medium">فاتورة #{invoice.invoiceNumber}</p>
                        <div className="flex items-center gap-4 mt-1 text-sm text-gray-600">
                          <span>{formatDate(invoice.createdAt)}</span>
                          <Badge 
                            variant={
                              invoice.paymentStatus === 'paid' ? 'default' : 
                              invoice.paymentStatus === 'partial' ? 'secondary' : 'destructive'
                            }
                          >
                            {invoice.paymentStatus === 'paid' ? 'مدفوعة' : 
                             invoice.paymentStatus === 'partial' ? 'جزئية' : 'غير مدفوعة'}
                          </Badge>
                        </div>
                      </div>
                      <div className="text-left">
                        <p className="font-medium">{formatCurrency(parseFloat(invoice.totalAmount))}</p>
                        <p className="text-sm text-gray-600">
                          مدفوع: {formatCurrency(parseFloat(invoice.paidAmount || '0'))}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}