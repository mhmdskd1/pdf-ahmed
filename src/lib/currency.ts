/**
 * Currency formatting utilities for the invoice system
 * Default currency: EUR (Euro)
 */

// Main currency for the system
export const SYSTEM_CURRENCY = 'EUR';

// Currency symbol
export const CURRENCY_SYMBOL = '€';

// Format currency with Euro as default
export function formatCurrency(amount: number, currency: string = SYSTEM_CURRENCY): string {
  return new Intl.NumberFormat('ar-SA', {
    style: 'currency',
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// Format currency without symbol (just number with decimals)
export function formatCurrencyValue(amount: number): string {
  return new Intl.NumberFormat('ar-SA', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

// Parse currency string to number
export function parseCurrency(currencyString: string): number {
  const cleanString = currencyString.replace(/[^0-9.-]/g, '');
  return parseFloat(cleanString) || 0;
}

// Get currency info
export function getCurrencyInfo() {
  return {
    code: SYSTEM_CURRENCY,
    symbol: CURRENCY_SYMBOL,
    name: 'Euro',
    nameAr: 'يورو'
  };
}