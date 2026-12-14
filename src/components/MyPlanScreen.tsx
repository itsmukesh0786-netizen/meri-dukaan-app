import React from 'react';
import { useApp } from '../context/AppContext';
import { TestModeState, formatHindiLocalDate } from '../utils/subscription';
import { PaymentVerificationPanel } from './PaymentVerificationPanel';
import {
  Crown,
  Calendar,
  Clock,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Sparkles,
  FlaskConical,
  ArrowRight,
  RotateCcw,
} from 'lucide-react';
import { NavTab } from './BottomNavBar';

interface MyPlanScreenProps {
  onNavigate: (tab: NavTab) => void;
}

export const MyPlanScreen: React.FC<MyPlanScreenProps> = ({ onNavigate }) => {
  const {
    currentUser,
    subscriptionStatus,
    paymentRequests,
    isOwnerAdmin,
    isOwnerTestModeAllowed,
    testModeState,
    setTestModeState,
  } = useApp();

  const myRequests = paymentRequests.filter((r) => r.userId === currentUser?.id);
  const latestPending = myRequests.find((r) => r.status === 'pending');

  const testModeOptions: { value: TestModeState; label: string; desc: string }[] = [
    { value: null, label: 'सामान्य (मालिक पूर्ण पहुँच)', desc: 'Test Mode बंद' },
    { value: 'trial', label: 'FREE TRIAL (7 दिन)', desc: 'पूर्ण सुविधा प्रीव्यू' },
    { value: 'basic', label: 'BASIC (₹199/माह)', desc: 'उधार व रिपोर्ट लॉक प्रीव्यू' },
    { value: 'pro', label: 'PRO (₹499/माह)', desc: 'सभी सुविधाएँ सक्रिय' },
    { value: 'expired', label: 'Trial Expired', desc: 'Paywall स्क्रीन प्रीव्यू' },
  ];

  return (
    <div className="space-y-5 animate-in fade-in duration-150 pb-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-green-700 rounded-2xl p-4 sm:p-5 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-200 text-xs font-semibold uppercase tracking-wider">
            <Crown className="w-4 h-4" />
            <span>मेरा प्लान (My Plan)</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black mt-1">सब्सक्रिप्शन व प्लान विवरण</h2>
          <p className="text-xs sm:text-sm text-emerald-100/90 mt-0.5">
            आपका वर्तमान प्लान, समाप्ति तारीख, बचे हुए दिन और UPI सत्यापन स्थिति।
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('pricing')}
          className="flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-300 text-amber-950 px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm shadow-md transition active:scale-95 shrink-0"
        >
          <Sparkles className="w-4 h-4" />
          <span>रिन्यू / अपग्रेड करें</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* Owner Full Access Notice */}
      {subscriptionStatus.isOwnerBypass && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3 text-xs text-emerald-900">
          <ShieldCheck className="w-5 h-5 text-emerald-700 shrink-0" />
          <div>
            <p className="font-extrabold">मालिक / एडमिन पूर्ण पहुँच सक्रिय</p>
            <p className="text-emerald-800 mt-0.5">
              आप एडमिन खाते से लॉगिन हैं, इसलिए सभी सुविधाएँ हमेशा बिना किसी लॉक या Paywall के उपलब्ध रहती हैं।
            </p>
          </div>
        </div>
      )}

      {/* Current Plan Overview Card */}
      <div className="bg-white rounded-2xl p-4 sm:p-6 border border-slate-200/80 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <span className="text-xs font-bold text-slate-500 uppercase">वर्तमान प्लान</span>
            <div className="flex flex-wrap items-center gap-2 mt-1">
              <h3 className="text-xl sm:text-2xl font-black text-slate-900">
                {subscriptionStatus.planLabelHindi}
              </h3>
              {subscriptionStatus.isTestMode && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-black bg-purple-100 text-purple-800">
                  Test Mode प्रीव्यू
                </span>
              )}
              <span
                className={`px-2.5 py-0.5 rounded-full text-[11px] font-black ${
                  subscriptionStatus.isExpired
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {subscriptionStatus.isExpired ? 'समाप्त (Expired)' : 'सक्रिय (Active)'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onNavigate('pricing')}
            className="px-4 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-bold text-xs sm:text-sm shadow-xs transition shrink-0"
          >
            रिन्यू / अपग्रेड करें (Pricing)
          </button>
        </div>

        {/* 3 Key Dates & Remaining Days */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
              <Calendar className="w-4 h-4 text-emerald-600" />
              <span>प्लान शुरू होने की तारीख</span>
            </div>
            <p className="text-base sm:text-lg font-black text-slate-900 mt-1.5">
              {formatHindiLocalDate(subscriptionStatus.planStartDate)}
            </p>
            <p className="text-[11px] text-slate-400 font-mono mt-0.5">
              {subscriptionStatus.planStartDate}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
              <Calendar className="w-4 h-4 text-amber-600" />
              <span>समाप्ति तारीख (Expiry)</span>
            </div>
            <p className="text-base sm:text-lg font-black text-slate-900 mt-1.5">
              {formatHindiLocalDate(subscriptionStatus.planExpiry)}
            </p>
            <p className="text-[11px] text-slate-400 font-mono mt-0.5">
              {subscriptionStatus.planExpiry}
            </p>
          </div>

          <div
            className={`p-4 rounded-xl border ${
              subscriptionStatus.isExpired
                ? 'bg-rose-50 border-rose-200'
                : subscriptionStatus.daysRemaining <= 3
                ? 'bg-amber-50 border-amber-200'
                : 'bg-emerald-50 border-emerald-200'
            }`}
          >
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600">
              <Clock className="w-4 h-4 text-emerald-700" />
              <span>बचे हुए दिन (Days Remaining)</span>
            </div>
            <p
              className={`text-2xl font-black mt-1 ${
                subscriptionStatus.isExpired
                  ? 'text-rose-700'
                  : subscriptionStatus.daysRemaining <= 3
                  ? 'text-amber-700'
                  : 'text-emerald-800'
              }`}
            >
              {subscriptionStatus.isExpired ? '0 दिन' : `${subscriptionStatus.daysRemaining} दिन`}
            </p>
            <p className="text-[11px] text-slate-600 mt-0.5">
              {subscriptionStatus.isExpired
                ? 'कृपया नया प्लान चुनें'
                : subscriptionStatus.paymentId
                ? `UTR: ${subscriptionStatus.paymentId}`
                : 'ऑटो-स्टार्ट ट्रायल सक्रिय'}
            </p>
          </div>
        </div>

        {/* Pending Verification Banner if user has an unverified submission */}
        {latestPending && (
          <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-amber-950">
            <div className="flex items-start gap-2.5">
              <Clock className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div>
                <p className="font-extrabold text-sm">
                  भुगतान सत्यापन लंबित है (Pending Verification)
                </p>
                <p className="text-amber-900 mt-0.5">
                  प्लान: <strong>{latestPending.plan.toUpperCase()}</strong> (₹
                  {latestPending.amount.toLocaleString('en-IN')}) · UTR:{' '}
                  <strong className="font-mono">{latestPending.utrNumber}</strong>। एडमिन की स्वीकृति के बाद ही प्लान सक्रिय होगा।
                </p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* User's Payment Requests History */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex items-center justify-between pb-2 border-b border-slate-100">
          <h3 className="font-extrabold text-slate-900 text-base">मेरे UPI भुगतान अनुरोध</h3>
          <span className="text-xs text-slate-500">{myRequests.length} अनुरोध</span>
        </div>

        {myRequests.length === 0 ? (
          <p className="text-xs text-slate-400 py-4 text-center">
            अभी तक कोई UPI/UTR भुगतान अनुरोध सबमिट नहीं किया गया है।
          </p>
        ) : (
          <div className="space-y-2.5">
            {myRequests.map((req) => (
              <div
                key={req.id}
                className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-slate-900">
                      {req.plan.toUpperCase()} ({req.billingCycle === 'yearly' ? 'वार्षिक' : 'मासिक'}) — ₹
                      {req.amount.toLocaleString('en-IN')}
                    </span>
                    {req.status === 'pending' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[11px]">
                        <Clock className="w-3 h-3" />
                        सत्यापन लंबित
                      </span>
                    )}
                    {req.status === 'approved' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[11px]">
                        <CheckCircle2 className="w-3 h-3" />
                        स्वीकृत
                      </span>
                    )}
                    {req.status === 'rejected' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold text-[11px]">
                        <XCircle className="w-3 h-3" />
                        अस्वीकृत
                      </span>
                    )}
                  </div>
                  <p className="text-slate-600 font-mono">
                    UTR: <strong>{req.utrNumber}</strong> ·{' '}
                    {new Date(req.submittedAt).toLocaleString('hi-IN')}
                  </p>
                  {req.status === 'rejected' && req.rejectionReason && (
                    <p className="text-rose-700 font-medium">{req.rejectionReason}</p>
                  )}
                </div>

                {req.status === 'rejected' && (
                  <button
                    type="button"
                    onClick={() => onNavigate('pricing')}
                    className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg font-bold text-xs shrink-0 self-start sm:self-center"
                  >
                    पुनः सबमिट करें
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* OWNER-ONLY TEST MODE PREVIEW SELECTOR */}
      {isOwnerTestModeAllowed && (
        <div className="bg-purple-50/70 rounded-2xl p-4 sm:p-5 border border-purple-200 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-purple-200 text-purple-900 flex items-center justify-center shrink-0">
                <FlaskConical className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-extrabold text-purple-950 text-sm sm:text-base">
                  Owner Test Mode (केवल मालिक के लिए प्रीव्यू)
                </h3>
                <p className="text-xs text-purple-800">
                  असली सब्सक्रिप्शन डेटा बदले बिना FREE TRIAL, BASIC, PRO व Trial Expired (Paywall) की जाँच करें।
                </p>
              </div>
            </div>

            {testModeState !== null && (
              <button
                type="button"
                onClick={() => setTestModeState(null)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-purple-800 hover:bg-purple-900 text-white rounded-xl text-xs font-bold shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Test Mode बंद करें</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {testModeOptions.map((opt) => {
              const isSelected = testModeState === opt.value;
              return (
                <button
                  key={String(opt.value)}
                  type="button"
                  onClick={() => setTestModeState(opt.value)}
                  className={`p-3 rounded-xl border text-left transition ${
                    isSelected
                      ? 'bg-purple-800 text-white border-purple-900 shadow-sm'
                      : 'bg-white text-slate-800 border-purple-200 hover:border-purple-400'
                  }`}
                >
                  <p className="font-extrabold text-xs">{opt.label}</p>
                  <p className={`text-[11px] mt-0.5 ${isSelected ? 'text-purple-100' : 'text-slate-500'}`}>
                    {opt.desc}
                  </p>
                </button>
              );
            })}
          </div>

          {testModeState !== null && (
            <div className="p-2.5 rounded-xl bg-white border border-purple-200 text-xs text-purple-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-purple-700 shrink-0" />
              <span>
                Test Mode सक्रिय है: आप अभी <strong>{testModeState.toUpperCase()}</strong> अवस्था देख रहे हैं। असली डेटा सुरक्षित है।
              </span>
            </div>
          )}
        </div>
      )}

      {/* Owner/Admin Pending UTR Verification Panel */}
      {isOwnerAdmin && <PaymentVerificationPanel />}
    </div>
  );
};
