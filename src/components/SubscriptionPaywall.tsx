import React from 'react';
import { useApp } from '../context/AppContext';
import { formatHindiLocalDate } from '../utils/subscription';
import { Lock, Crown, Clock, RotateCcw, ArrowRight, ShieldAlert } from 'lucide-react';
import { NavTab } from './BottomNavBar';

interface SubscriptionPaywallProps {
  onNavigate: (tab: NavTab) => void;
}

export const SubscriptionPaywall: React.FC<SubscriptionPaywallProps> = ({ onNavigate }) => {
  const { currentUser, subscriptionStatus, paymentRequests, setTestModeState } = useApp();

  const pendingReq = paymentRequests.find(
    (r) => r.userId === currentUser?.id && r.status === 'pending'
  );

  return (
    <div className="max-w-xl mx-auto my-6 sm:my-10 animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-rose-200 shadow-lg text-center space-y-5">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-rose-100 text-rose-700 flex items-center justify-center shadow-inner">
          <Lock className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-100 text-rose-800 text-xs font-extrabold">
            <ShieldAlert className="w-3.5 h-3.5" />
            सब्सक्रिप्शन समाप्त
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
            {subscriptionStatus.paywallHeading}
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            आपका प्लान <strong>{formatHindiLocalDate(subscriptionStatus.planExpiry)}</strong> को समाप्त हो गया है। स्टॉक, बिलिंग और दुकान की अन्य सुविधाएँ दोबारा शुरू करने के लिए कृपया एक प्लान चुनें।
          </p>
          <p className="text-xs text-emerald-700 font-semibold">
            आपका पुराना स्टॉक, बिल, ग्राहक व खर्च डेटा पूरी तरह सुरक्षित है।
          </p>
        </div>

        {pendingReq && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-left text-xs text-amber-950 flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <div>
              <p className="font-extrabold">आपका UTR अनुरोध सत्यापन के लिए लंबित है</p>
              <p className="mt-0.5">
                प्लान: <strong>{pendingReq.plan.toUpperCase()}</strong> (₹
                {pendingReq.amount.toLocaleString('en-IN')}) · UTR:{' '}
                <span className="font-mono font-bold">{pendingReq.utrNumber}</span>। एडमिन की स्वीकृति के बाद प्लान चालू हो जाएगा।
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <button
            type="button"
            onClick={() => onNavigate('pricing')}
            className="flex-1 py-3 px-5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-extrabold text-sm shadow-md flex items-center justify-center gap-2 transition active:scale-98"
          >
            <Crown className="w-4 h-4 text-amber-300" />
            <span>प्लान चुनें (Pricing देखें)</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('my_plan')}
            className="flex-1 py-3 px-5 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-xl font-bold text-sm transition"
          >
            मेरा प्लान व UTR स्थिति
          </button>
        </div>

        {subscriptionStatus.isTestMode && (
          <div className="pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setTestModeState(null)}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-purple-100 hover:bg-purple-200 text-purple-900 rounded-xl text-xs font-bold transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Test Mode बंद करें (मालिक पहुँच वापस लाएँ)</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
