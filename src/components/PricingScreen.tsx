import React, { useState, useEffect, useRef } from 'react';
import QRCode from 'qrcode';
import { useApp } from '../context/AppContext';
import {
  PAID_PLAN_OPTIONS,
  PaidPlanOptionId,
  buildUpiPayUri,
  resolveEffectiveUpiConfig,
  validateUpiId,
} from '../utils/subscription';
import {
  Check,
  X,
  Crown,
  Sparkles,
  Store,
  QrCode,
  Copy,
  AlertTriangle,
  Clock,
  ExternalLink,
  Settings,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { NavTab } from './BottomNavBar';

interface PricingScreenProps {
  onNavigate: (tab: NavTab) => void;
}

export const PricingScreen: React.FC<PricingScreenProps> = ({ onNavigate }) => {
  const { settings, subscriptionStatus, isOwnerAdmin, submitPaymentRequest } = useApp();
  const [proCycle, setProCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [selectedPlanOption, setSelectedPlanOption] = useState<PaidPlanOptionId | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [utrInput, setUtrInput] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submittedNotice, setSubmittedNotice] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const paymentPanelRef = useRef<HTMLDivElement | null>(null);

  const effectiveUpi = resolveEffectiveUpiConfig(settings);
  const upiValidation = validateUpiId(effectiveUpi.upiId);
  const isUpiConfigured = upiValidation.valid;

  const selectedPlan = selectedPlanOption ? PAID_PLAN_OPTIONS[selectedPlanOption] : null;
  const upiPayUri = selectedPlan
    ? buildUpiPayUri(
        effectiveUpi.upiId,
        selectedPlan.amount,
        effectiveUpi.payeeName,
        selectedPlan.upiNote
      )
    : null;

  useEffect(() => {
    let cancelled = false;
    if (!upiPayUri) {
      setQrDataUrl('');
      return;
    }
    QRCode.toDataURL(upiPayUri, {
      width: 220,
      margin: 2,
      color: { dark: '#064e3b', light: '#ffffff' },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('');
      });
    return () => {
      cancelled = true;
    };
  }, [upiPayUri]);

  const handleChoosePlan = (optionId: PaidPlanOptionId) => {
    setSelectedPlanOption(optionId);
    setUtrInput('');
    setSubmitError('');
    setSubmittedNotice('');
    setTimeout(() => {
      paymentPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleCopyUpi = () => {
    if (!upiValidation.valid) return;
    navigator.clipboard.writeText(upiValidation.cleaned);
    setCopiedUpi(true);
    setTimeout(() => setCopiedUpi(false), 2000);
  };

  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlanOption) return;
    setSubmitError('');
    setSubmittedNotice('');
    setIsSubmitting(true);
    const res = await submitPaymentRequest(selectedPlanOption, utrInput);
    setIsSubmitting(false);
    if (!res.success) {
      setSubmitError(res.message);
      return;
    }
    setUtrInput('');
    setSubmittedNotice(res.message);
  };

  return (
    <div className="space-y-5 animate-in fade-in duration-150 pb-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-green-700 rounded-2xl p-4 sm:p-6 text-white shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-200 text-xs font-semibold uppercase tracking-wider">
            <Crown className="w-4 h-4" />
            <span>मेरी दुकान सब्सक्रिप्शन प्लान्स</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black mt-1">अपनी दुकान के लिए सही प्लान चुनें</h2>
          <p className="text-xs sm:text-sm text-emerald-100/90 mt-1">
            सरल UPI भुगतान · पारदर्शी कीमतें · कोई छिपा शुल्क नहीं
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('my_plan')}
          className="flex items-center justify-center gap-1.5 bg-white text-emerald-900 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-md hover:bg-emerald-50 transition shrink-0"
        >
          <span>मेरा प्लान देखें</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>

      {/* 3 Plan Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 1. FREE TRIAL */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-full">
                <Sparkles className="w-3.5 h-3.5" />
                FREE TRIAL
              </span>
              {subscriptionStatus.plan === 'trial' && !subscriptionStatus.isExpired && (
                <span className="text-[11px] font-bold text-emerald-700">वर्तमान प्लान</span>
              )}
            </div>

            <div>
              <h3 className="text-lg font-black text-slate-900">फ्री ट्रायल</h3>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-3xl font-black text-slate-900">₹0</span>
                <span className="text-xs font-semibold text-slate-500">/ 7 दिन</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                नए यूज़र के लिए स्वतः शुरू — सभी सुविधाओं का पूरा अनुभव।
              </p>
            </div>

            <ul className="space-y-2 pt-2 border-t border-slate-100 text-xs text-slate-700">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>पूर्ण सुविधा (Full Access) — 7 दिन तक</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>स्टॉक + बिलिंग + बारकोड स्कैनर</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>उधार खाता (ग्राहक लेजर)</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>बिक्री व दैनिक रिपोर्ट</span>
              </li>
            </ul>
          </div>

          <div className="pt-2">
            <div className="w-full py-2.5 rounded-xl bg-slate-100 text-slate-600 font-bold text-xs text-center">
              नए यूज़र के लिए स्वतः सक्रिय (7 दिन)
            </div>
          </div>
        </div>

        {/* 2. BASIC */}
        <div
          className={`bg-white rounded-2xl p-5 border-2 shadow-xs flex flex-col justify-between gap-4 transition ${
            selectedPlanOption === 'basic_monthly'
              ? 'border-emerald-700 ring-2 ring-emerald-200'
              : 'border-slate-200 hover:border-emerald-300'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-blue-800 bg-blue-100 px-2.5 py-1 rounded-full">
                <Store className="w-3.5 h-3.5" />
                BASIC
              </span>
              {subscriptionStatus.plan === 'basic' && !subscriptionStatus.isExpired && (
                <span className="text-[11px] font-bold text-blue-700">वर्तमान प्लान</span>
              )}
            </div>

            <div>
              <h3 className="text-lg font-black text-slate-900">बेसिक प्लान</h3>
              <div className="mt-1 flex items-baseline gap-1">
                <span className="text-3xl font-black text-slate-900">₹199</span>
                <span className="text-xs font-semibold text-slate-500">/ महीना</span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                रोज़ाना बिलिंग और स्टॉक प्रबंधन के लिए किफ़ायती प्लान।
              </p>
            </div>

            <ul className="space-y-2 pt-2 border-t border-slate-100 text-xs text-slate-700">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>स्टॉक प्रबंधन (Stock)</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>तेज़ बिलिंग व रसीद (Billing)</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>1 दुकान (1 Shop)</span>
              </li>
              <li className="flex items-center gap-2 text-slate-400">
                <X className="w-4 h-4 text-rose-400 shrink-0" />
                <span>उधार खाता (PRO में उपलब्ध)</span>
              </li>
              <li className="flex items-center gap-2 text-slate-400">
                <X className="w-4 h-4 text-rose-400 shrink-0" />
                <span>बिक्री / दैनिक रिपोर्ट (PRO में उपलब्ध)</span>
              </li>
            </ul>
          </div>

          <button
            type="button"
            onClick={() => handleChoosePlan('basic_monthly')}
            className="w-full py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm shadow-xs transition active:scale-98"
          >
            BASIC चुनें — ₹199/महीना
          </button>
        </div>

        {/* 3. PRO */}
        <div
          className={`bg-gradient-to-b from-emerald-50/70 to-white rounded-2xl p-5 border-2 shadow-sm flex flex-col justify-between gap-4 transition ${
            selectedPlanOption === 'pro_monthly' || selectedPlanOption === 'pro_yearly'
              ? 'border-emerald-700 ring-2 ring-emerald-200'
              : 'border-emerald-500'
          }`}
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase text-amber-950 bg-amber-300 px-2.5 py-1 rounded-full">
                <Crown className="w-3.5 h-3.5" />
                PRO — सबसे लोकप्रिय
              </span>
              {subscriptionStatus.plan === 'pro' && !subscriptionStatus.isExpired && (
                <span className="text-[11px] font-bold text-emerald-700">वर्तमान प्लान</span>
              )}
            </div>

            {/* Monthly / Yearly switcher for PRO */}
            <div className="flex bg-white p-1 rounded-xl border border-emerald-200 text-xs font-bold">
              <button
                type="button"
                onClick={() => setProCycle('monthly')}
                className={`flex-1 py-1.5 rounded-lg transition ${
                  proCycle === 'monthly'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                मासिक (₹499)
              </button>
              <button
                type="button"
                onClick={() => setProCycle('yearly')}
                className={`flex-1 py-1.5 rounded-lg transition ${
                  proCycle === 'yearly'
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                वार्षिक (₹4,999)
              </button>
            </div>

            <div>
              <h3 className="text-lg font-black text-slate-900">प्रो प्लान (PRO)</h3>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-3xl font-black text-emerald-800">
                  {proCycle === 'yearly' ? '₹4,999' : '₹499'}
                </span>
                <span className="text-xs font-semibold text-slate-500">
                  {proCycle === 'yearly' ? '/ साल (₹989 की बचत)' : '/ महीना'}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                पूरी दुकान का संपूर्ण हिसाब — स्टॉक, बिलिंग, उधार खाता और रिपोर्ट्स।
              </p>
            </div>

            <ul className="space-y-2 pt-2 border-t border-emerald-200/70 text-xs text-slate-800 font-medium">
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>स्टॉक प्रबंधन (Stock)</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>तेज़ बिलिंग व रसीद (Billing)</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>उधार खाता व ग्राहक लेजर (Udhaar Khata)</span>
              </li>
              <li className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>बिक्री व दैनिक मुनाफ़ा रिपोर्ट (Sales/Daily Report)</span>
              </li>
            </ul>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              onClick={() => handleChoosePlan(proCycle === 'yearly' ? 'pro_yearly' : 'pro_monthly')}
              className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm shadow-md transition active:scale-98"
            >
              {proCycle === 'yearly' ? 'PRO चुनें — ₹4,999/साल' : 'PRO चुनें — ₹499/महीना'}
            </button>
          </div>
        </div>
      </div>

      {/* UPI-ONLY PAYMENT & UTR SUBMISSION PANEL */}
      {selectedPlan && (
        <div
          ref={paymentPanelRef}
          className="bg-white rounded-2xl p-4 sm:p-6 border-2 border-emerald-600 shadow-md space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
                केवल UPI भुगतान (UPI Only)
              </span>
              <h3 className="text-lg font-black text-slate-900">
                {selectedPlan.nameHindi} — ₹{selectedPlan.amount.toLocaleString('en-IN')} ({selectedPlan.durationHindi})
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedPlanOption(null)}
              className="text-xs font-bold text-slate-500 hover:text-slate-800 self-start sm:self-auto"
            >
              प्लान बदलें
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Step 1: UPI Pay + QR Structure */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-slate-700 uppercase">
                  चरण 1: UPI से भुगतान करें
                </span>
                <span className="text-sm font-black text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-lg">
                  राशि: ₹{selectedPlan.amount.toLocaleString('en-IN')}
                </span>
              </div>

              {isUpiConfigured && upiPayUri ? (
                <div className="space-y-3">
                  {/* Scannable QR Code */}
                  <div className="flex flex-col items-center justify-center bg-white border border-slate-200 rounded-xl p-4">
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt="UPI भुगतान QR कोड"
                        className="w-48 h-48 rounded-lg"
                      />
                    ) : (
                      <div className="w-48 h-48 flex flex-col items-center justify-center text-slate-400">
                        <QrCode className="w-12 h-12" />
                        <span className="text-xs mt-1">QR लोड हो रहा है...</span>
                      </div>
                    )}
                    <p className="text-[11px] text-slate-500 mt-2 text-center">
                      किसी भी UPI ऐप (GPay, PhonePe, Paytm, BHIM) से स्कैन करें
                    </p>
                  </div>

                  {/* Configured Payee Name, UPI ID & Amount Display */}
                  <div className="bg-white border border-slate-200 rounded-xl p-3 space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500">प्राप्तकर्ता नाम (Payee):</span>
                      <span className="font-extrabold text-slate-900 text-right">
                        {effectiveUpi.payeeName}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                      <div className="truncate">
                        <span className="text-slate-500">UPI ID: </span>
                        <span className="font-mono font-bold text-slate-900">{upiValidation.cleaned}</span>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyUpi}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold shrink-0"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{copiedUpi ? 'कॉपी हुआ' : 'कॉपी'}</span>
                      </button>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100">
                      <span className="text-slate-500">देय राशि (Amount):</span>
                      <span className="font-black text-emerald-800 text-sm">
                        ₹{selectedPlan.amount.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  {/* UPI Deep Link Button */}
                  <a
                    href={upiPayUri}
                    className="w-full py-2.5 px-4 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs flex items-center justify-center gap-2 transition"
                  >
                    <ExternalLink className="w-4 h-4" />
                    <span>UPI ऐप से ₹{selectedPlan.amount.toLocaleString('en-IN')} भुगतान करें</span>
                  </a>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Pending UPI ID Setup Notice */}
                  <div className="flex flex-col items-center justify-center bg-amber-50/70 border border-dashed border-amber-300 rounded-xl p-6 text-center space-y-2">
                    <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center">
                      <QrCode className="w-7 h-7" />
                    </div>
                    <p className="font-extrabold text-amber-950 text-sm">UPI ID Setup Baaki Hai</p>
                    <p className="text-xs text-amber-800 leading-relaxed">
                      एडमिन द्वारा अभी UPI ID सेट नहीं की गई है। UPI ID सेव होने के बाद यहाँ भुगतान QR कोड और UPI पे बटन सक्रिय हो जाएगा।
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled
                    className="w-full py-2.5 px-4 bg-slate-200 text-slate-500 font-bold text-xs sm:text-sm rounded-xl cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    <span>UPI ID Setup Baaki Hai</span>
                  </button>

                  {isOwnerAdmin && (
                    <button
                      type="button"
                      onClick={() => onNavigate('settings')}
                      className="w-full py-2 px-3 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition"
                    >
                      <Settings className="w-3.5 h-3.5" />
                      <span>सेटिंग्स में जाकर UPI ID सेव करें</span>
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Step 2: UTR Submission Form */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <span className="text-xs font-extrabold text-slate-700 uppercase block">
                  चरण 2: भुगतान के बाद UTR नंबर सबमिट करें
                </span>
                <p className="text-xs text-slate-600 leading-relaxed">
                  UPI भुगतान पूरा करने के बाद अपने पेमेंट ऐप में मिला <strong>12-अंकों का UTR / ट्रांजेक्शन रेफरेंस नंबर</strong> नीचे दर्ज करें।
                </p>

                <form onSubmit={handleSubmitUtr} className="space-y-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      चुना गया प्लान व राशि
                    </label>
                    <div className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 flex items-center justify-between">
                      <span>
                        {selectedPlan.nameHindi} ({selectedPlan.durationHindi})
                      </span>
                      <span className="text-emerald-800">₹{selectedPlan.amount.toLocaleString('en-IN')}</span>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      UPI ट्रांजेक्शन / UTR नंबर *
                    </label>
                    <input
                      type="text"
                      required
                      disabled={!isUpiConfigured || isSubmitting}
                      value={utrInput}
                      onChange={(e) => setUtrInput(e.target.value)}
                      placeholder="उदा. 412345678901"
                      className="w-full px-3 py-2.5 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm font-mono font-bold uppercase focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-100 disabled:text-slate-400"
                    />
                  </div>

                  {submitError && (
                    <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
                      {submitError}
                    </div>
                  )}

                  {submittedNotice && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-xs text-amber-950 space-y-2">
                      <div className="flex items-center gap-1.5 font-extrabold">
                        <Clock className="w-4 h-4 text-amber-700 shrink-0" />
                        <span>सत्यापन लंबित (Pending Verification)</span>
                      </div>
                      <p className="leading-relaxed">{submittedNotice}</p>
                      <button
                        type="button"
                        onClick={() => onNavigate('my_plan')}
                        className="px-3 py-1.5 bg-amber-800 text-white rounded-lg text-xs font-bold hover:bg-amber-900 transition"
                      >
                        मेरा प्लान पर स्थिति देखें
                      </button>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={!isUpiConfigured || isSubmitting}
                    className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 disabled:bg-slate-300 disabled:text-slate-500 disabled:cursor-not-allowed text-white font-bold text-xs sm:text-sm rounded-xl shadow-xs transition"
                  >
                    {!isUpiConfigured
                      ? 'UPI ID Setup Baaki Hai'
                      : isSubmitting
                      ? 'सबमिट हो रहा है...'
                      : 'सत्यापन के लिए UTR सबमिट करें'}
                  </button>
                </form>
              </div>

              <div className="p-3 rounded-xl bg-white border border-slate-200 text-[11px] text-slate-600 flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>
                  सत्यापन नियम: UTR सबमिट करने से प्लान तुरंत चालू नहीं होता। एडमिन द्वारा भुगतान की पुष्टि (Approve) होने पर ही प्लान सक्रिय होगा।
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
