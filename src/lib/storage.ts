import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';

// مسار تخزين البيانات
const DATA_DIR = join(process.cwd(), 'data');
const CLIENTS_FILE = join(DATA_DIR, 'clients.json');
const COMPANIES_FILE = join(DATA_DIR, 'companies.json');
const CONTACTS_FILE = join(DATA_DIR, 'contacts.json');

// التأكد من وجود مجلد البيانات
if (!existsSync(DATA_DIR)) {
  mkdirSync(DATA_DIR, { recursive: true });
}

// وظائف مساعدة للتخزين
export class LocalStorage {
  private static readFile(filePath: string, defaultData: any = []) {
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

  private static writeFile(filePath: string, data: any) {
    try {
      writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf-8');
      return true;
    } catch (error) {
      console.error(`خطأ في كتابة الملف ${filePath}:`, error);
      return false;
    }
  }

  // إدارة العملاء/جهات الاتصال
  static getContacts() {
    return this.readFile(CONTACTS_FILE, []);
  }

  static saveContacts(contacts: any[]) {
    return this.writeFile(CONTACTS_FILE, contacts);
  }

  static addContact(contact: any) {
    const contacts = this.getContacts();
    const nextId = contacts.length > 0 ? Math.max(...contacts.map((c: any) => parseInt(c.id) || 0)) + 1 : 1;
    
    const newContact = {
      id: nextId.toString(),
      ...contact,
      customerNumber: `CUST-${nextId.toString().padStart(4, '0')}`,
      createdAt: new Date().toISOString(),
    };
    
    contacts.push(newContact);
    this.saveContacts(contacts);
    return newContact;
  }

  static updateContact(id: string, contact: any) {
    const contacts = this.getContacts();
    const index = contacts.findIndex((c: any) => c.id === id);
    
    if (index !== -1) {
      contacts[index] = { ...contacts[index], ...contact, updatedAt: new Date().toISOString() };
      this.saveContacts(contacts);
      return contacts[index];
    }
    return null;
  }

  static deleteContact(id: string) {
    const contacts = this.getContacts();
    const filteredContacts = contacts.filter((c: any) => c.id !== id);
    
    if (filteredContacts.length !== contacts.length) {
      this.saveContacts(filteredContacts);
      return true;
    }
    return false;
  }

  // إدارة الشركات
  static getCompanies() {
    return this.readFile(COMPANIES_FILE, []);
  }

  static saveCompanies(companies: any[]) {
    return this.writeFile(COMPANIES_FILE, companies);
  }

  static addCompany(company: any) {
    const companies = this.getCompanies();
    const nextId = companies.length > 0 ? Math.max(...companies.map((c: any) => parseInt(c.id) || 0)) + 1 : 1;
    
    const newCompany = {
      id: nextId.toString(),
      ...company,
      createdAt: new Date().toISOString(),
    };
    
    companies.push(newCompany);
    this.saveCompanies(companies);
    return newCompany;
  }

  static updateCompany(id: string, company: any) {
    const companies = this.getCompanies();
    const index = companies.findIndex((c: any) => c.id === id);
    
    if (index !== -1) {
      companies[index] = { ...companies[index], ...company, updatedAt: new Date().toISOString() };
      this.saveCompanies(companies);
      return companies[index];
    }
    return null;
  }

  static deleteCompany(id: string) {
    const companies = this.getCompanies();
    const filteredCompanies = companies.filter((c: any) => c.id !== id);
    
    if (filteredCompanies.length !== companies.length) {
      this.saveCompanies(filteredCompanies);
      return true;
    }
    return false;
  }

  // إدارة العملاء (توحيد مع جهات الاتصال)
  static getClients() {
    // نستخدم نفس البيانات للعملاء وجهات الاتصال لتوحيد النظام
    return this.getContacts();
  }

  static saveClients(clients: any[]) {
    return this.saveContacts(clients);
  }

  static addClient(client: any) {
    return this.addContact(client);
  }

  static updateClient(id: string, client: any) {
    return this.updateContact(id, client);
  }

  static deleteClient(id: string) {
    return this.deleteContact(id);
  }
}