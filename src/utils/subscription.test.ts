import assert from 'node:assert/strict';
import {
  OWNER_ADMIN_EMAIL,
  addLocalMonths,
  addLocalYears,
  buildUpiPayUri,
  createActivatedSubscription,
  createDefaultTrialSubscription,
  evaluateSubscriptionAccess,
  isPrivilegedOwnerAdmin,
  canUseTestMode,
  validateUpiId,
  validateUtrNumber,
} from './subscription';
import { User } from './billing';

const baseNow = new Date(2026, 11, 14, 11, 0, 0); // Dec 14, 2026 local

const cashierUser: User = {
  id: 'u-cashier',
  name: 'Test Staff',
  username: 'staff1',
  role: 'cashier',
  pinHash: 'hash',
  active: true,
  createdAt: baseNow.toISOString(),
};

const ownerEmailUser: User = {
  id: 'u-owner',
  name: 'Mukesh',
  username: 'mukesh',
  email: OWNER_ADMIN_EMAIL,
  role: 'cashier', // even if role weren't owner, owner email always gets full access
  pinHash: 'hash',
  active: true,
  createdAt: baseNow.toISOString(),
};

// 1. Default 7-day trial
const trial = createDefaultTrialSubscription(cashierUser.id, baseNow);
assert.equal(trial.plan, 'trial');
assert.equal(trial.planStartDate, '2026-12-14');
assert.equal(trial.planExpiry, '2026-12-21');
const trialEval = evaluateSubscriptionAccess(cashierUser, trial, null, baseNow);
assert.equal(trialEval.isExpired, false);
assert.equal(trialEval.daysRemaining, 7);
assert.equal(trialEval.canAccessFeature('customers').allowed, true);
assert.equal(trialEval.canAccessFeature('reports').allowed, true);
assert.equal(trialEval.canAccessFeature('stock').allowed, true);
assert.equal(trialEval.canAccessFeature('billing').allowed, true);

// 2. Expired trial paywall
const afterExpiry = new Date(2026, 11, 22, 9, 0, 0);
const expiredEval = evaluateSubscriptionAccess(cashierUser, trial, null, afterExpiry);
assert.equal(expiredEval.isExpired, true);
assert.equal(expiredEval.paywallHeading, 'Trial Khatam Ho Gaya, Plan Chunein');
assert.equal(expiredEval.canAccessFeature('stock').allowed, false);
assert.equal(expiredEval.canAccessFeature('billing').allowed, false);
assert.equal(expiredEval.canAccessFeature('my_plan').allowed, true);
assert.equal(expiredEval.canAccessFeature('pricing').allowed, true);

// 3. BASIC plan locks Udhaar Khata & Reports, allows Stock & Billing
const basicSub = createActivatedSubscription(cashierUser.id, 'basic', 'monthly', 'UTR123456789', baseNow);
assert.equal(basicSub.planExpiry, '2027-01-14');
const basicEval = evaluateSubscriptionAccess(cashierUser, basicSub, null, baseNow);
assert.equal(basicEval.isExpired, false);
assert.equal(basicEval.canAccessFeature('stock').allowed, true);
assert.equal(basicEval.canAccessFeature('billing').allowed, true);
assert.equal(basicEval.canAccessFeature('customers').allowed, false);
assert.equal(basicEval.canAccessFeature('customers').reason, 'basic_locked');
assert.equal(basicEval.canAccessFeature('reports').allowed, false);
assert.equal(basicEval.canAccessFeature('reports').reason, 'basic_locked');

// 4. PRO yearly expiry (+1 year) & full access
const proYearly = createActivatedSubscription(cashierUser.id, 'pro', 'yearly', 'UTR987654321', baseNow);
assert.equal(proYearly.planExpiry, '2027-12-14');
const proEval = evaluateSubscriptionAccess(cashierUser, proYearly, null, baseNow);
assert.equal(proEval.canAccessFeature('customers').allowed, true);
assert.equal(proEval.canAccessFeature('reports').allowed, true);

// 5. Owner email always bypasses expired paywall and BASIC locks, unless Test Mode is active
const ownerExpiredEval = evaluateSubscriptionAccess(ownerEmailUser, trial, null, afterExpiry);
assert.equal(ownerExpiredEval.isOwnerBypass, true);
assert.equal(ownerExpiredEval.isExpired, false);
assert.equal(ownerExpiredEval.canAccessFeature('billing').allowed, true);

const ownerTestExpired = evaluateSubscriptionAccess(ownerEmailUser, trial, 'expired', baseNow);
assert.equal(ownerTestExpired.isTestMode, true);
assert.equal(ownerTestExpired.isExpired, true);
assert.equal(ownerTestExpired.paywallHeading, 'Trial Khatam Ho Gaya, Plan Chunein');
assert.equal(ownerTestExpired.canAccessFeature('billing').allowed, false);

// Non-owner cannot use Test Mode even if passed
const nonOwnerTest = evaluateSubscriptionAccess(cashierUser, basicSub, 'pro', baseNow);
assert.equal(nonOwnerTest.isTestMode, false);
assert.equal(nonOwnerTest.plan, 'basic');

// 6. UPI validation, default owner config & exact standard URI building
assert.equal(validateUpiId('').valid, false);
assert.equal(validateUpiId('invalidupi').valid, false);
assert.equal(validateUpiId('7050705060@kotakbank').valid, true);
assert.equal(buildUpiPayUri('', 199), null);
assert.equal(
  buildUpiPayUri('7050705060@kotakbank', 199, 'MUKESH KUMAR', 'Meri Dukaan BASIC'),
  'upi://pay?pa=7050705060@kotakbank&pn=MUKESH%20KUMAR&am=199&cu=INR&tn=Meri%20Dukaan%20BASIC'
);
assert.equal(
  buildUpiPayUri('7050705060@kotakbank', 499, 'MUKESH KUMAR', 'Meri Dukaan PRO'),
  'upi://pay?pa=7050705060@kotakbank&pn=MUKESH%20KUMAR&am=499&cu=INR&tn=Meri%20Dukaan%20PRO'
);
assert.equal(
  buildUpiPayUri('7050705060@kotakbank', 4999, 'MUKESH KUMAR', 'Meri Dukaan PRO Yearly'),
  'upi://pay?pa=7050705060@kotakbank&pn=MUKESH%20KUMAR&am=4999&cu=INR&tn=Meri%20Dukaan%20PRO%20Yearly'
);

// 7. UTR validation & local month-end clamping
assert.equal(validateUtrNumber('123').valid, false);
assert.equal(validateUtrNumber('412345678901').valid, true);
assert.equal(addLocalMonths('2026-01-31', 1), '2026-02-28');
assert.equal(addLocalYears('2024-02-29', 1), '2025-02-28');

// 8. Newly registered customer shop owner gets real 7-day trial, paywall when expired, and no admin bypass
const customerShopOwner: User = {
  id: 'u-cust-owner',
  name: 'Ramesh Kirana',
  username: 'ramesh',
  email: 'ramesh@example.com',
  role: 'owner',
  shopId: 'shop-ramesh',
  isCustomerAccount: true,
  pinHash: 'hash',
  active: true,
  createdAt: baseNow.toISOString(),
};
assert.equal(isPrivilegedOwnerAdmin(customerShopOwner), false);
assert.equal(canUseTestMode(customerShopOwner), false);
assert.equal(isPrivilegedOwnerAdmin(ownerEmailUser), true);
const custTrial = createDefaultTrialSubscription(customerShopOwner.id, baseNow);
const custTrialEval = evaluateSubscriptionAccess(customerShopOwner, custTrial, null, baseNow);
assert.equal(custTrialEval.isOwnerBypass, false);
assert.equal(custTrialEval.plan, 'trial');
assert.equal(custTrialEval.daysRemaining, 7);
const custExpiredEval = evaluateSubscriptionAccess(customerShopOwner, custTrial, 'pro', afterExpiry);
assert.equal(custExpiredEval.isTestMode, false);
assert.equal(custExpiredEval.isExpired, true);
assert.equal(custExpiredEval.paywallHeading, 'Trial Khatam Ho Gaya, Plan Chunein');
assert.equal(custExpiredEval.canAccessFeature('billing').allowed, false);

console.log('All subscription unit tests passed!');
