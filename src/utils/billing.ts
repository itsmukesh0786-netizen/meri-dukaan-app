/**
 * Pure business logic and calculation helpers for Meri Dukaan
 */

export const DEFAULT_SHOP_ID = 'shop-default';

export type UserRole = 'owner' | 'admin' | 'cashier' | 'inventory';

export type PaymentMode = 'नकद' | 'UPI' | 'कार्ड' | 'उधार' | 'मिश्रित';

export type ExpenseCategory = string;

export interface CartItem {
  productId: string;
  name: string;
  price: number;
  cost: number;
  qty: number;
  unit: string;
}

export interface Product {
  id: string;
  shopId?: string;
  sku: string;
  barcode?: string;
  name: string;
  category: string;
  purchasePrice: number;
  salePrice: number;
  qty: number;
  minStock: number;
  unit: string;
  updatedAt: string;
}

export interface CustomerTransaction {
  id: string;
  date: string;
  type: 'sale' | 'payment' | 'opening';
  amount: number;
  note: string;
}

export interface Customer {
  id: string;
  shopId?: string;
  name: string;
  phone: string;
  address: string;
  balance: number;
  transactions: CustomerTransaction[];
  updatedAt: string;
}

export interface Sale {
  id: string;
  shopId?: string;
  invoiceNo: string;
  date: string;
  customerId: string;
  customerName: string;
  customerPhone?: string;
  customerAddress?: string;
  items: CartItem[];
  subtotal: number;
  discount: number;
  total: number;
  paid: number;
  due: number;
  paymentMode: PaymentMode;
  profit: number;
  userId: string;
  userName: string;
}

export interface Expense {
  id: string;
  shopId?: string;
  date: string;
  category: ExpenseCategory;
  amount: number;
  note: string;
  createdBy: string;
  createdAt: string;
}

export const DEFAULT_BILL_SLOGAN = 'आपका भरोसा हमारी दुकान, फिर आइए हमारे भगवान।';
export const BILL_FOOTER_SUBLINE =
  'ग्राहक हमारे भगवान हैं, और हम भगवान को उधार दें इतनी हमारी औकात नहीं।';

export function resolveBillSlogan(slogan?: string | null): string {
  const cleaned = (slogan || '').trim();
  return cleaned || DEFAULT_BILL_SLOGAN;
}

export interface ShopSettings {
  shopName: string;
  phone: string;
  address: string;
  gst: string;
  prefix: string;
  invoiceStartNumber?: number;
  billSlogan?: string;
  upiId?: string;
  upiPayeeName?: string;
}

export interface User {
  id: string;
  shopId?: string;
  isCustomerAccount?: boolean;
  name: string;
  username: string;
  email?: string;
  role: UserRole;
  pinHash: string;
  active: boolean;
  createdAt: string;
}

/**
 * Format any number as Indian Rupee
 */
export function formatCurrency(amount: number): string {
  const safe = Number(amount) || 0;
  return new Intl.NumberFormat('hi-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
    minimumFractionDigits: safe % 1 === 0 ? 0 : 2,
  }).format(safe);
}

/**
 * Calculates cart subtotal, discount cap, final total and estimated profit
 */
export function calculateCartTotals(
  items: CartItem[],
  rawDiscount: number = 0
): {
  subtotal: number;
  discount: number;
  total: number;
  estimatedProfit: number;
  itemCount: number;
} {
  const subtotal = items.reduce((acc, item) => acc + item.price * item.qty, 0);
  const costTotal = items.reduce((acc, item) => acc + (item.cost || 0) * item.qty, 0);
  const discount = Math.max(0, Math.min(Number(rawDiscount) || 0, subtotal));
  const total = Math.max(0, subtotal - discount);
  const estimatedProfit = total - costTotal;
  const itemCount = items.reduce((acc, item) => acc + item.qty, 0);

  return {
    subtotal: Number(subtotal.toFixed(2)),
    discount: Number(discount.toFixed(2)),
    total: Number(total.toFixed(2)),
    estimatedProfit: Number(estimatedProfit.toFixed(2)),
    itemCount: Number(itemCount.toFixed(2)),
  };
}

/**
 * Generate invoice number formatted as PREFIX-YYYYMMDD-001
 */
export function generateInvoiceNumber(
  prefix: string = 'MD',
  date: Date = new Date(),
  dailySequence: number = 1
): string {
  const cleanPrefix = (prefix || 'MD').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const seq = String(Math.max(1, dailySequence)).padStart(3, '0');
  return `${cleanPrefix}-${yyyy}${mm}${dd}-${seq}`;
}

/**
 * Stock health status
 */
export function checkStockAlert(qty: number, minStock: number): 'out' | 'low' | 'ok' {
  if (qty <= 0) return 'out';
  if (qty <= minStock) return 'low';
  return 'ok';
}

/**
 * Role-based permission checker
 */
export function hasPermission(
  role: UserRole | undefined,
  action: 'billing' | 'stock' | 'customers' | 'expenses' | 'reports' | 'users' | 'settings'
): boolean {
  if (!role) return false;
  if (role === 'owner' || role === 'admin') return true;

  switch (action) {
    case 'billing':
    case 'customers':
      return role === 'cashier';
    case 'stock':
      return role === 'inventory';
    case 'reports':
      return role === 'cashier' || role === 'inventory';
    case 'expenses':
      return false;
    case 'users':
    case 'settings':
      return false;
    default:
      return false;
  }
}

/**
 * Hash PIN for secure local storage using SHA-256 (or fast fallback)
 */
export async function hashPin(pin: string): Promise<string> {
  const text = String(pin).trim();
  if (typeof globalThis !== 'undefined' && globalThis.crypto?.subtle) {
    const data = new TextEncoder().encode(text);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map(b => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic fallback if WebCrypto unavailable in test runner
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 'fallback-' + (h >>> 0).toString(16);
}

/**
 * Calculate report summary
 */
export function calculateReportMetrics(sales: Sale[], expenses: Expense[]) {
  const totalSales = sales.reduce((acc, s) => acc + (s.total || 0), 0);
  const totalPaid = sales.reduce((acc, s) => acc + (s.paid || 0), 0);
  const totalDues = sales.reduce((acc, s) => acc + (s.due || 0), 0);
  const grossProfit = sales.reduce((acc, s) => acc + (s.profit || 0), 0);
  const totalExpenses = expenses.reduce((acc, e) => acc + (e.amount || 0), 0);
  const netResult = grossProfit - totalExpenses;

  return {
    salesCount: sales.length,
    totalSales: Number(totalSales.toFixed(2)),
    totalPaid: Number(totalPaid.toFixed(2)),
    totalDues: Number(totalDues.toFixed(2)),
    grossProfit: Number(grossProfit.toFixed(2)),
    totalExpenses: Number(totalExpenses.toFixed(2)),
    netResult: Number(netResult.toFixed(2)),
  };
}

/**
 * Lookup product by scanned barcode, SKU, or product ID
 */
export function findProductByBarcode(products: Product[], rawCode: string): Product | undefined {
  if (!rawCode) return undefined;
  const code = rawCode.trim().toLowerCase();
  if (!code) return undefined;

  return products.find((p) => {
    if (p.barcode && p.barcode.trim().toLowerCase() === code) return true;
    if (p.sku && p.sku.trim().toLowerCase() === code) return true;
    if (p.id && p.id.toLowerCase() === code) return true;
    return false;
  });
}

/**
 * Play synthesized audio tone for barcode scan feedback (no external sound files required)
 */
export function playScannerBeep(type: 'success' | 'error' | 'warning' = 'success'): void {
  try {
    if (typeof window === 'undefined') return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (type === 'success') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.exponentialRampToValueAtTime(1320, now + 0.08);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
      osc.start(now);
      osc.stop(now + 0.12);
    } else if (type === 'warning') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.18);
      osc.start(now);
      osc.stop(now + 0.18);
    } else {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.setValueAtTime(180, now + 0.1);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    }
  } catch {
    // AudioContext blocked or not supported in environment
  }
}

