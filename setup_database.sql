-- إنشاء قاعدة البيانات وإعداد الجداول
-- Run this script to setup the database

-- Users table - نظام المستخدمين والموظفين
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(100) NOT NULL UNIQUE,
  email VARCHAR(255) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'employee',
  permissions JSONB DEFAULT '[]'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Companies table - شركاتنا
CREATE TABLE IF NOT EXISTS companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  address TEXT NOT NULL,
  logo TEXT,
  logo_position JSONB,
  email_info VARCHAR(255),
  email_config JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Clients table - العملاء
CREATE TABLE IF NOT EXISTS clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  customer_number VARCHAR(50),
  name VARCHAR(255) NOT NULL,
  address TEXT NOT NULL,
  email VARCHAR(255),
  phone VARCHAR(50),
  iban VARCHAR(50) NOT NULL,
  vat_number VARCHAR(50),
  btw_number VARCHAR(50),
  kvk_number VARCHAR(50),
  is_eu_client BOOLEAN DEFAULT false,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Intermediaries table - الوسطاء والممولين
CREATE TABLE IF NOT EXISTS intermediaries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL, -- 'intermediary', 'financer'
  email VARCHAR(255),
  phone VARCHAR(50),
  initial_balance DECIMAL(10, 2) DEFAULT 0,
  current_balance DECIMAL(10, 2) DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Payment methods for companies - طرق الدفع للشركات
CREATE TABLE IF NOT EXISTS company_payment_methods (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  bank_name VARCHAR(255) NOT NULL,
  our_iban VARCHAR(50) NOT NULL,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
  client_bank_name VARCHAR(255),
  client_account_number VARCHAR(100),
  account_type VARCHAR(20) DEFAULT 'iban',
  invoice_prefix VARCHAR(20) NOT NULL,
  last_invoice_number INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- إنشاء مستخدم تجريبي
INSERT INTO users (id, username, email, password, full_name, role, permissions) 
VALUES (
  'demo-user-id',
  'admin',
  'admin@system.com',
  '$2b$10$K8BpM7f7gJxYQQxKJqKdz.aY3jYvX1rZMpJRNs4.MsrKqtJKJGYTO', -- password: 123456
  'مدير النظام',
  'admin',
  '["system_settings", "manage_users", "view_reports", "manage_companies", "manage_clients", "manage_invoices", "manage_finance"]'::jsonb
) ON CONFLICT (username) DO NOTHING;

-- إدراج بيانات تجريبية للشركات
INSERT INTO companies (id, user_id, name, address, email_info) 
VALUES (
  'demo-company-1',
  'demo-user-id',
  'شركة النور للتجارة',
  'الرياض، المملكة العربية السعودية',
  'info@alnoor.com.sa'
), (
  'demo-company-2',
  'demo-user-id',
  'مؤسسة الخليج للأعمال',
  'جدة، المملكة العربية السعودية',
  'contact@gulf-business.com'
) ON CONFLICT (id) DO NOTHING;

-- إدراج بيانات تجريبية للعملاء
INSERT INTO clients (id, user_id, name, address, iban, email, phone) 
VALUES (
  'demo-client-1',
  'demo-user-id',
  'أحمد محمد',
  'الرياض، المملكة العربية السعودية',
  'SA0380000000608010167519',
  'ahmed@example.com',
  '+966501234567'
), (
  'demo-client-2',
  'demo-user-id',
  'فاطمة علي',
  'جدة، المملكة العربية السعودية',
  'SA0380000000608010167520',
  'fatima@example.com',
  '+966507654321'
), (
  'demo-client-3',
  'demo-user-id',
  'شركة المستقبل التقني',
  'الدمام، المملكة العربية السعودية',
  'SA0380000000608010167521',
  'future@tech.com',
  '+966551234567'
) ON CONFLICT (id) DO NOTHING;

-- إدراج بيانات تجريبية للوسطاء
INSERT INTO intermediaries (id, user_id, name, type, email, phone, initial_balance, current_balance) 
VALUES (
  'demo-intermediary-1',
  'demo-user-id',
  'وسيط التجارة الأول',
  'intermediary',
  'first@intermediary.com',
  '+966541234567',
  10000.00,
  8500.00
), (
  'demo-financer-1',
  'demo-user-id',
  'الممول العربي',
  'financer',
  'arab@financer.com',
  '+966561234567',
  50000.00,
  45000.00
) ON CONFLICT (id) DO NOTHING;

-- إضافة indexes للأداء
CREATE INDEX IF NOT EXISTS idx_companies_user_id ON companies(user_id);
CREATE INDEX IF NOT EXISTS idx_clients_user_id ON clients(user_id);
CREATE INDEX IF NOT EXISTS idx_clients_name ON clients(name);
CREATE INDEX IF NOT EXISTS idx_intermediaries_user_id ON intermediaries(user_id);
CREATE INDEX IF NOT EXISTS idx_intermediaries_type ON intermediaries(type);

-- Update triggers للـ updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ language 'plpgsql';

-- تطبيق triggers على الجداول
DROP TRIGGER IF EXISTS update_companies_updated_at ON companies;
CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON companies FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_clients_updated_at ON clients;
CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON clients FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_intermediaries_updated_at ON intermediaries;
CREATE TRIGGER update_intermediaries_updated_at BEFORE UPDATE ON intermediaries FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_users_updated_at ON users;
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
