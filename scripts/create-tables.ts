import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from '../src/lib/db/schema';

async function createTables() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || "postgresql://localhost:5432/invoice_system",
  });

  console.log('🔄 Creating PostgreSQL database tables...');
  
  try {
    // Create all tables using raw SQL to avoid esbuild issues
    await pool.query(`
      -- Create UUID extension
      CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

      -- Users table
      CREATE TABLE IF NOT EXISTS users (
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
      CREATE TABLE IF NOT EXISTS companies (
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
      CREATE TABLE IF NOT EXISTS clients (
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
      CREATE TABLE IF NOT EXISTS company_payment_methods (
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
      CREATE TABLE IF NOT EXISTS intermediaries (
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
      CREATE INDEX IF NOT EXISTS idx_companies_user_id ON companies(user_id);
      CREATE INDEX IF NOT EXISTS idx_clients_user_id ON clients(user_id);
      CREATE INDEX IF NOT EXISTS idx_intermediaries_user_id ON intermediaries(user_id);
      CREATE INDEX IF NOT EXISTS idx_company_payment_methods_company_id ON company_payment_methods(company_id);
      CREATE INDEX IF NOT EXISTS idx_company_payment_methods_client_id ON company_payment_methods(client_id);
    `);

    console.log('✅ Database tables created successfully!');
    
  } catch (error) {
    console.error('❌ Failed to create tables:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  createTables().then(() => {
    console.log('✅ Database setup completed');
    process.exit(0);
  }).catch((error) => {
    console.error('❌ Database setup failed:', error);
    process.exit(1);
  });
}

export { createTables };