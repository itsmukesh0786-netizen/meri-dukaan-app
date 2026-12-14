import test from 'node:test';
import assert from 'node:assert/strict';
import {
  A4_WIDTH_MM,
  A4_HEIGHT_MM,
  sanitizePdfFilename,
  buildInvoicePdfData,
} from './invoicePdf';
import { Sale, ShopSettings } from './billing';

test('A4 PDF page dimensions are exact 210mm x 297mm portrait', () => {
  assert.equal(A4_WIDTH_MM, 210);
  assert.equal(A4_HEIGHT_MM, 297);
});

test('sanitizePdfFilename names PDF after bill number and strips unsafe chars', () => {
  assert.equal(sanitizePdfFilename('MD-20261215-001'), 'MD-20261215-001.pdf');
  assert.equal(sanitizePdfFilename('MD-20261215-001.pdf'), 'MD-20261215-001.pdf');
  assert.equal(sanitizePdfFilename('INV/2026:01*02'), 'INV-2026-01-02.pdf');
  assert.equal(sanitizePdfFilename('   '), 'invoice.pdf');
});

test('buildInvoicePdfData formats complete Hindi bill with items, discount, and due balance', () => {
  const sampleSettings: ShopSettings = {
    shopName: 'श्री गणेश किराना स्टोर',
    phone: '9876543210',
    address: 'मेन बाजार, जयपुर',
    gst: '08ABCDE1234F1Z5',
    prefix: 'MD',
  };

  const sampleSale: Sale = {
    id: 'sale-1',
    invoiceNo: 'MD-20261215-001',
    date: '2026-12-15T10:30:00.000Z',
    customerId: 'c-1',
    customerName: 'रमेश कुमार',
    customerPhone: '9988776655',
    items: [
      {
        productId: 'p-1',
        name: 'बासमती चावल (5kg)',
        qty: 2,
        unit: 'बैग',
        price: 450,
        cost: 380,
      },
      {
        productId: 'p-2',
        name: 'सरसों का तेल (1L)',
        qty: 3,
        unit: 'बोतल',
        price: 160,
        cost: 135,
      },
    ],
    subtotal: 1380,
    discount: 80,
    total: 1300,
    paid: 1000,
    due: 300,
    profit: 135,
    paymentMode: 'मिश्रित',
    userId: 'u-1',
    userName: 'अमित कैशियर',
  };

  const data = buildInvoicePdfData(sampleSale, sampleSettings);
  assert.equal(data.filename, 'MD-20261215-001.pdf');
  assert.equal(data.shopName, 'श्री गणेश किराना स्टोर');
  assert.equal(data.invoiceNo, 'MD-20261215-001');
  assert.equal(data.cashierName, 'अमित कैशियर');
  assert.equal(data.customerName, 'रमेश कुमार');
  assert.equal(data.customerPhone, '9988776655');
  assert.equal(data.items.length, 2);
  assert.equal(data.items[0].name, 'बासमती चावल (5kg)');
  assert.equal(data.items[0].qtyText, '2 बैग');
  assert.equal(data.items[0].rateText, '₹450');
  assert.equal(data.items[0].totalText, '₹900');
  assert.equal(data.items[1].qtyText, '3 बोतल');
  assert.equal(data.items[1].rateText, '₹160');
  assert.equal(data.items[1].totalText, '₹480');
  assert.equal(data.subtotalText, '₹1,380');
  assert.equal(data.discountAmount, 80);
  assert.equal(data.discountText, '₹80');
  assert.equal(data.grandTotalText, '₹1,300');
  assert.equal(data.paidText, '₹1,000');
  assert.equal(data.dueAmount, 300);
  assert.equal(data.dueText, '₹300');
  assert.equal(data.paymentMode, 'मिश्रित');
  assert.equal(data.sloganLine, 'आपका भरोसा हमारी दुकान, फिर आइए हमारे भगवान।');
  assert.equal(
    data.footerSubline,
    'ग्राहक हमारे भगवान हैं, और हम भगवान को उधार दें इतनी हमारी औकात नहीं।'
  );

  // Custom slogan set by shopkeeper
  const customData = buildInvoicePdfData(sampleSale, {
    ...sampleSettings,
    billSlogan: 'शुद्ध सामान, सही दाम — फिर पधारें।',
  });
  assert.equal(customData.sloganLine, 'शुद्ध सामान, सही दाम — फिर पधारें।');
  assert.equal(
    customData.footerSubline,
    'ग्राहक हमारे भगवान हैं, और हम भगवान को उधार दें इतनी हमारी औकात नहीं।'
  );

  // Clearing slogan falls back to exact default slogan
  const clearedData = buildInvoicePdfData(sampleSale, {
    ...sampleSettings,
    billSlogan: '   ',
  });
  assert.equal(clearedData.sloganLine, 'आपका भरोसा हमारी दुकान, फिर आइए हमारे भगवान।');
});
