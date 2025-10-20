'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Users, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  FileText,
  Calendar,
  Download,
  Plus,
  Minus,
  CreditCard,
  Trash2,
  RefreshCw,
  AlertCircle,
  CheckCircle
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface IntermediaryAccountsData {
  intermediaries: Array<{
    id: string;
    name: string;
    type: string;
    currentBalance: string;
    email?: string;
    phone?: string;
  }>;
  selectedIntermediary: {
    id: string;
    name: string;
    type: string;
    currentBalance: string;
    email?: string;
    phone?: string;
  };
  summary: {
    totalCredits: number;
    totalDebits: number;
    netBalance: number;
    owesUs: number;
    weOwe: number;
    totalOwedToUs: number;
    totalWeOwe: number;
  };
  movements: Array<{
    id: string;
    movementType: 'credit' | 'debit';
    amount: string;
    description: string;
    createdAt: string;
    relatedType: string;
    relatedId?: string;
  }>;
  invoiceHistory: Array<{
    invoiceId: string;
    invoiceNumber: string;
    totalAmount: string;
    paidAmount: string;
    paymentStatus: string;
    ourPercentage: string;
    theirPercentage: string;
    vatRate: string;
    createdAt: string;
    lastPaymentAmount?: string;
    lastPaymentType?: string;
    lastPaymentDate?: string;
  }>;
  allIntermediariesSummary: Array<{
    id: string;
    name: string;
    type: string;
    totalCredits: number;
    totalDebits: number;
    netBalance: number;
    owesUs: number;
    weOwe: number;
  }>;
}

interface ReportsData {
  reportType: string;
  summary?: any;
  intermediaries?: any[];
  balances?: any[];
  payments?: any[];
  generatedAt: string;
}

export default function IntermediaryAccountsPage() {
  const [data, setData] = useState<IntermediaryAccountsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedIntermediaryId, setSelectedIntermediaryId] = useState<string>('');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  
  // Payment form
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    amount: '',
    description: '',
    paymentDate: '',
  });
  const [savingPayment, setSavingPayment] = useState(false);

  // Clear balance form
  const [showClearDialog, setShowClearDialog] = useState(false);
  const [clearForm, setClearForm] = useState({
    intermediaryId: '',
    description: '',
  });
  const [clearingBalance, setClearingBalance] = useState(false);

  // Manual movement form
  const [showMovementDialog, setShowMovementDialog] = useState(false);
  const [movementForm, setMovementForm] = useState({
    movementType: 'credit' as 'credit' | 'debit',
    amount: '',
    description: '',
  });
  const [savingMovement, setSavingMovement] = useState(false);

  // Reports
  const [showReportsDialog, setShowReportsDialog] = useState(false);
  const [reportType, setReportType] = useState('comprehensive');
  const [reportsData, setReportsData] = useState<ReportsData | null>(null);
  const [loadingReport, setLoadingReport] = useState(false);
  
  const { toast } = useToast();

  const fetchData = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      
      if (selectedIntermediaryId) params.append('intermediaryId', selectedIntermediaryId);
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const response = await fetch(`/api/finance/intermediary-accounts?${params}`);
      const result = await response.json();

      if (result.success) {
        setData(result.data);
        if (!selectedIntermediaryId && result.data.selectedIntermediary) {
          setSelectedIntermediaryId(result.data.selectedIntermediary.id);
        }
      } else {
        toast({
          title: 'خطأ',
          description: result.message || 'حدث خطأ في جلب البيانات',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error fetching intermediary accounts data:', error);
      toast({
        title: 'خطأ',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const addPayment = async () => {
    if (!selectedIntermediaryId || !paymentForm.amount) {
      toast({
        title: 'خطأ',
        description: 'معرف الوسيط والمبلغ مطلوبان',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSavingPayment(true);
      const response = await fetch('/api/finance/intermediary-accounts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'add-payment',
          intermediaryId: selectedIntermediaryId,
          amount: parseFloat(paymentForm.amount),
          description: paymentForm.description,
          paymentDate: paymentForm.paymentDate,
        }),
      });

      const result = await response.json();

      if (result.success) {
        toast({
          title: 'نجح',
          description: 'تم تسجيل الدفعة بنجاح',
        });
        setShowPaymentDialog(false);
        setPaymentForm({
          amount: '',
          description: '',
          paymentDate: '',
        });
        fetchData(); // Refresh data
      } else {
        toast({
          title: 'خطأ',
          description: result.message || 'حدث خطأ في تسجيل الدفعة',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error adding payment:', error);
      toast({
        title: 'خطأ',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    } finally {
      setSavingPayment(false);
    }
  };

  const clearBalance = async () => {
    if (!clearForm.intermediaryId) {
      toast({
        title: 'خطأ',
        description: 'يجب اختيار الوسيط',
        variant: 'destructive',
      });
      return;
    }

    try {
      setClearingBalance(true);
      const response = await fetch('/api/finance/intermediary-accounts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'clear-balance',
          intermediaryId: clearForm.intermediaryId,
          description: clearForm.description,
        }),
      });

      const result = await response.json();

      if (result.success) {
        toast({
          title: 'نجح',
          description: `تم تصفير الرصيد بنجاح. المبلغ المصفى: ${formatCurrency(result.clearedAmount || 0)}`,
        });
        setShowClearDialog(false);
        setClearForm({
          intermediaryId: '',
          description: '',
        });
        fetchData(); // Refresh data
      } else {
        toast({
          title: 'خطأ',
          description: result.message || 'حدث خطأ في تصفير الرصيد',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error clearing balance:', error);
      toast({
        title: 'خطأ',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    } finally {
      setClearingBalance(false);
    }
  };

  const addManualMovement = async () => {
    if (!selectedIntermediaryId || !movementForm.amount || !movementForm.description) {
      toast({
        title: 'خطأ',
        description: 'جميع البيانات مطلوبة',
        variant: 'destructive',
      });
      return;
    }

    try {
      setSavingMovement(true);
      const response = await fetch('/api/finance/intermediary-accounts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'manual-movement',
          intermediaryId: selectedIntermediaryId,
          movementType: movementForm.movementType,
          amount: parseFloat(movementForm.amount),
          description: movementForm.description,
        }),
      });

      const result = await response.json();

      if (result.success) {
        toast({
          title: 'نجح',
          description: 'تم إضافة الحركة بنجاح',
        });
        setShowMovementDialog(false);
        setMovementForm({
          movementType: 'credit',
          amount: '',
          description: '',
        });
        fetchData(); // Refresh data
      } else {
        toast({
          title: 'خطأ',
          description: result.message || 'حدث خطأ في إضافة الحركة',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error adding manual movement:', error);
      toast({
        title: 'خطأ',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    } finally {
      setSavingMovement(false);
    }
  };

  const generateReport = async () => {
    try {
      setLoadingReport(true);
      const params = new URLSearchParams();
      params.append('type', reportType);
      
      if (reportType === 'individual' && selectedIntermediaryId) {
        params.append('intermediaryId', selectedIntermediaryId);
      }
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const response = await fetch(`/api/finance/intermediary-reports?${params}`);
      const result = await response.json();

      if (result.success) {
        setReportsData(result.data);
      } else {
        toast({
          title: 'خطأ',
          description: result.message || 'حدث خطأ في إنشاء التقرير',
          variant: 'destructive',
        });
      }
    } catch (error) {
      console.error('Error generating report:', error);
      toast({
        title: 'خطأ',
        description: 'حدث خطأ في الاتصال بالخادم',
        variant: 'destructive',
      });
    } finally {
      setLoadingReport(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedIntermediaryId, startDate, endDate]);

  const formatCurrency = (amount: number | string) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('ar-EG', {
      style: 'currency',
      currency: 'EUR',
      minimumFractionDigits: 2,
    }).format(num);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const downloadReport = (reportData: ReportsData) => {
    const blob = new Blob([JSON.stringify(reportData, null, 2)], {
      type: 'application/json',
    });
    
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `تقرير_الوسطاء_${reportData.reportType}_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast({
      title: 'تم التصدير',
      description: 'تم تحميل التقرير بنجاح',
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
          لا توجد بيانات متاحة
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
            <Users className="h-8 w-8" />
            حسابات الوسطاء والممولين
          </h1>
          <p className="text-gray-600 mt-1">
            إدارة ومتابعة الحسابات المالية مع الوسطاء والممولين
          </p>
        </div>
        
        <div className="flex flex-col sm:flex-row gap-3">
          <Dialog open={showReportsDialog} onOpenChange={setShowReportsDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" className="flex items-center gap-2">
                <FileText className="h-4 w-4" />
                التقارير
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>تقارير الوسطاء</DialogTitle>
                <DialogDescription>
                  إنشاء تقارير مفصلة عن الوسطاء والأرصدة
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="reportType">نوع التقرير</Label>
                    <Select value={reportType} onValueChange={setReportType}>
                      <SelectTrigger>
                        <SelectValue placeholder="اختر نوع التقرير" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="comprehensive">تقرير شامل لجميع الوسطاء</SelectItem>
                        <SelectItem value="individual">تقرير فردي لوسيط معين</SelectItem>
                        <SelectItem value="balances">تقرير الأرصدة السريع</SelectItem>
                        <SelectItem value="payments">تقرير الدفعات</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {reportType === 'individual' && (
                    <div>
                      <Label htmlFor="reportIntermediary">الوسيط</Label>
                      <Select value={selectedIntermediaryId} onValueChange={setSelectedIntermediaryId}>
                        <SelectTrigger>
                          <SelectValue placeholder="اختر الوسيط" />
                        </SelectTrigger>
                        <SelectContent>
                          {data.intermediaries.map((inter) => (
                            <SelectItem key={inter.id} value={inter.id}>
                              {inter.name} ({inter.type})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>

                <Button 
                  onClick={generateReport} 
                  disabled={loadingReport}
                  className="w-full"
                >
                  {loadingReport ? (
                    <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    <FileText className="h-4 w-4 mr-2" />
                  )}
                  إنشاء التقرير
                </Button>

                {reportsData && (
                  <div className="mt-6 space-y-4">
                    <div className="flex justify-between items-center">
                      <h3 className="text-lg font-semibold">نتائج التقرير</h3>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => downloadReport(reportsData)}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        تحميل
                      </Button>
                    </div>

                    {reportsData.reportType === 'comprehensive' && reportsData.summary && (
                      <Card>
                        <CardHeader>
                          <CardTitle>ملخص شامل</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                            <div>
                              <div className="text-gray-600">إجمالي الوسطاء</div>
                              <div className="font-semibold">{reportsData.summary.totalIntermediaries}</div>
                            </div>
                            <div>
                              <div className="text-gray-600">مدين لنا</div>
                              <div className="font-semibold text-green-600">
                                {formatCurrency(reportsData.summary.totalOwedToUs)}
                              </div>
                            </div>
                            <div>
                              <div className="text-gray-600">دائن لهم</div>
                              <div className="font-semibold text-red-600">
                                {formatCurrency(reportsData.summary.totalWeOwe)}
                              </div>
                            </div>
                            <div>
                              <div className="text-gray-600">صافي الموقف</div>
                              <div className={`font-semibold ${reportsData.summary.netPosition >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                {formatCurrency(reportsData.summary.netPosition)}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    {reportsData.balances && reportsData.balances.length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle>الأرصدة غير الصفرية</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>الاسم</TableHead>
                                <TableHead>النوع</TableHead>
                                <TableHead>الرصيد</TableHead>
                                <TableHead>الحالة</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {reportsData.balances.map((balance: any) => (
                                <TableRow key={balance.id}>
                                  <TableCell>{balance.name}</TableCell>
                                  <TableCell>{balance.type}</TableCell>
                                  <TableCell className={balance.balance >= 0 ? 'text-green-600' : 'text-red-600'}>
                                    {formatCurrency(balance.balance)}
                                  </TableCell>
                                  <TableCell>
                                    <Badge variant={balance.balance > 0 ? 'default' : 'destructive'}>
                                      {balance.status}
                                    </Badge>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </CardContent>
                      </Card>
                    )}

                    {reportsData.payments && reportsData.payments.length > 0 && (
                      <Card>
                        <CardHeader>
                          <CardTitle>سجل الدفعات</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <Table>
                            <TableHeader>
                              <TableRow>
                                <TableHead>الوسيط</TableHead>
                                <TableHead>المبلغ</TableHead>
                                <TableHead>الوصف</TableHead>
                                <TableHead>التاريخ</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {reportsData.payments.slice(0, 10).map((payment: any) => (
                                <TableRow key={payment.id}>
                                  <TableCell>{payment.intermediaryName}</TableCell>
                                  <TableCell className="text-green-600">
                                    {formatCurrency(parseFloat(payment.amount))}
                                  </TableCell>
                                  <TableCell>{payment.description}</TableCell>
                                  <TableCell>{formatDate(payment.createdAt)}</TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </CardContent>
                      </Card>
                    )}
                  </div>
                )}
              </div>
            </DialogContent>
          </Dialog>

          <Button 
            onClick={fetchData} 
            variant="outline" 
            className="flex items-center gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            تحديث
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label htmlFor="intermediary">الوسيط</Label>
              <Select value={selectedIntermediaryId} onValueChange={setSelectedIntermediaryId}>
                <SelectTrigger>
                  <SelectValue placeholder="اختر الوسيط" />
                </SelectTrigger>
                <SelectContent>
                  {data.intermediaries.map((inter) => (
                    <SelectItem key={inter.id} value={inter.id}>
                      {inter.name} ({inter.type})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label htmlFor="startDate">من تاريخ</Label>
              <Input
                id="startDate"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </div>
            
            <div>
              <Label htmlFor="endDate">إلى تاريخ</Label>
              <Input
                id="endDate"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </div>

            <div className="flex items-end gap-2">
              <Button 
                variant="outline" 
                onClick={() => {
                  setStartDate('');
                  setEndDate('');
                }}
                className="flex-1"
              >
                مسح التصفية
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Add Payment Dialog */}
        <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
          <DialogTrigger asChild>
            <Card className="cursor-pointer hover:shadow-md transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <CreditCard className="h-8 w-8 text-green-600" />
                  <div>
                    <h3 className="font-semibold">إضافة دفعة</h3>
                    <p className="text-sm text-gray-600">تسجيل دفعة جديدة من الوسيط</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>إضافة دفعة جديدة</DialogTitle>
              <DialogDescription>
                تسجيل دفعة من الوسيط {data.selectedIntermediary?.name || 'المختار'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="paymentAmount">المبلغ (€)</Label>
                <Input
                  id="paymentAmount"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={paymentForm.amount}
                  onChange={(e) => setPaymentForm({...paymentForm, amount: e.target.value})}
                />
              </div>

              <div>
                <Label htmlFor="paymentDescription">الوصف (اختياري)</Label>
                <Textarea
                  id="paymentDescription"
                  placeholder="وصف الدفعة..."
                  value={paymentForm.description}
                  onChange={(e) => setPaymentForm({...paymentForm, description: e.target.value})}
                />
              </div>

              <div>
                <Label htmlFor="paymentDate">تاريخ الدفع (اختياري)</Label>
                <Input
                  id="paymentDate"
                  type="datetime-local"
                  value={paymentForm.paymentDate}
                  onChange={(e) => setPaymentForm({...paymentForm, paymentDate: e.target.value})}
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowPaymentDialog(false)}>
                إلغاء
              </Button>
              <Button onClick={addPayment} disabled={savingPayment}>
                {savingPayment ? (
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Plus className="h-4 w-4 mr-2" />
                )}
                إضافة الدفعة
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Clear Balance Dialog */}
        <Dialog open={showClearDialog} onOpenChange={setShowClearDialog}>
          <DialogTrigger asChild>
            <Card className="cursor-pointer hover:shadow-md transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <Trash2 className="h-8 w-8 text-red-600" />
                  <div>
                    <h3 className="font-semibold">تصفير الرصيد</h3>
                    <p className="text-sm text-gray-600">إعادة رصيد الوسيط إلى صفر</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>تصفير رصيد الوسيط</DialogTitle>
              <DialogDescription>
                سيتم إعادة رصيد الوسيط إلى صفر. هذه العملية لا يمكن التراجع عنها.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="clearIntermediary">الوسيط</Label>
                <Select value={clearForm.intermediaryId} onValueChange={(value) => setClearForm({...clearForm, intermediaryId: value})}>
                  <SelectTrigger>
                    <SelectValue placeholder="اختر الوسيط" />
                  </SelectTrigger>
                  <SelectContent>
                    {data.intermediaries.map((inter) => (
                      <SelectItem key={inter.id} value={inter.id}>
                        {inter.name} ({inter.type})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="clearDescription">سبب التصفير</Label>
                <Textarea
                  id="clearDescription"
                  placeholder="سبب تصفير الرصيد..."
                  value={clearForm.description}
                  onChange={(e) => setClearForm({...clearForm, description: e.target.value})}
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowClearDialog(false)}>
                إلغاء
              </Button>
              <Button variant="destructive" onClick={clearBalance} disabled={clearingBalance}>
                {clearingBalance ? (
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Trash2 className="h-4 w-4 mr-2" />
                )}
                تصفير الرصيد
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Manual Movement Dialog */}
        <Dialog open={showMovementDialog} onOpenChange={setShowMovementDialog}>
          <DialogTrigger asChild>
            <Card className="cursor-pointer hover:shadow-md transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-center space-x-2 rtl:space-x-reverse">
                  <Plus className="h-8 w-8 text-blue-600" />
                  <div>
                    <h3 className="font-semibold">حركة يدوية</h3>
                    <p className="text-sm text-gray-600">إضافة حركة مالية يدوية</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>إضافة حركة مالية يدوية</DialogTitle>
              <DialogDescription>
                إضافة حركة مالية يدوية للوسيط {data.selectedIntermediary?.name || 'المختار'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="movementType">نوع الحركة</Label>
                <Select value={movementForm.movementType} onValueChange={(value: 'credit' | 'debit') => setMovementForm({...movementForm, movementType: value})}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="credit">دائن (دفع منهم لنا)</SelectItem>
                    <SelectItem value="debit">مدين (طلب منا لهم)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="movementAmount">المبلغ (€)</Label>
                <Input
                  id="movementAmount"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={movementForm.amount}
                  onChange={(e) => setMovementForm({...movementForm, amount: e.target.value})}
                />
              </div>

              <div>
                <Label htmlFor="movementDescription">الوصف</Label>
                <Textarea
                  id="movementDescription"
                  placeholder="وصف الحركة..."
                  value={movementForm.description}
                  onChange={(e) => setMovementForm({...movementForm, description: e.target.value})}
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowMovementDialog(false)}>
                إلغاء
              </Button>
              <Button onClick={addManualMovement} disabled={savingMovement}>
                {savingMovement ? (
                  <RefreshCw className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  <Plus className="h-4 w-4 mr-2" />
                )}
                إضافة الحركة
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">نظرة عامة</TabsTrigger>
          <TabsTrigger value="movements">الحركات</TabsTrigger>
          <TabsTrigger value="balances">الأرصدة</TabsTrigger>
          <TabsTrigger value="invoices">الفواتير</TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          {data.selectedIntermediary && (
            <>
              {/* Selected Intermediary Summary */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    {data.selectedIntermediary.name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold text-green-600">
                        {formatCurrency(data.summary.totalCredits)}
                      </div>
                      <div className="text-sm text-gray-600">إجمالي الائتمان</div>
                    </div>
                    
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-2xl font-bold text-red-600">
                        {formatCurrency(data.summary.totalDebits)}
                      </div>
                      <div className="text-sm text-gray-600">إجمالي المدين</div>
                    </div>
                    
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className={`text-2xl font-bold ${data.summary.netBalance >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {formatCurrency(data.summary.netBalance)}
                      </div>
                      <div className="text-sm text-gray-600">صافي الرصيد</div>
                    </div>
                    
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <div className="text-sm text-gray-600">الحالة</div>
                      <Badge variant={data.summary.netBalance > 0 ? 'default' : data.summary.netBalance < 0 ? 'destructive' : 'secondary'}>
                        {data.summary.netBalance > 0 ? 'مدين لنا' : data.summary.netBalance < 0 ? 'دائن له' : 'رصيد صفر'}
                      </Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Overall Summary */}
              <Card>
                <CardHeader>
                  <CardTitle>ملخص عام لجميع الوسطاء</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="text-center p-4 bg-green-50 rounded-lg">
                      <div className="text-2xl font-bold text-green-600">
                        {formatCurrency(data.summary.totalOwedToUs)}
                      </div>
                      <div className="text-sm text-green-700">إجمالي المدين لنا</div>
                    </div>
                    
                    <div className="text-center p-4 bg-red-50 rounded-lg">
                      <div className="text-2xl font-bold text-red-600">
                        {formatCurrency(data.summary.totalWeOwe)}
                      </div>
                      <div className="text-sm text-red-700">إجمالي الدائن لهم</div>
                    </div>
                    
                    <div className="text-center p-4 bg-blue-50 rounded-lg">
                      <div className={`text-2xl font-bold ${(data.summary.totalOwedToUs - data.summary.totalWeOwe) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {formatCurrency(data.summary.totalOwedToUs - data.summary.totalWeOwe)}
                      </div>
                      <div className="text-sm text-blue-700">صافي الموقف المالي</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          )}
        </TabsContent>

        {/* Movements Tab */}
        <TabsContent value="movements" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>حركات الحساب</CardTitle>
            </CardHeader>
            <CardContent>
              {data.movements.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>النوع</TableHead>
                      <TableHead>المبلغ</TableHead>
                      <TableHead>الوصف</TableHead>
                      <TableHead>النوع</TableHead>
                      <TableHead>التاريخ</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.movements.map((movement) => (
                      <TableRow key={movement.id}>
                        <TableCell>
                          <Badge variant={movement.movementType === 'credit' ? 'default' : 'destructive'}>
                            {movement.movementType === 'credit' ? 'دائن' : 'مدين'}
                          </Badge>
                        </TableCell>
                        <TableCell className={movement.movementType === 'credit' ? 'text-green-600' : 'text-red-600'}>
                          {formatCurrency(parseFloat(movement.amount))}
                        </TableCell>
                        <TableCell>{movement.description}</TableCell>
                        <TableCell>{movement.relatedType}</TableCell>
                        <TableCell>{formatDate(movement.createdAt)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  لا توجد حركات مالية
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Balances Tab */}
        <TabsContent value="balances" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>أرصدة جميع الوسطاء</CardTitle>
            </CardHeader>
            <CardContent>
              {data.allIntermediariesSummary.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>اسم الوسيط</TableHead>
                      <TableHead>النوع</TableHead>
                      <TableHead>إجمالي الائتمان</TableHead>
                      <TableHead>إجمالي المدين</TableHead>
                      <TableHead>صافي الرصيد</TableHead>
                      <TableHead>الحالة</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.allIntermediariesSummary.map((inter) => (
                      <TableRow key={inter.id}>
                        <TableCell className="font-medium">{inter.name}</TableCell>
                        <TableCell>{inter.type}</TableCell>
                        <TableCell className="text-green-600">
                          {formatCurrency(inter.totalCredits)}
                        </TableCell>
                        <TableCell className="text-red-600">
                          {formatCurrency(inter.totalDebits)}
                        </TableCell>
                        <TableCell className={inter.netBalance >= 0 ? 'text-green-600' : 'text-red-600'}>
                          {formatCurrency(inter.netBalance)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={inter.netBalance > 0 ? 'default' : inter.netBalance < 0 ? 'destructive' : 'secondary'}>
                            {inter.netBalance > 0 ? 'مدين لنا' : inter.netBalance < 0 ? 'دائن له' : 'رصيد صفر'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  لا توجد بيانات أرصدة
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Invoices Tab */}
        <TabsContent value="invoices" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>تاريخ الفواتير</CardTitle>
            </CardHeader>
            <CardContent>
              {data.invoiceHistory.length > 0 ? (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>رقم الفاتورة</TableHead>
                      <TableHead>المبلغ الإجمالي</TableHead>
                      <TableHead>المبلغ المدفوع</TableHead>
                      <TableHead>حالة الدفع</TableHead>
                      <TableHead>نسبتنا</TableHead>
                      <TableHead>نسبتهم</TableHead>
                      <TableHead>التاريخ</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.invoiceHistory.map((invoice) => (
                      <TableRow key={invoice.invoiceId}>
                        <TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
                        <TableCell>{formatCurrency(parseFloat(invoice.totalAmount))}</TableCell>
                        <TableCell>{formatCurrency(parseFloat(invoice.paidAmount))}</TableCell>
                        <TableCell>
                          <Badge variant={
                            invoice.paymentStatus === 'paid' ? 'default' :
                            invoice.paymentStatus === 'partial' ? 'secondary' : 'destructive'
                          }>
                            {invoice.paymentStatus === 'paid' ? 'مدفوع' :
                             invoice.paymentStatus === 'partial' ? 'جزئي' : 'غير مدفوع'}
                          </Badge>
                        </TableCell>
                        <TableCell>{invoice.ourPercentage}%</TableCell>
                        <TableCell>{invoice.theirPercentage}%</TableCell>
                        <TableCell>{formatDate(invoice.createdAt)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  لا توجد فواتير للوسيط المختار
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}