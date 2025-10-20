#!/usr/bin/env ts-node

import { Pool } from 'pg';
import bcrypt from 'bcryptjs';

async function setupDatabase() {
  console.log('🚀 Setting up complete PostgreSQL database...');
  
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || "postgresql://localhost:5432/invoice_system",
  });

  try {
    // First, run table creation
    console.log('📋 Creating tables...');
    await pool.query(`
      -- Create UUID extension
      CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

      -- Drop tables if they exist (for clean setup)
      DROP TABLE IF EXISTS company_payment_methods CASCADE;
      DROP TABLE IF EXISTS intermediaries CASCADE;
      DROP TABLE IF EXISTS clients CASCADE;
      DROP TABLE IF EXISTS companies CASCADE;
      DROP TABLE IF EXISTS users CASCADE;

      -- Users table
      CREATE TABLE users (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        username VARCHAR(100) NOT NULL UNIQUE,
        email VARCHAR(255) NOT NULL UNIQUE,
        password VARCHAR(255) NOT NULL,
        full_name VARCHAR(255) NOT NULL,
        role VARCHAR(50) NOT NULL DEFAULT 'employee',
        permissions JSONB DEFAULT '[]',
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW() NOT NULL
      );

      -- Companies table
      CREATE TABLE companies (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        address TEXT NOT NULL,
        logo TEXT,
        logo_position JSONB,
        email_info VARCHAR(255),
        email_config JSONB,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW() NOT NULL
      );

      -- Clients table
      CREATE TABLE clients (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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
        created_at TIMESTAMP DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW() NOT NULL
      );

      -- Payment methods for companies
      CREATE TABLE company_payment_methods (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        company_id UUID NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
        bank_name VARCHAR(255) NOT NULL,
        our_iban VARCHAR(50) NOT NULL,
        client_id UUID REFERENCES clients(id) ON DELETE SET NULL,
        client_bank_name VARCHAR(255),
        client_account_number VARCHAR(100),
        account_type VARCHAR(20) DEFAULT 'iban',
        invoice_prefix VARCHAR(20) NOT NULL,
        last_invoice_number INTEGER DEFAULT 0,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      );

      -- Intermediaries table
      CREATE TABLE intermediaries (
        id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
        user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        name VARCHAR(255) NOT NULL,
        type VARCHAR(50) NOT NULL,
        email VARCHAR(255),
        phone VARCHAR(50),
        initial_balance DECIMAL(10,2) DEFAULT 0,
        current_balance DECIMAL(10,2) DEFAULT 0,
        notes TEXT,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL,
        updated_at TIMESTAMP DEFAULT NOW() NOT NULL
      );

      -- Create indexes for better performance
      CREATE INDEX idx_companies_user_id ON companies(user_id);
      CREATE INDEX idx_clients_user_id ON clients(user_id);
      CREATE INDEX idx_intermediaries_user_id ON intermediaries(user_id);
      CREATE INDEX idx_company_payment_methods_company_id ON company_payment_methods(company_id);
      CREATE INDEX idx_company_payment_methods_client_id ON company_payment_methods(client_id);
    `);

    console.log('✅ Tables created successfully!');
    
    // Create test admin user
    console.log('👤 Creating admin user...');
    const hashedPassword = await bcrypt.hash('admin123', 10);
    
    const adminResult = await pool.query(`
      INSERT INTO users (username, email, password, full_name, role, permissions, is_active)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
      RETURNING id
    `, [
      'admin',
      'admin@example.com',
      hashedPassword,
      'المدير العام',
      'admin',
      JSON.stringify(['create_invoices', 'view_invoices', 'edit_invoices', 'delete_invoices', 'manage_clients', 'manage_companies', 'manage_intermediaries', 'view_reports', 'manage_finances', 'manage_users', 'system_settings']),
      true
    ]);

    const adminId = adminResult.rows[0].id;
    console.log(`✅ Admin user created with ID: ${adminId}`);

    // Create sample client
    console.log('👥 Creating sample client...');
    const clientResult = await pool.query(`
      INSERT INTO clients (user_id, name, address, email, phone, iban, vat_number, is_eu_client)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING id
    `, [
      adminId,
      'شركة العميل التجريبي',
      'الرياض، المملكة العربية السعودية',
      'client@example.com',
      '+966501234567',
      'SA0380000000608010167519',
      '300123456789003',
      false
    ]);

    const clientId = clientResult.rows[0].id;
    console.log(`✅ Sample client created with ID: ${clientId}`);

    // Create sample company
    console.log('🏢 Creating sample company...');
    const companyResult = await pool.query(`
      INSERT INTO companies (user_id, name, address, email_info)
      VALUES ($1, $2, $3, $4)
      RETURNING id
    `, [
      adminId,
      'شركتنا التجريبية',
      'جدة، المملكة العربية السعودية',
      'company@example.com'
    ]);

    const companyId = companyResult.rows[0].id;
    console.log(`✅ Sample company created with ID: ${companyId}`);

    // Create sample payment method
    console.log('💳 Creating sample payment method...');
    await pool.query(`
      INSERT INTO company_payment_methods (company_id, client_id, bank_name, our_iban, invoice_prefix, last_invoice_number)
      VALUES ($1, $2, $3, $4, $5, $6)
    `, [
      companyId,
      clientId,
      'البنك الأهلي السعودي',
      'SA0380000000608010167519',
      'INV',
      0
    ]);

    // Create sample intermediary
    console.log('🤝 Creating sample intermediary...');
    await pool.query(`
      INSERT INTO intermediaries (user_id, name, type, email, phone, initial_balance, current_balance)
      VALUES ($1, $2, $3, $4, $5, $6, $7)
    `, [
      adminId,
      'الوسيط التجريبي',
      'intermediary',
      'intermediary@example.com',
      '+966501234568',
      '1000.00',
      '1000.00'
    ]);

    console.log('🎉 Database setup completed successfully!');
    console.log('📋 Summary:');
    console.log('   ✅ PostgreSQL tables created');
    console.log('   👤 Admin user: admin / admin123');
    console.log('   🏢 Sample company created');
    console.log('   👥 Sample client created');
    console.log('   💳 Sample payment method created');
    console.log('   🤝 Sample intermediary created');
    
  } catch (error) {
    console.error('❌ Database setup failed:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  setupDatabase().then(() => {
    console.log('✅ Setup completed successfully');
    process.exit(0);
  }).catch((error) => {
    console.error('❌ Setup failed:', error);
    process.exit(1);
  });
}

export { setupDatabase };