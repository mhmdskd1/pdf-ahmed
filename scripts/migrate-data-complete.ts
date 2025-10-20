import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { Pool } from 'pg';
import { createTables } from './create-tables';

// مسارات ملفات JSON
const DB_DIR = join(process.cwd(), 'database');
const USERS_FILE = join(DB_DIR, 'users.json');
const COMPANIES_FILE = join(DB_DIR, 'companies.json');
const CLIENTS_FILE = join(DB_DIR, 'clients.json');
const INTERMEDIARIES_FILE = join(DB_DIR, 'intermediaries.json');

interface JSONUser {
  id: string;
  username: string;
  email: string;
  password: string;
  fullName: string;
  role: 'admin' | 'employee';
  permissions: string[];
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

interface JSONCompany {
  id: string;
  userId: string;
  name: string;
  address: string;
  logo?: string;
  logoPosition?: any;
  emailInfo?: string;
  emailConfig?: any;
  paymentMethods?: any[];
  createdAt: string;
  updatedAt: string;
}

interface JSONClient {
  id: string;
  userId: string;
  customerNumber?: string;
  name: string;
  address: string;
  email?: string;
  phone?: string;
  iban: string;
  vatNumber?: string;
  btwNumber?: string;
  kvkNumber?: string;
  isEuClient: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

interface JSONIntermediary {
  id: string;
  userId: string;
  name: string;
  type: 'intermediary' | 'financer';
  email?: string;
  phone?: string;
  initialBalance: string;
  currentBalance: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

function readJSONFile<T>(filePath: string): T[] {
  try {
    if (existsSync(filePath)) {
      const content = readFileSync(filePath, 'utf-8');
      return JSON.parse(content);
    }
    return [];
  } catch (error) {
    console.error(`Error reading file ${filePath}:`, error);
    return [];
  }
}

async function migrateData() {
  console.log('🔄 Starting complete migration from JSON to PostgreSQL...');
  
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL || "postgresql://localhost:5432/invoice_system",
  });
  
  try {
    // 1. Create tables first
    await createTables();
    
    // 2. Migrate Users
    console.log('📝 Migrating users...');
    const jsonUsers = readJSONFile<JSONUser>(USERS_FILE);
    
    for (const user of jsonUsers) {
      await pool.query(`
        INSERT INTO users (id, username, email, password, full_name, role, permissions, is_active, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT (id) DO NOTHING
      `, [
        user.id,
        user.username,
        user.email,
        user.password, // Password is already hashed in JSON
        user.fullName,
        user.role,
        JSON.stringify(user.permissions),
        user.isActive,
        new Date(user.createdAt),
        new Date(user.updatedAt)
      ]);
    }
    console.log(`✅ Migrated ${jsonUsers.length} users`);

    // 3. Migrate Clients
    console.log('📝 Migrating clients...');
    const jsonClients = readJSONFile<JSONClient>(CLIENTS_FILE);
    
    for (const client of jsonClients) {
      await pool.query(`
        INSERT INTO clients (id, user_id, customer_number, name, address, email, phone, iban, vat_number, btw_number, kvk_number, is_eu_client, notes, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
        ON CONFLICT (id) DO NOTHING
      `, [
        client.id,
        client.userId,
        client.customerNumber,
        client.name,
        client.address,
        client.email,
        client.phone,
        client.iban,
        client.vatNumber,
        client.btwNumber,
        client.kvkNumber,
        client.isEuClient,
        client.notes,
        new Date(client.createdAt),
        new Date(client.updatedAt)
      ]);
    }
    console.log(`✅ Migrated ${jsonClients.length} clients`);

    // 4. Migrate Companies
    console.log('📝 Migrating companies...');
    const jsonCompanies = readJSONFile<JSONCompany>(COMPANIES_FILE);
    
    for (const company of jsonCompanies) {
      // Insert company
      await pool.query(`
        INSERT INTO companies (id, user_id, name, address, logo, logo_position, email_info, email_config, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        ON CONFLICT (id) DO NOTHING
      `, [
        company.id,
        company.userId,
        company.name,
        company.address,
        company.logo,
        company.logoPosition ? JSON.stringify(company.logoPosition) : null,
        company.emailInfo,
        company.emailConfig ? JSON.stringify(company.emailConfig) : null,
        new Date(company.createdAt),
        new Date(company.updatedAt)
      ]);

      // Insert payment methods if they exist
      if (company.paymentMethods && company.paymentMethods.length > 0) {
        for (const paymentMethod of company.paymentMethods) {
          const pmId = paymentMethod.id || `pm_${Date.now()}_${Math.random()}`;
          await pool.query(`
            INSERT INTO company_payment_methods (id, company_id, bank_name, our_iban, client_id, client_bank_name, client_account_number, account_type, invoice_prefix, last_invoice_number, created_at)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
            ON CONFLICT (id) DO NOTHING
          `, [
            pmId,
            company.id,
            paymentMethod.bankName,
            paymentMethod.ourIban,
            paymentMethod.clientId,
            paymentMethod.clientBankName,
            paymentMethod.clientAccountNumber,
            paymentMethod.accountType || 'iban',
            paymentMethod.invoicePrefix,
            paymentMethod.lastInvoiceNumber || 0,
            new Date()
          ]);
        }
      }
    }
    console.log(`✅ Migrated ${jsonCompanies.length} companies`);

    // 5. Migrate Intermediaries
    console.log('📝 Migrating intermediaries...');
    const jsonIntermediaries = readJSONFile<JSONIntermediary>(INTERMEDIARIES_FILE);
    
    for (const intermediary of jsonIntermediaries) {
      await pool.query(`
        INSERT INTO intermediaries (id, user_id, name, type, email, phone, initial_balance, current_balance, notes, created_at, updated_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
        ON CONFLICT (id) DO NOTHING
      `, [
        intermediary.id,
        intermediary.userId,
        intermediary.name,
        intermediary.type,
        intermediary.email,
        intermediary.phone,
        intermediary.initialBalance,
        intermediary.currentBalance,
        intermediary.notes,
        new Date(intermediary.createdAt),
        new Date(intermediary.updatedAt)
      ]);
    }
    console.log(`✅ Migrated ${jsonIntermediaries.length} intermediaries`);

    console.log('🎉 Data migration completed successfully!');
    
  } catch (error) {
    console.error('❌ Data migration failed:', error);
    throw error;
  } finally {
    await pool.end();
  }
}

if (require.main === module) {
  migrateData().then(() => {
    console.log('✅ Migration script completed');
    process.exit(0);
  }).catch((error) => {
    console.error('❌ Migration script failed:', error);
    process.exit(1);
  });
}

export { migrateData };