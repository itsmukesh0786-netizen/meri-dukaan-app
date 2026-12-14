import { Product, Customer, Expense, ShopSettings, User, DEFAULT_BILL_SLOGAN } from '../utils/billing';
import { DEFAULT_UPI_ID, DEFAULT_UPI_PAYEE_NAME } from '../utils/subscription';

export function createBlankShopSettings(shopName: string = 'मेरी दुकान'): ShopSettings {
  return {
    shopName: shopName.trim() || 'मेरी दुकान',
    phone: '',
    address: '',
    gst: '',
    prefix: 'MD',
    invoiceStartNumber: 1,
    billSlogan: DEFAULT_BILL_SLOGAN,
    upiId: DEFAULT_UPI_ID,
    upiPayeeName: DEFAULT_UPI_PAYEE_NAME,
  };
}

export const INITIAL_SETTINGS: ShopSettings = createBlankShopSettings('मेरी दुकान');

// Clean and empty arrays for fresh setup (zero sample/demo/seed data or default categories)
export const INITIAL_CATEGORIES: string[] = [];

export const INITIAL_EXPENSE_CATEGORIES: string[] = [];

export const INITIAL_PRODUCTS: Omit<Product, 'id' | 'updatedAt'>[] = [];

export const INITIAL_CUSTOMERS: Customer[] = [];

export const INITIAL_EXPENSES: Expense[] = [];

export const INITIAL_USERS: User[] = [];
