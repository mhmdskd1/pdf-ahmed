'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { UserCheck, Building2, Users, RefreshCw } from 'lucide-react';

export default function EntityReport() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">كشف وسيط / ممول / شركة</h1>
          <p className="text-gray-600 mt-2">تقرير شامل عن أداء جميع الكيانات</p>
        </div>
        <Button>
          <RefreshCw className="ml-2 h-4 w-4" />
          تحديث التقرير
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي الوسطاء</CardTitle>
            <UserCheck className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">12</div>
            <p className="text-xs text-muted-foreground">9 نشط، 3 غير نشط</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي الشركات</CardTitle>
            <Building2 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">5</div>
            <p className="text-xs text-muted-foreground">جميعها نشطة</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">إجمالي العملاء</CardTitle>
            <Users className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">28</div>
            <p className="text-xs text-muted-foreground">25 نشط، 3 غير نشط</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>أداء الوسطاء</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { name: 'وسيط الخليج', deals: 15, revenue: '450,000', status: 'ممتاز' },
                { name: 'وسيط النجاح', deals: 12, revenue: '380,000', status: 'جيد' },
                { name: 'وسيط التقدم', deals: 8, revenue: '240,000', status: 'متوسط' },
              ].map((broker) => (
                <div key={broker.name} className="flex items-center justify-between p-3 border rounded">
                  <div>
                    <p className="font-medium">{broker.name}</p>
                    <p className="text-sm text-gray-600">{broker.deals} صفقة</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{broker.revenue} ر.س</p>
                    <Badge variant={broker.status === 'ممتاز' ? 'default' : 'secondary'}>
                      {broker.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>أداء الشركات</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { name: 'شركة النور للتجارة', invoices: 25, revenue: '780,000', growth: '+15%' },
                { name: 'مؤسسة الخليج', invoices: 18, revenue: '560,000', growth: '+8%' },
                { name: 'شركة الابتكار', invoices: 12, revenue: '390,000', growth: '+12%' },
              ].map((company) => (
                <div key={company.name} className="flex items-center justify-between p-3 border rounded">
                  <div>
                    <p className="font-medium">{company.name}</p>
                    <p className="text-sm text-gray-600">{company.invoices} فاتورة</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">{company.revenue} ر.س</p>
                    <Badge variant="outline" className="text-green-600">
                      {company.growth}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}