import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { v4 as uuidv4 } from 'uuid';

// مسار قاعدة البيانات المحلية
const DB_DIR = join(process.cwd(), 'database');
const USERS_FILE = join(DB_DIR, 'users.json');
const CLIENTS_FILE = join(DB_DIR, 'clients.json');
const COMPANIES_FILE = join(DB_DIR, 'companies.json');
const INTERMEDIARIES_FILE = join(DB_DIR, 'intermediaries.json');

// التأكد من وجود مجلد قاعدة البيانات
if (!existsSync(DB_DIR)) {
  mkdirSync(DB_DIR, { recursive: true });
}

// أنواع البيانات
export interface User {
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

export interface Client {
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

export interface Company {
  id: string;
  userId: string;
  name: string;
  address: string;
  logo?: string;
  logoPosition?: any;
  emailInfo?: string;
  emailConfig?: any;
  paymentMethods?: any[]; // إضافة طرق الدفع
  createdAt: string;
  updatedAt: string;
}

export interface Intermediary {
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

// قاعدة البيانات المحاكية
export class Database {
  // وظائف مساعدة للملفات
  private static readFile<T>(filePath: string, defaultData: T[] = []): T[] {
    try {
      if (existsSync(filePath)) {
        const content = readFileSync(filePath, 'utf-8');
        return JSON.parse(content);
      }
      return defaultData;
    } catch (error) {
      console.error(`خطأ في قراءة الملف ${filePath}:`, error);
      return defaultData;
    }
  }

  private static writeFile<T>(filePath: string, data: T[]): boolean {
    try {
      writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
      return true;
    } catch (error) {
      console.error(`خطأ في كتابة الملف ${filePath}:`, error);
      return false;
    }
  }

  // Users
  static getUsers(): User[] {
    return this.readFile<User>(USERS_FILE, []);
  }

  static saveUsers(users: User[]): boolean {
    return this.writeFile(USERS_FILE, users);
  }

  static addUser(userData: Omit<User, 'id' | 'createdAt' | 'updatedAt'>): User {
    const users = this.getUsers();
    const newUser: User = {
      ...userData,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    users.push(newUser);
    this.saveUsers(users);
    return newUser;
  }

  static updateUser(id: string, updates: Partial<User>): User | null {
    const users = this.getUsers();
    const index = users.findIndex(u => u.id === id);
    if (index === -1) return null;
    
    users[index] = {
      ...users[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    
    this.saveUsers(users);
    return users[index];
  }

  static deleteUser(id: string): boolean {
    const users = this.getUsers();
    const filtered = users.filter(u => u.id !== id);
    if (filtered.length === users.length) return false;
    return this.saveUsers(filtered);
  }

  static findUserByUsername(username: string): User | null {
    const users = this.getUsers();
    return users.find(u => u.username === username) || null;
  }

  static findUserByEmail(email: string): User | null {
    const users = this.getUsers();
    return users.find(u => u.email === email) || null;
  }

  // Clients
  static getClients(userId?: string): Client[] {
    const clients = this.readFile<Client>(CLIENTS_FILE, []);
    return userId ? clients.filter(c => c.userId === userId) : clients;
  }

  static saveClients(clients: Client[]): boolean {
    return this.writeFile(CLIENTS_FILE, clients);
  }

  static addClient(clientData: Omit<Client, 'id' | 'createdAt' | 'updatedAt'>): Client {
    const clients = this.getClients();
    const newClient: Client = {
      ...clientData,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    clients.push(newClient);
    this.saveClients(clients);
    return newClient;
  }

  static updateClient(id: string, updates: Partial<Client>): Client | null {
    const clients = this.getClients();
    const index = clients.findIndex(c => c.id === id);
    if (index === -1) return null;
    
    clients[index] = {
      ...clients[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    
    this.saveClients(clients);
    return clients[index];
  }

  static deleteClient(id: string): boolean {
    const clients = this.getClients();
    const filtered = clients.filter(c => c.id !== id);
    if (filtered.length === clients.length) return false;
    return this.saveClients(filtered);
  }

  static findClientById(id: string): Client | null {
    const clients = this.getClients();
    return clients.find(c => c.id === id) || null;
  }

  // Companies
  static getCompanies(userId?: string): Company[] {
    const companies = this.readFile<Company>(COMPANIES_FILE, []);
    return userId ? companies.filter(c => c.userId === userId) : companies;
  }

  static saveCompanies(companies: Company[]): boolean {
    return this.writeFile(COMPANIES_FILE, companies);
  }

  static addCompany(companyData: Omit<Company, 'id' | 'createdAt' | 'updatedAt'>): Company {
    const companies = this.getCompanies();
    const newCompany: Company = {
      ...companyData,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    companies.push(newCompany);
    this.saveCompanies(companies);
    return newCompany;
  }

  static updateCompany(id: string, updates: Partial<Company>): Company | null {
    const companies = this.getCompanies();
    const index = companies.findIndex(c => c.id === id);
    if (index === -1) return null;
    
    companies[index] = {
      ...companies[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    
    this.saveCompanies(companies);
    return companies[index];
  }

  static deleteCompany(id: string): boolean {
    const companies = this.getCompanies();
    const filtered = companies.filter(c => c.id !== id);
    if (filtered.length === companies.length) return false;
    return this.saveCompanies(filtered);
  }

  static findCompanyById(id: string): Company | null {
    const companies = this.getCompanies();
    return companies.find(c => c.id === id) || null;
  }

  // Intermediaries
  static getIntermediaries(userId?: string): Intermediary[] {
    const intermediaries = this.readFile<Intermediary>(INTERMEDIARIES_FILE, []);
    return userId ? intermediaries.filter(i => i.userId === userId) : intermediaries;
  }

  static saveIntermediaries(intermediaries: Intermediary[]): boolean {
    return this.writeFile(INTERMEDIARIES_FILE, intermediaries);
  }

  static addIntermediary(intermediaryData: Omit<Intermediary, 'id' | 'createdAt' | 'updatedAt'>): Intermediary {
    const intermediaries = this.getIntermediaries();
    const newIntermediary: Intermediary = {
      ...intermediaryData,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    intermediaries.push(newIntermediary);
    this.saveIntermediaries(intermediaries);
    return newIntermediary;
  }

  static updateIntermediary(id: string, updates: Partial<Intermediary>): Intermediary | null {
    const intermediaries = this.getIntermediaries();
    const index = intermediaries.findIndex(i => i.id === id);
    if (index === -1) return null;
    
    intermediaries[index] = {
      ...intermediaries[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    
    this.saveIntermediaries(intermediaries);
    return intermediaries[index];
  }

  static deleteIntermediary(id: string): boolean {
    const intermediaries = this.getIntermediaries();
    const filtered = intermediaries.filter(i => i.id !== id);
    if (filtered.length === intermediaries.length) return false;
    return this.saveIntermediaries(filtered);
  }

  static findIntermediaryById(id: string): Intermediary | null {
    const intermediaries = this.getIntermediaries();
    return intermediaries.find(i => i.id === id) || null;
  }

  // Initialize with sample data
  static initializeWithSampleData(): void {
    // إنشاء مستخدم تجريبي إذا لم يكن موجوداً
    const users = this.getUsers();
    if (users.length === 0) {
      this.addUser({
        username: 'admin',
        email: 'admin@system.com',
        password: '$2b$10$K8BpM7f7gJxYQQxKJqKdz.aY3jYvX1rZMpJRNs4.MsrKqtJKJGYTO', // password: 123456
        fullName: 'مدير النظام',
        role: 'admin',
        permissions: ['system_settings', 'manage_users', 'view_reports', 'manage_companies', 'manage_clients', 'manage_invoices', 'manage_finance'],
        isActive: true
      });
    }

    const demoUser = this.findUserByUsername('admin');
    if (!demoUser) return;

    // إنشاء شركات تجريبية
    const companies = this.getCompanies(demoUser.id);
    if (companies.length === 0) {
      this.addCompany({
        userId: demoUser.id,
        name: 'شركة النور للتجارة',
        address: 'الرياض، المملكة العربية السعودية',
        emailInfo: 'info@alnoor.com.sa'
      });

      this.addCompany({
        userId: demoUser.id,
        name: 'مؤسسة الخليج للأعمال',
        address: 'جدة، المملكة العربية السعودية',
        emailInfo: 'contact@gulf-business.com'
      });
    }

    // إنشاء عملاء تجريبيين
    const clients = this.getClients(demoUser.id);
    if (clients.length === 0) {
      this.addClient({
        userId: demoUser.id,
        name: 'أحمد محمد',
        address: 'الرياض، المملكة العربية السعودية',
        iban: 'SA0380000000608010167519',
        email: 'ahmed@example.com',
        phone: '+966501234567',
        isEuClient: false
      });

      this.addClient({
        userId: demoUser.id,
        name: 'فاطمة علي',
        address: 'جدة، المملكة العربية السعودية',
        iban: 'SA0380000000608010167520',
        email: 'fatima@example.com',
        phone: '+966507654321',
        isEuClient: false
      });

      this.addClient({
        userId: demoUser.id,
        name: 'شركة المستقبل التقني',
        address: 'الدمام، المملكة العربية السعودية',
        iban: 'SA0380000000608010167521',
        email: 'future@tech.com',
        phone: '+966551234567',
        isEuClient: false
      });
    }

    // إنشاء وسطاء تجريبيين
    const intermediaries = this.getIntermediaries(demoUser.id);
    if (intermediaries.length === 0) {
      this.addIntermediary({
        userId: demoUser.id,
        name: 'وسيط التجارة الأول',
        type: 'intermediary',
        email: 'first@intermediary.com',
        phone: '+966541234567',
        initialBalance: '10000.00',
        currentBalance: '8500.00'
      });

      this.addIntermediary({
        userId: demoUser.id,
        name: 'الممول العربي',
        type: 'financer',
        email: 'arab@financer.com',
        phone: '+966561234567',
        initialBalance: '50000.00',
        currentBalance: '45000.00'
      });
    }

    console.log('✅ تم تهيئة قاعدة البيانات المحلية بالبيانات التجريبية');
  }
}

// تهيئة البيانات التجريبية عند أول استخدام
Database.initializeWithSampleData();
