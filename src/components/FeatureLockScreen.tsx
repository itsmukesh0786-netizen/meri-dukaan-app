import React from 'react';
import { Lock, Crown, Check, ArrowRight } from 'lucide-react';
import { NavTab } from './BottomNavBar';

interface FeatureLockScreenProps {
  featureNameHindi: string;
  descriptionHindi: string;
  onNavigate: (tab: NavTab) => void;
}

export const FeatureLockScreen: React.FC<FeatureLockScreenProps> = ({
  featureNameHindi,
  descriptionHindi,
  onNavigate,
}) => {
  return (
    <div className="max-w-lg mx-auto my-6 sm:my-10 animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl p-6 sm:p-8 border border-amber-200 shadow-md text-center space-y-5">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shadow-inner">
          <Lock className="w-8 h-8" />
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-extrabold">
            <Crown className="w-3.5 h-3.5" />
            PRO फ़ीचर लॉक है (BASIC प्लान)
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900">
            {featureNameHindi} के लिए PRO प्लान आवश्यक है
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{descriptionHindi}</p>
        </div>

        <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 text-left space-y-1.5 text-xs text-emerald-950">
          <p className="font-extrabold text-emerald-900">PRO प्लान में आपको मिलता है (₹499/माह या ₹4,999/साल):</p>
          <p className="flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>स्टॉक + बिलिंग</span>
          </p>
          <p className="flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>संपूर्ण उधार खाता व ग्राहक भुगतान लेजर</span>
          </p>
          <p className="flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
            <span>बिक्री व दैनिक मुनाफ़ा रिपोर्ट + Excel (CSV) एक्सपोर्ट</span>
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => onNavigate('pricing')}
            className="flex-1 py-3 px-5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl font-extrabold text-sm shadow-md flex items-center justify-center gap-2 transition active:scale-98"
          >
            <Crown className="w-4 h-4 text-amber-300" />
            <span>PRO Mein Upgrade Karein</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('my_plan')}
            className="py-3 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs sm:text-sm transition"
          >
            मेरा प्लान
          </button>
        </div>
      </div>
    </div>
  );
};
