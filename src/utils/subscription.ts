import { ShopSettings, User } from './billing';

export const OWNER_ADMIN_EMAIL = 'itsmukesh0786@gmail.com';
export const TRIAL_DURATION_DAYS = 7;
export const DEFAULT_UPI_ID = '7050705060@kotakbank';
export const DEFAULT_UPI_PAYEE_NAME = 'MUKESH KUMAR';

export type PlanId = 'trial' | 'basic' | 'pro';
export type BillingCycle = 'trial' | 'monthly' | 'yearly';
export type PaidPlanOptionId = 'basic_monthly' | 'pro_monthly' | 'pro_yearly';
export type TestModeState = 'trial' | 'basic' | 'pro' | 'expired' | null;
export type PaymentRequestStatus = 'pending' | 'approved' | 'rejected';

export interface UserSubscription {
  userId: string;
  plan: PlanId;
  billingCycle: BillingCycle;
  planStartDate: string; // Local YYYY-MM-DD
  planExpiry: string; // Local YYYY-MM-DD (inclusive end of plan day)
  paymentId?: string; // Approved UTR number
  isActive: boolean;
  updatedAt: string;
}

export interface PaymentRequest {
  id: string;
  userId: string;
  userName: string;
  username: string;
  userEmail?: string;
  plan: 'basic' | 'pro';
  billingCycle: 'monthly' | 'yearly';
  planOptionId: PaidPlanOptionId;
  amount: number;
  utrNumber: string;
  status: PaymentRequestStatus;
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
  rejectionReason?: string;
}

export interface PaidPlanOption {
  id: PaidPlanOptionId;
  plan: 'basic' | 'pro';
  billingCycle: 'monthly' | 'yearly';
  nameHindi: string;
  durationHindi: string;
  amount: number;
  shopLimit: number;
  upiNote: string;
}

export const PAID_PLAN_OPTIONS: Record<PaidPlanOptionId, PaidPlanOption> = {
  basic_monthly: {
    id: 'basic_monthly',
    plan: 'basic',
    billingCycle: 'monthly',
    nameHindi: 'बेसिक (BASIC)',
    durationHindi: '1 महीना',
    amount: 199,
    shopLimit: 1,
    upiNote: 'Meri Dukaan BASIC',
  },
  pro_monthly: {
    id: 'pro_monthly',
    plan: 'pro',
    billingCycle: 'monthly',
    nameHindi: 'प्रो (PRO) — मासिक',
    durationHindi: '1 महीना',
    amount: 499,
    shopLimit: 1,
    upiNote: 'Meri Dukaan PRO',
  },
  pro_yearly: {
    id: 'pro_yearly',
    plan: 'pro',
    billingCycle: 'yearly',
    nameHindi: 'प्रो (PRO) — वार्षिक',
    durationHindi: '1 साल (12 महीने)',
    amount: 4999,
    shopLimit: 1,
    upiNote: 'Meri Dukaan PRO Yearly',
  },
};

export type ProtectedFeature =
  | 'dashboard'
  | 'billing'
  | 'stock'
  | 'customers'
  | 'expenses'
  | 'reports'
  | 'updates'
  | 'settings'
  | 'my_plan'
  | 'pricing';

export interface FeatureAccessDecision {
  allowed: boolean;
  reason?: 'expired' | 'basic_locked';
}

export interface EffectiveSubscriptionStatus {
  plan: PlanId;
  planLabelHindi: string;
  billingCycle: BillingCycle;
  planStartDate: string;
  planExpiry: string;
  daysRemaining: number;
  isExpired: boolean;
  isActive: boolean;
  isOwnerBypass: boolean;
  isTestMode: boolean;
  paymentId?: string;
  paywallHeading: string;
  canAccessFeature: (feature: ProtectedFeature) => FeatureAccessDecision;
}

// ---------- Local Timezone Date Helpers ----------

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(dateStr: string): Date {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (match) {
    const year = Number(match[1]);
    const month = Number(match[2]) - 1;
    const day = Number(match[3]);
    return new Date(year, month, day, 0, 0, 0, 0);
  }
  const fallback = new Date(dateStr);
  if (!Number.isNaN(fallback.getTime())) {
    return new Date(fallback.getFullYear(), fallback.getMonth(), fallback.getDate(), 0, 0, 0, 0);
  }
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
}

export function addLocalDays(dateStr: string, days: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + days);
  return formatLocalDate(d);
}

export function addLocalMonths(dateStr: string, months: number): string {
  const d = parseLocalDate(dateStr);
  const originalDay = d.getDate();
  const targetYear = d.getFullYear();
  const targetMonth = d.getMonth() + months;
  const result = new Date(targetYear, targetMonth, 1);
  const maxDayInMonth = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(originalDay, maxDayInMonth));
  return formatLocalDate(result);
}

export function addLocalYears(dateStr: string, years: number): string {
  return addLocalMonths(dateStr, years * 12);
}

export function calculateDaysRemaining(planExpiry: string, now: Date = new Date()): number {
  const todayLocal = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const expiryLocal = parseLocalDate(planExpiry);
  const diffMs = expiryLocal.getTime() - todayLocal.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function formatHindiLocalDate(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  return d.toLocaleDateString('hi-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

// ---------- Privilege & Role Checks ----------

export function isOwnerEmail(user: User | null | undefined): boolean {
  if (!user) return false;
  const email = (user.email || '').trim().toLowerCase();
  const username = (user.username || '').trim().toLowerCase();
  return email === OWNER_ADMIN_EMAIL || username === OWNER_ADMIN_EMAIL;
}

/**
 * Owner admin (itsmukesh0786@gmail.com) and owner/admin roles have full access
 * and administrative verification privileges without weakening non-owner checks.
 */
export function isPrivilegedOwnerAdmin(user: User | null | undefined): boolean {
  if (!user) return false;
  if (isOwnerEmail(user)) return true;
  if (user.isCustomerAccount) return false;
  return user.role === 'owner' || user.role === 'admin';
}

/**
 * Test Mode is strictly owner-only (itsmukesh0786@gmail.com or non-customer owner role).
 */
export function canUseTestMode(user: User | null | undefined): boolean {
  if (!user) return false;
  if (isOwnerEmail(user)) return true;
  if (user.isCustomerAccount) return false;
  return user.role === 'owner';
}

// ---------- Subscription Creation & Expiry Calculation ----------

export function createDefaultTrialSubscription(userId: string, now: Date = new Date()): UserSubscription {
  const startDate = formatLocalDate(now);
  const expiryDate = addLocalDays(startDate, TRIAL_DURATION_DAYS);
  return {
    userId,
    plan: 'trial',
    billingCycle: 'trial',
    planStartDate: startDate,
    planExpiry: expiryDate,
    isActive: true,
    updatedAt: now.toISOString(),
  };
}

export function createActivatedSubscription(
  userId: string,
  plan: 'basic' | 'pro',
  billingCycle: 'monthly' | 'yearly',
  utrNumber: string,
  now: Date = new Date()
): UserSubscription {
  const startDate = formatLocalDate(now);
  const expiryDate =
    billingCycle === 'yearly' ? addLocalYears(startDate, 1) : addLocalMonths(startDate, 1);

  return {
    userId,
    plan,
    billingCycle,
    planStartDate: startDate,
    planExpiry: expiryDate,
    paymentId: utrNumber.trim(),
    isActive: true,
    updatedAt: now.toISOString(),
  };
}

export function getPlanLabelHindi(plan: PlanId, billingCycle?: BillingCycle): string {
  switch (plan) {
    case 'trial':
      return 'फ्री ट्रायल (FREE TRIAL)';
    case 'basic':
      return 'बेसिक (BASIC — ₹199/माह)';
    case 'pro':
      return billingCycle === 'yearly'
        ? 'प्रो वार्षिक (PRO — ₹4,999/वर्ष)'
        : 'प्रो मासिक (PRO — ₹499/माह)';
  }
}

// ---------- Effective Access Evaluation ----------

function buildTestModeSubscription(
  userId: string,
  mode: Exclude<TestModeState, null>,
  now: Date
): UserSubscription {
  const todayStr = formatLocalDate(now);
  switch (mode) {
    case 'trial':
      return {
        userId,
        plan: 'trial',
        billingCycle: 'trial',
        planStartDate: todayStr,
        planExpiry: addLocalDays(todayStr, TRIAL_DURATION_DAYS),
        isActive: true,
        updatedAt: now.toISOString(),
      };
    case 'basic':
      return {
        userId,
        plan: 'basic',
        billingCycle: 'monthly',
        planStartDate: todayStr,
        planExpiry: addLocalMonths(todayStr, 1),
        paymentId: 'TEST-MODE-PREVIEW',
        isActive: true,
        updatedAt: now.toISOString(),
      };
    case 'pro':
      return {
        userId,
        plan: 'pro',
        billingCycle: 'monthly',
        planStartDate: todayStr,
        planExpiry: addLocalMonths(todayStr, 1),
        paymentId: 'TEST-MODE-PREVIEW',
        isActive: true,
        updatedAt: now.toISOString(),
      };
    case 'expired':
      return {
        userId,
        plan: 'trial',
        billingCycle: 'trial',
        planStartDate: addLocalDays(todayStr, -8),
        planExpiry: addLocalDays(todayStr, -1),
        isActive: false,
        updatedAt: now.toISOString(),
      };
  }
}

export function evaluateSubscriptionAccess(
  user: User | null | undefined,
  subscription: UserSubscription | null | undefined,
  testModeState: TestModeState = null,
  now: Date = new Date()
): EffectiveSubscriptionStatus {
  const ownerCanTest = canUseTestMode(user);
  const activeTestMode = ownerCanTest ? testModeState : null;
  const isTestMode = activeTestMode !== null;
  const isOwnerBypass = !isTestMode && isPrivilegedOwnerAdmin(user);

  const effectiveSub: UserSubscription = isTestMode
    ? buildTestModeSubscription(user?.id || 'owner-preview', activeTestMode, now)
    : subscription || createDefaultTrialSubscription(user?.id || 'guest', now);

  const rawDaysRemaining = calculateDaysRemaining(effectiveSub.planExpiry, now);
  const daysRemaining = Math.max(0, rawDaysRemaining);
  const isExpired = !isOwnerBypass && (rawDaysRemaining <= 0 || !effectiveSub.isActive);
  const isActive = isOwnerBypass || !isExpired;

  const paywallHeading =
    effectiveSub.plan === 'trial'
      ? 'Trial Khatam Ho Gaya, Plan Chunein'
      : 'Aapka Plan Khatam Ho Gaya, Naya Plan Chunein';

  const canAccessFeature = (feature: ProtectedFeature): FeatureAccessDecision => {
    // My Plan and Pricing are always reachable (including from Paywall)
    if (feature === 'my_plan' || feature === 'pricing') {
      return { allowed: true };
    }

    // Owner/Admin bypass (when not previewing in Test Mode)
    if (isOwnerBypass) {
      return { allowed: true };
    }

    // If expired, block all shop screens (especially Stock & Billing)
    if (isExpired) {
      return { allowed: false, reason: 'expired' };
    }

    // BASIC plan locks Udhaar Khata (customers) and Sales/Daily Report (reports)
    if (effectiveSub.plan === 'basic' && (feature === 'customers' || feature === 'reports')) {
      return { allowed: false, reason: 'basic_locked' };
    }

    return { allowed: true };
  };

  return {
    plan: effectiveSub.plan,
    planLabelHindi: getPlanLabelHindi(effectiveSub.plan, effectiveSub.billingCycle),
    billingCycle: effectiveSub.billingCycle,
    planStartDate: effectiveSub.planStartDate,
    planExpiry: effectiveSub.planExpiry,
    daysRemaining,
    isExpired,
    isActive,
    isOwnerBypass,
    isTestMode,
    paymentId: effectiveSub.paymentId,
    paywallHeading,
    canAccessFeature,
  };
}

// ---------- UPI Validation & Safe Link Builder ----------

export function validateUpiId(rawUpiId: string): { valid: boolean; cleaned: string; error?: string } {
  const cleaned = String(rawUpiId || '').trim();
  if (!cleaned) {
    return { valid: false, cleaned: '', error: 'कृपया अपनी UPI ID दर्ज करें।' };
  }
  if (!cleaned.includes('@')) {
    return { valid: false, cleaned, error: 'मान्य UPI ID में "@" होना आवश्यक है (उदा. yourname@upi)।' };
  }
  if (/\s/.test(cleaned)) {
    return { valid: false, cleaned, error: 'UPI ID में खाली स्थान (space) नहीं होना चाहिए।' };
  }
  if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$/.test(cleaned)) {
    return { valid: false, cleaned, error: 'कृपया सही फॉर्मेट में UPI ID लिखें (उदा. shopname@okaxis)।' };
  }
  return { valid: true, cleaned };
}

/**
 * Resolves effective UPI ID and Payee Name from ShopSettings.
 * Defaults to owner UPI details if never configured (undefined), while respecting
 * an explicit empty string ("") when owner clears the UPI ID in Settings.
 */
export function resolveEffectiveUpiConfig(settings?: Partial<ShopSettings> | null): {
  upiId: string;
  payeeName: string;
} {
  const upiId = settings?.upiId !== undefined ? settings.upiId : DEFAULT_UPI_ID;
  const rawPayee = settings?.upiPayeeName !== undefined ? settings.upiPayeeName : DEFAULT_UPI_PAYEE_NAME;
  const payeeName = rawPayee.trim() || DEFAULT_UPI_PAYEE_NAME;
  return { upiId, payeeName };
}

/**
 * Builds a standard UPI intent URI compatible with Google Pay, PhonePe, Paytm, BHIM, etc.
 * Format: upi://pay?pa=<upiId>&pn=<payeeName>&am=<amount>&cu=INR&tn=<note>
 * Returns null if no valid UPI ID is configured (e.g., cleared/empty).
 */
export function buildUpiPayUri(
  upiId: string | undefined,
  amount: number,
  payeeName: string = DEFAULT_UPI_PAYEE_NAME,
  transactionNote: string = 'Meri Dukaan'
): string | null {
  const validation = validateUpiId(upiId || '');
  if (!validation.valid) return null;
  const safeAmount = Number(amount);
  if (!Number.isFinite(safeAmount) || safeAmount <= 0) return null;

  const cleanPayee = String(payeeName || DEFAULT_UPI_PAYEE_NAME).trim() || DEFAULT_UPI_PAYEE_NAME;
  const cleanNote = String(transactionNote || 'Meri Dukaan').trim() || 'Meri Dukaan';

  // validation.cleaned strictly matches ^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9.-]{2,}$ (safe unencoded @ for UPI apps)
  const pa = validation.cleaned;
  const pn = encodeURIComponent(cleanPayee);
  const am = encodeURIComponent(String(safeAmount));
  const tn = encodeURIComponent(cleanNote);
  return `upi://pay?pa=${pa}&pn=${pn}&am=${am}&cu=INR&tn=${tn}`;
}

export function validateUtrNumber(rawUtr: string): { valid: boolean; cleaned: string; error?: string } {
  const cleaned = String(rawUtr || '').trim().toUpperCase();
  if (!cleaned) {
    return { valid: false, cleaned: '', error: 'कृपया UPI ट्रांजेक्शन / UTR नंबर दर्ज करें।' };
  }
  if (cleaned.length < 6 || cleaned.length > 40) {
    return { valid: false, cleaned, error: 'UTR नंबर 6 से 40 अक्षरों के बीच होना चाहिए।' };
  }
  if (!/^[A-Z0-9_-]+$/.test(cleaned)) {
    return { valid: false, cleaned, error: 'UTR नंबर में केवल अक्षर और अंक होने चाहिए।' };
  }
  return { valid: true, cleaned };
}

// ---------- Optional Firestore Sync Adapter (No Hardcoded Config/Keys) ----------

interface OptionalFirestoreBridge {
  savePaymentRequest?: (request: PaymentRequest) => Promise<void>;
  saveApprovedSubscription?: (
    uid: string,
    fields: { plan: PlanId; planExpiry: string; paymentId: string; isActive: boolean },
    request: PaymentRequest
  ) => Promise<void>;
  saveRejectedPaymentRequest?: (request: PaymentRequest) => Promise<void>;
}

function getOptionalFirestoreBridge(): OptionalFirestoreBridge | null {
  if (typeof globalThis === 'undefined') return null;
  const bridge = (globalThis as unknown as { __MERI_DUKAAN_FIRESTORE__?: OptionalFirestoreBridge })
    .__MERI_DUKAAN_FIRESTORE__;
  return bridge || null;
}

export async function syncPaymentRequestOptional(request: PaymentRequest): Promise<{ synced: boolean }> {
  try {
    const bridge = getOptionalFirestoreBridge();
    if (bridge?.savePaymentRequest) {
      await bridge.savePaymentRequest(request);
      return { synced: true };
    }
  } catch (err) {
    console.warn('Firestore optional payment request sync skipped; saved locally.', err);
  }
  return { synced: false };
}

export async function syncSubscriptionApprovalOptional(
  uid: string,
  subscription: UserSubscription,
  request: PaymentRequest
): Promise<{ synced: boolean }> {
  try {
    const bridge = getOptionalFirestoreBridge();
    if (bridge?.saveApprovedSubscription) {
      await bridge.saveApprovedSubscription(
        uid,
        {
          plan: subscription.plan,
          planExpiry: subscription.planExpiry,
          paymentId: subscription.paymentId || request.utrNumber,
          isActive: true,
        },
        request
      );
      return { synced: true };
    }
  } catch (err) {
    console.warn('Firestore optional approval sync skipped; saved locally.', err);
  }
  return { synced: false };
}

export async function syncPaymentRejectionOptional(request: PaymentRequest): Promise<{ synced: boolean }> {
  try {
    const bridge = getOptionalFirestoreBridge();
    if (bridge?.saveRejectedPaymentRequest) {
      await bridge.saveRejectedPaymentRequest(request);
      return { synced: true };
    }
  } catch (err) {
    console.warn('Firestore optional rejection sync skipped; saved locally.', err);
  }
  return { synced: false };
}
