'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function UnpaidInvoicesReport() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">كشف الفواتير غير المدفوعة</h1>
          <p className="text-gray-600 mt-2">عرض جميع الفواتير المستحقة والمتأخرة</p>
        </div>
        <Button>
          <RefreshCw className="ml-2 h-4 w-4" />
          تحديث القائمة
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي المستحق</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">125,450 ر.س</div>
            <p className="text-xs text-muted-foreground">15 فاتورة مستحقة</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">متأخر +30 يوم</CardTitle>
            <AlertTriangle className="h-4 w-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">67,890 ر.س</div>
            <p className="text-xs text-muted-foreground">8 فواتير متأخرة</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">متأخر +60 يوم</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-700">45,200 ر.س</div>
            <p className="text-xs text-muted-foreground">5 فواتير حرجة</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>قائمة الفواتير غير المدفوعة</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {[
              { id: 'INV-001', client: 'شركة النجاح', amount: '25,000', days: 45, status: 'متأخر' },
              { id: 'INV-002', client: 'مؤسسة التقدم', amount: '18,500', days: 30, status: 'مستحق' },
              { id: 'INV-003', client: 'شركة الابتكار', amount: '32,750', days: 15, status: 'قريب الاستحقاق' },
            ].map((invoice) => (
              <div key={invoice.id} className="flex items-center justify-between p-4 border rounded-lg">
                <div className="flex items-center space-x-4">
                  <div>
                    <p className="font-medium">{invoice.id}</p>
                    <p className="text-sm text-gray-600">{invoice.client}</p>
                  </div>
                </div>
                <div className="flex items-center space-x-4">
                  <div className="text-right">
                    <p className="font-medium">{invoice.amount} ر.س</p>
                    <p className="text-sm text-gray-600">{invoice.days} يوم</p>
                  </div>
                  <Badge variant={invoice.days > 30 ? 'destructive' : 'secondary'}>
                    {invoice.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}