import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCartTotals,
  generateInvoiceNumber,
  checkStockAlert,
  hasPermission,
  calculateReportMetrics,
  hashPin,
  formatCurrency,
  findProductByBarcode,
  CartItem,
  Sale,
  Expense,
} from './billing.js';

test('calculateCartTotals computes subtotal, discounts and estimated profit accurately', () => {
  const items: CartItem[] = [
    { productId: 'p1', name: 'फास्ट चार्जर 25W', price: 475, cost: 250, qty: 2, unit: 'पीस' },
    { productId: 'p2', name: 'Type-C डेटा केबल', price: 160, cost: 55, qty: 3, unit: 'पीस' },
  ];
  // Subtotal = (475 * 2) + (160 * 3) = 950 + 480 = 1430
  // Cost = (250 * 2) + (55 * 3) = 500 + 165 = 665
  // Discount = 130
  // Total = 1300
  // Profit = 1300 - 665 = 635

  const res = calculateCartTotals(items, 130);
  assert.equal(res.subtotal, 1430);
  assert.equal(res.discount, 130);
  assert.equal(res.total, 1300);
  assert.equal(res.estimatedProfit, 635);
  assert.equal(res.itemCount, 5);
});

test('calculateCartTotals clamps discount to subtotal if user enters excessively large discount', () => {
  const items: CartItem[] = [
    { productId: 'p1', name: 'बैक कवर', price: 150, cost: 35, qty: 1, unit: 'पीस' },
  ];
  const res = calculateCartTotals(items, 500);
  assert.equal(res.discount, 150);
  assert.equal(res.total, 0);
  assert.equal(res.estimatedProfit, -35);
});

test('generateInvoiceNumber formats correctly with date and sequence', () => {
  const d = new Date(2026, 9, 28); // 28 Oct 2026
  const inv = generateInvoiceNumber('MD', d, 7);
  assert.equal(inv, 'MD-20261028-007');
});

test('checkStockAlert detects out, low, and ok stock states', () => {
  assert.equal(checkStockAlert(0, 5), 'out');
  assert.equal(checkStockAlert(3, 5), 'low');
  assert.equal(checkStockAlert(5, 5), 'low');
  assert.equal(checkStockAlert(6, 5), 'ok');
});

test('hasPermission enforces role boundaries correctly', () => {
  assert.equal(hasPermission('owner', 'settings'), true);
  assert.equal(hasPermission('owner', 'users'), true);
  assert.equal(hasPermission('cashier', 'billing'), true);
  assert.equal(hasPermission('cashier', 'stock'), false);
  assert.equal(hasPermission('cashier', 'settings'), false);
  assert.equal(hasPermission('inventory', 'stock'), true);
  assert.equal(hasPermission('inventory', 'billing'), false);
});

test('calculateReportMetrics aggregates gross profit, expenses and net result', () => {
  const sales: Sale[] = [
    {
      id: 's1',
      invoiceNo: 'MD-20261028-001',
      date: '2026-10-28T10:00:00Z',
      customerId: 'c1',
      customerName: 'राम कुमार',
      items: [],
      subtotal: 1000,
      discount: 100,
      total: 900,
      paid: 500,
      due: 400,
      paymentMode: 'मिश्रित',
      profit: 350,
      userId: 'u1',
      userName: 'मालिक',
    },
    {
      id: 's2',
      invoiceNo: 'MD-20261028-002',
      date: '2026-10-28T11:00:00Z',
      customerId: '',
      customerName: 'नकद ग्राहक',
      items: [],
      subtotal: 500,
      discount: 0,
      total: 500,
      paid: 500,
      due: 0,
      paymentMode: 'UPI',
      profit: 200,
      userId: 'u1',
      userName: 'मालिक',
    },
  ];

  const expenses: Expense[] = [
    {
      id: 'e1',
      date: '2026-10-28',
      category: 'बिजली',
      amount: 150,
      note: 'दुकान बिजली बिल',
      createdBy: 'u1',
      createdAt: '2026-10-28T09:00:00Z',
    },
  ];

  const m = calculateReportMetrics(sales, expenses);
  assert.equal(m.salesCount, 2);
  assert.equal(m.totalSales, 1400);
  assert.equal(m.totalPaid, 1000);
  assert.equal(m.totalDues, 400);
  assert.equal(m.grossProfit, 550);
  assert.equal(m.totalExpenses, 150);
  assert.equal(m.netResult, 400); // 550 - 150
});

test('hashPin returns a consistent hash', async () => {
  const h1 = await hashPin('1234');
  const h2 = await hashPin('1234');
  const h3 = await hashPin('9999');
  assert.equal(h1, h2);
  assert.notEqual(h1, h3);
  assert.ok(h1.length >= 10);
});

test('formatCurrency produces ₹ formatted string', () => {
  const formatted = formatCurrency(1250);
  assert.ok(formatted.includes('1,250') || formatted.includes('1250'));
  assert.ok(formatted.includes('₹'));
});

test('findProductByBarcode resolves products by exact barcode, SKU, or id case-insensitively', () => {
  const testProducts = [
    {
      id: 'prod-001',
      sku: 'SKU-CHG-25W',
      barcode: '8901234567890',
      name: 'फास्ट चार्जर 25W',
      category: 'चार्जर',
      purchasePrice: 200,
      salePrice: 450,
      qty: 10,
      minStock: 2,
      unit: 'पीस',
      updatedAt: '2026-10-28T00:00:00Z',
    },
    {
      id: 'prod-002',
      sku: 'CABLE-C-01',
      name: 'डेटा केबल टाइप सी',
      category: 'केबल',
      purchasePrice: 50,
      salePrice: 150,
      qty: 25,
      minStock: 5,
      unit: 'पीस',
      updatedAt: '2026-10-28T00:00:00Z',
    },
  ];

  // Match by 13-digit EAN barcode
  const foundByBarcode = findProductByBarcode(testProducts, '8901234567890');
  assert.equal(foundByBarcode?.id, 'prod-001');

  // Match by SKU case-insensitive with whitespace trimmed
  const foundBySku = findProductByBarcode(testProducts, '  sku-chg-25w  ');
  assert.equal(foundBySku?.id, 'prod-001');

  // Match by product ID
  const foundById = findProductByBarcode(testProducts, 'prod-002');
  assert.equal(foundById?.name, 'डेटा केबल टाइप सी');

  // Unknown barcode returns undefined
  const notFound = findProductByBarcode(testProducts, '9999999999999');
  assert.equal(notFound, undefined);

  // Empty or invalid inputs return undefined
  assert.equal(findProductByBarcode(testProducts, ''), undefined);
  assert.equal(findProductByBarcode(testProducts, '   '), undefined);
});

