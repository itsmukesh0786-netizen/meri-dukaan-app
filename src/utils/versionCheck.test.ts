import test from 'node:test';
import assert from 'node:assert/strict';
import {
  compareVersions,
  isUpdateMandatory,
  isFeatureActive,
  validateDatabaseIntegrity,
} from './versionCheck.js';

test('compareVersions accurately compares semantic versions', () => {
  assert.equal(compareVersions('1.0.0', '1.1.0'), -1); // 1.0.0 is older
  assert.equal(compareVersions('1.1.0', '1.1.0'), 0);  // equal
  assert.equal(compareVersions('2.0.0', '1.9.9'), 1);  // newer
  assert.equal(compareVersions('1.0.1', '1.0.10'), -1); // 1.0.10 is newer than 1.0.1
  assert.equal(compareVersions('v1.2.0', '1.2.0'), 0); // strips prefix v
});

test('isUpdateMandatory triggers only when current version is below minimum supported', () => {
  assert.equal(isUpdateMandatory('1.0.0', '1.0.0'), false);
  assert.equal(isUpdateMandatory('1.0.0', '1.1.0'), true);  // Below min supported
  assert.equal(isUpdateMandatory('1.2.0', '1.1.0'), false); // Above min supported
});

test('isFeatureActive enforces both version gating and flag state', () => {
  const flags = {
    enable_bluetooth_printer: true,
    enable_gst_tax: false,
  };

  // Flag is true and version 1.1.0 >= min 1.0.0
  assert.equal(isFeatureActive(flags, 'enable_bluetooth_printer', '1.1.0', '1.0.0'), true);

  // Flag is true but app version 1.0.0 < min version 1.2.0 required -> should remain FALSE
  assert.equal(isFeatureActive(flags, 'enable_bluetooth_printer', '1.0.0', '1.2.0'), false);

  // Flag is false in server config -> should be FALSE
  assert.equal(isFeatureActive(flags, 'enable_gst_tax', '1.1.0', '1.0.0'), false);

  // Missing flag falls back to defaultState
  assert.equal(isFeatureActive(flags, 'unrecognized_flag', '1.1.0', '1.0.0', true), true);
});

test('validateDatabaseIntegrity ensures existing shop data cannot be wiped by updates', () => {
  const goodData = {
    settings: { shopName: 'मेरी दुकान' },
    products: [{ id: 'p1', name: 'चार्जर' }],
    customers: [{ id: 'c1', name: 'रमेश' }],
    sales: [],
    expenses: [],
    users: [{ id: 'u1', username: 'admin' }],
  };
  assert.equal(validateDatabaseIntegrity(goodData).valid, true);

  const missingProducts = {
    settings: { shopName: 'मेरी दुकान' },
    customers: [],
    sales: [],
    expenses: [],
    users: [],
  };
  const check = validateDatabaseIntegrity(missingProducts);
  assert.equal(check.valid, false);
  assert.ok(check.reason?.includes('products'));
});
