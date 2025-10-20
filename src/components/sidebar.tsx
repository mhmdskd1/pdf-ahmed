'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { 
  Home, 
  Users, 
  Building2, 
  FileText, 
  Calculator, 
  BarChart3, 
  Settings,
  Menu,
  X,
  LogOut,
  UserCheck,
  Receipt,
  Wallet,
  CreditCard,
  TrendingUp,
  AlertTriangle,
  PiggyBank,
  Coins,
  DollarSign,
  FileImage as FilePdf,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

interface MenuItem {
  id: string;
  label: string;
  icon: any;
  href?: string;
  children?: MenuItem[];
  permissions?: string[];
}

const menuItems: MenuItem[] = [
  {
    id: 'dashboard',
    label: 'الصفحة الرئيسية',
    icon: Home,
    href: '/dashboard',
  },
  {
    id: 'intermediaries',
    label: 'الوسطاء والممولين',
    icon: UserCheck,
    href: '/dashboard/intermediaries',
  },
  {
    id: 'clients',
    label: 'العملاء',
    icon: Users,
    href: '/dashboard/clients',
  },
  {
    id: 'companies',
    label: 'شركاتنا',
    icon: Building2,
    href: '/dashboard/companies',
  },
  {
    id: 'create-invoices',
    label: 'إنشاء الفواتير',
    icon: FileText,
    children: [
      {
        id: 'create-pdf-invoice',
        label: 'إنشاء فواتير PDF',
        icon: FilePdf,
        href: '/dashboard/invoices/create-pdf',
      },
      {
        id: 'create-digital-invoice',
        label: 'إنشاء فاتورة رقمية',
        icon: Calculator,
        href: '/dashboard/invoices/create-digital',
      },
    ],
  },
  {
    id: 'accounts',
    label: 'الحسابات',
    icon: Wallet,
    children: [
      {
        id: 'finance-real',
        label: 'الإدخالات للفواتير PDF',
        icon: Receipt,
        href: '/dashboard/finance/real',
      },
      {
        id: 'finance-digital',
        label: 'الإدخالات الرقمية',
        icon: TrendingUp,
        href: '/dashboard/finance/digital',
      },
    ],
  },
  {
    id: 'balances',
    label: 'الأرصدة',
    icon: PiggyBank,
    children: [
      {
        id: 'company-fund',
        label: 'صناديق الشركات',
        icon: PiggyBank,
        href: '/dashboard/finance/company-fund',
      },
      {
        id: 'intermediary-accounts',
        label: 'صناديق الوسطاء والممولين',
        icon: Coins,
        href: '/dashboard/finance/intermediary-accounts',
      },
      {
        id: 'expenses',
        label: 'المصاريف',
        icon: DollarSign,
        href: '/dashboard/finance/expenses',
      },
    ],
  },
  {
    id: 'invoices-log',
    label: 'سجل الفواتير',
    icon: Receipt,
    children: [
      {
        id: 'pdf-invoices',
        label: 'سجل الفواتير PDF',
        icon: FilePdf,
        href: '/dashboard/invoices/pdf',
      },
      {
        id: 'digital-invoices',
        label: 'سجل الفواتير الرقمية',
        icon: CreditCard,
        href: '/dashboard/invoices/digital',
      },
    ],
  },
  {
    id: 'reports',
    label: 'التقارير',
    icon: BarChart3,
    children: [
      {
        id: 'finance-reports',
        label: 'التقارير المالية',
        icon: BarChart3,
        href: '/dashboard/finance/reports',
      },
      {
        id: 'unpaid-invoices-report',
        label: 'كشف الفواتير غير المدفوعة',
        icon: AlertTriangle,
        href: '/dashboard/reports/unpaid-invoices',
      },
      {
        id: 'entity-report',
        label: 'كشف وسيط / ممول / شركة',
        icon: UserCheck,
        href: '/dashboard/reports/entity-report',
      },
      {
        id: 'company-profits',
        label: 'كشف الأرباح الخاصة بشركة',
        icon: TrendingUp,
        href: '/dashboard/reports/company-profits',
      },
    ],
  },
  {
    id: 'settings',
    label: 'الإعدادات',
    icon: Settings,
    href: '/dashboard/settings',
  },
];

interface SidebarProps {
  className?: string;
}

export function Sidebar({ className }: SidebarProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(
    // جميع القوائم المنسدلة مفتوحة افتراضياً
    new Set(['create-invoices', 'accounts', 'balances', 'invoices-log', 'reports'])
  );
  const pathname = usePathname();
  const { user, logout, hasPermission } = useAuth();

  const filteredMenuItems = menuItems; // عرض جميع العناصر لجميع المستخدمين

  const toggleExpanded = (itemId: string) => {
    setExpandedItems(prev => {
      const newSet = new Set(prev);
      if (newSet.has(itemId)) {
        newSet.delete(itemId);
      } else {
        newSet.add(itemId);
      }
      return newSet;
    });
  };

  const handleLogout = () => {
    logout();
    setIsOpen(false);
  };

  return (
    <>
      {/* Hamburger button */}
      <Button
        variant="ghost"
        size="sm"
        className="fixed top-4 right-4 z-50 lg:hidden"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? <X size={20} /> : <Menu size={20} />}
      </Button>

      {/* Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-40 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          'fixed right-0 top-0 h-full w-80 bg-white border-l border-gray-200 z-40 transform transition-transform duration-300 ease-in-out custom-scrollbar overflow-y-auto',
          isOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0',
          className
        )}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h1 className="text-xl font-bold text-gray-900">
                نظام إدارة الفواتير
              </h1>
              <Button
                variant="ghost"
                size="sm"
                className="lg:hidden"
                onClick={() => setIsOpen(false)}
              >
                <X size={16} />
              </Button>
            </div>
            {user && (
              <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                <p className="text-sm font-medium text-gray-900">{user.fullName}</p>
                <p className="text-xs text-gray-500">{user.email}</p>
                <div className="mt-1">
                  <span className={cn(
                    'inline-flex items-center px-2 py-1 rounded-full text-xs font-medium',
                    user.role === 'admin' 
                      ? 'bg-red-100 text-red-800' 
                      : 'bg-blue-100 text-blue-800'
                  )}>
                    {user.role === 'admin' ? 'مدير النظام' : 'موظف'}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Navigation */}
          <nav className="flex-1 p-4">
            <ul className="space-y-2">
              {filteredMenuItems.map((item) => {
                const Icon = item.icon;
                const isExpanded = expandedItems.has(item.id);
                const hasChildren = item.children && item.children.length > 0;
                const isActive = item.href && pathname === item.href;

                return (
                  <li key={item.id}>
                    {hasChildren ? (
                      // عنصر مع قائمة منسدلة
                      <div>
                        <button
                          onClick={() => toggleExpanded(item.id)}
                          className={cn(
                            'flex items-center justify-between w-full gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <Icon size={20} />
                            <span>{item.label}</span>
                          </div>
                          {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                        </button>
                        
                        {/* العناصر الفرعية */}
                        {isExpanded && (
                          <ul className="mt-2 space-y-1 mr-6">
                            {item.children?.map((child) => {
                              const ChildIcon = child.icon;
                              const isChildActive = child.href && pathname === child.href;
                              
                              return (
                                <li key={child.id}>
                                  <Link
                                    href={child.href || '#'}
                                    onClick={() => setIsOpen(false)}
                                    className={cn(
                                      'flex items-center gap-3 px-4 py-2 rounded-lg text-sm font-medium transition-colors',
                                      isChildActive
                                        ? 'bg-blue-50 text-blue-700 border-l-4 border-blue-700'
                                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                                    )}
                                  >
                                    <ChildIcon size={18} />
                                    <span>{child.label}</span>
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>
                    ) : (
                      // عنصر عادي بدون قائمة منسدلة
                      <Link
                        href={item.href || '#'}
                        onClick={() => setIsOpen(false)}
                        className={cn(
                          'flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors',
                          isActive
                            ? 'bg-blue-50 text-blue-700 border-l-4 border-blue-700'
                            : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                        )}
                      >
                        <Icon size={20} />
                        <span>{item.label}</span>
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Footer */}
          <div className="p-4 border-t border-gray-200">
            <Button
              variant="ghost"
              className="w-full justify-start gap-3 text-red-600 hover:text-red-700 hover:bg-red-50"
              onClick={handleLogout}
            >
              <LogOut size={20} />
              <span>تسجيل الخروج</span>
            </Button>
          </div>
        </div>
      </aside>

      {/* Main content spacer */}
      <div className="lg:mr-80" />
    </>
  );
}