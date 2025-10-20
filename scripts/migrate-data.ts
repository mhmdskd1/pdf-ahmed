import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { db } from '../src/lib/db';
import { users, companies, clients, intermediaries, companyPaymentMethods } from '../src/lib/db/schema';
import bcrypt from 'bcryptjs';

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
  console.log('🔄 Starting data migration from JSON to PostgreSQL...');
  
  try {
    // 1. Migrate Users
    console.log('📝 Migrating users...');
    const jsonUsers = readJSONFile<JSONUser>(USERS_FILE);
    
    for (const user of jsonUsers) {
      await db.insert(users).values({
        id: user.id,
        username: user.username,
        email: user.email,
        password: user.password, // Password is already hashed in JSON
        fullName: user.fullName,
        role: user.role,
        permissions: user.permissions,
        isActive: user.isActive,
        createdAt: new Date(user.createdAt),
        updatedAt: new Date(user.updatedAt),
      }).onConflictDoNothing();
    }
    console.log(`✅ Migrated ${jsonUsers.length} users`);

    // 2. Migrate Clients
    console.log('📝 Migrating clients...');
    const jsonClients = readJSONFile<JSONClient>(CLIENTS_FILE);
    
    for (const client of jsonClients) {
      await db.insert(clients).values({
        id: client.id,
        userId: client.userId,
        customerNumber: client.customerNumber,
        name: client.name,
        address: client.address,
        email: client.email,
        phone: client.phone,
        iban: client.iban,
        vatNumber: client.vatNumber,
        btwNumber: client.btwNumber,
        kvkNumber: client.kvkNumber,
        isEuClient: client.isEuClient,
        notes: client.notes,
        createdAt: new Date(client.createdAt),
        updatedAt: new Date(client.updatedAt),
      }).onConflictDoNothing();
    }
    console.log(`✅ Migrated ${jsonClients.length} clients`);

    // 3. Migrate Companies
    console.log('📝 Migrating companies...');
    const jsonCompanies = readJSONFile<JSONCompany>(COMPANIES_FILE);
    
    for (const company of jsonCompanies) {
      // Insert company
      await db.insert(companies).values({
        id: company.id,
        userId: company.userId,
        name: company.name,
        address: company.address,
        logo: company.logo,
        logoPosition: company.logoPosition,
        emailInfo: company.emailInfo,
        emailConfig: company.emailConfig,
        createdAt: new Date(company.createdAt),
        updatedAt: new Date(company.updatedAt),
      }).onConflictDoNothing();

      // Insert payment methods if they exist
      if (company.paymentMethods && company.paymentMethods.length > 0) {
        for (const paymentMethod of company.paymentMethods) {
          await db.insert(companyPaymentMethods).values({
            id: paymentMethod.id || `pm_${Date.now()}_${Math.random()}`,
            companyId: company.id,
            bankName: paymentMethod.bankName,
            ourIban: paymentMethod.ourIban,
            clientId: paymentMethod.clientId,
            clientBankName: paymentMethod.clientBankName,
            clientAccountNumber: paymentMethod.clientAccountNumber,
            accountType: paymentMethod.accountType || 'iban',
            invoicePrefix: paymentMethod.invoicePrefix,
            lastInvoiceNumber: paymentMethod.lastInvoiceNumber || 0,
            createdAt: new Date(),
          }).onConflictDoNothing();
        }
      }
    }
    console.log(`✅ Migrated ${jsonCompanies.length} companies`);

    // 4. Migrate Intermediaries
    console.log('📝 Migrating intermediaries...');
    const jsonIntermediaries = readJSONFile<JSONIntermediary>(INTERMEDIARIES_FILE);
    
    for (const intermediary of jsonIntermediaries) {
      await db.insert(intermediaries).values({
        id: intermediary.id,
        userId: intermediary.userId,
        name: intermediary.name,
        type: intermediary.type,
        email: intermediary.email,
        phone: intermediary.phone,
        initialBalance: intermediary.initialBalance,
        currentBalance: intermediary.currentBalance,
        notes: intermediary.notes,
        createdAt: new Date(intermediary.createdAt),
        updatedAt: new Date(intermediary.updatedAt),
      }).onConflictDoNothing();
    }
    console.log(`✅ Migrated ${jsonIntermediaries.length} intermediaries`);

    console.log('🎉 Data migration completed successfully!');
    
  } catch (error) {
    console.error('❌ Data migration failed:', error);
    throw error;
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