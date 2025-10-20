'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { TrendingUp, DollarSign, BarChart3, RefreshCw } from 'lucide-react';

export default function CompanyProfitsReport() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">كشف الأرباح الخاصة بشركة</h1>
          <p className="text-gray-600 mt-2">تحليل مفصل لأرباح وإيرادات الشركة</p>
        </div>
        <Button>
          <RefreshCw className="ml-2 h-4 w-4" />
          تحديث التقرير
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">الإيرادات الإجمالية</CardTitle>
            <DollarSign className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">1,250,000 ر.س</div>
            <p className="text-xs text-muted-foreground">+20% من الشهر الماضي</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">صافي الربح</CardTitle>
            <TrendingUp className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">875,000 ر.س</div>
            <p className="text-xs text-muted-foreground">هامش ربح 70%</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">المصاريف</CardTitle>
            <BarChart3 className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">375,000 ر.س</div>
            <p className="text-xs text-muted-foreground">30% من الإيرادات</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">عدد الفواتير</CardTitle>
            <BarChart3 className="h-4 w-4 text-purple-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">156</div>
            <p className="text-xs text-muted-foreground">هذا الشهر</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>الأرباح الشهرية</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { month: 'يناير 2024', revenue: '950,000', profit: '665,000', margin: '70%' },
                { month: 'فبراير 2024', revenue: '1,100,000', profit: '770,000', margin: '70%' },
                { month: 'مارس 2024', revenue: '1,250,000', profit: '875,000', margin: '70%' },
              ].map((data) => (
                <div key={data.month} className="flex items-center justify-between p-3 border rounded">
                  <div>
                    <p className="font-medium">{data.month}</p>
                    <p className="text-sm text-gray-600">هامش: {data.margin}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-green-600">{data.profit} ر.س</p>
                    <p className="text-sm text-gray-600">من {data.revenue} ر.س</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>أفضل العملاء ربحية</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {[
                { client: 'شركة النجاح للتجارة', profit: '185,000', deals: 15, rating: 'ممتاز' },
                { client: 'مؤسسة التقدم', profit: '142,000', deals: 12, rating: 'جيد جداً' },
                { client: 'شركة الابتكار', profit: '98,000', deals: 8, rating: 'جيد' },
              ].map((client) => (
                <div key={client.client} className="flex items-center justify-between p-3 border rounded">
                  <div>
                    <p className="font-medium">{client.client}</p>
                    <p className="text-sm text-gray-600">{client.deals} صفقة</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium text-green-600">{client.profit} ر.س</p>
                    <Badge variant="outline">
                      {client.rating}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>توزيع الأرباح حسب نوع الفاتورة</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 border rounded">
              <h3 className="font-medium text-blue-600">فواتير رقمية</h3>
              <p className="text-2xl font-bold mt-2">425,000 ر.س</p>
              <p className="text-sm text-gray-600">48.6% من الأرباح</p>
            </div>
            <div className="text-center p-4 border rounded">
              <h3 className="font-medium text-green-600">فواتير حقيقية</h3>
              <p className="text-2xl font-bold mt-2">350,000 ر.س</p>
              <p className="text-sm text-gray-600">40% من الأرباح</p>
            </div>
            <div className="text-center p-4 border rounded">
              <h3 className="font-medium text-purple-600">فواتير PDF</h3>
              <p className="text-2xl font-bold mt-2">100,000 ر.س</p>
              <p className="text-sm text-gray-600">11.4% من الأرباح</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}