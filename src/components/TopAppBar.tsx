import React from 'react';
import { useApp } from '../context/AppContext';
import { Store, User as UserIcon, LogOut, Receipt, Smartphone, ShieldCheck, Crown, Sparkles } from 'lucide-react';

interface TopAppBarProps {
  onOpenAndroidProject: () => void;
  onOpenReceipt: () => void;
  onNavigatePricing: () => void;
  onNavigateMyPlan: () => void;
}

export const TopAppBar: React.FC<TopAppBarProps> = ({
  onOpenAndroidProject,
  onOpenReceipt,
  onNavigatePricing,
  onNavigateMyPlan,
}) => {
  const { settings, currentUser, logout, lastReceipt, subscriptionStatus } = useApp();

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'owner':
        return { label: 'मालिक', bg: 'bg-emerald-800 text-emerald-100' };
      case 'admin':
        return { label: 'एडमिन', bg: 'bg-blue-800 text-blue-100' };
      case 'cashier':
        return { label: 'कैशियर', bg: 'bg-amber-800 text-amber-100' };
      case 'inventory':
        return { label: 'स्टॉक मैनेजर', bg: 'bg-purple-800 text-purple-100' };
      default:
        return { label: 'यूज़र', bg: 'bg-slate-700 text-slate-100' };
    }
  };

  const roleInfo = getRoleBadge(currentUser?.role);

  const planShortLabel = subscriptionStatus.isOwnerBypass
    ? 'एडमिन'
    : subscriptionStatus.isExpired
    ? 'समाप्त'
    : subscriptionStatus.plan === 'pro'
    ? 'PRO'
    : subscriptionStatus.plan === 'basic'
    ? 'BASIC'
    : `ट्रायल (${subscriptionStatus.daysRemaining}d)`;

  return (
    <header className="sticky top-0 z-30 bg-gradient-to-r from-emerald-800 via-emerald-700 to-green-700 text-white shadow-md">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 h-15 flex items-center justify-between gap-2">
        {/* Left: Brand */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-white/15 backdrop-blur-xs flex items-center justify-center shrink-0 border border-white/20 shadow-inner">
            <Store className="w-5 h-5 text-emerald-200" />
          </div>
          <div className="truncate">
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-base sm:text-lg tracking-tight truncate leading-tight">
                {settings.shopName || 'मेरी दुकान'}
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold bg-emerald-900/60 text-emerald-200 px-2 py-0.5 rounded-full border border-emerald-500/30">
                <ShieldCheck className="w-3 h-3 text-emerald-300" />
                ऑफलाइन सुरक्षित
              </span>
            </div>
            <p className="text-[11px] text-emerald-100/80 truncate">
              {settings.phone ? `📞 ${settings.phone}` : 'POS & स्टॉक खाता'}
            </p>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* My Plan Quick Button */}
          <button
            onClick={onNavigateMyPlan}
            aria-label="मेरा प्लान"
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold transition active:scale-95 border ${
              subscriptionStatus.isExpired
                ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-400/50'
                : 'bg-emerald-900/70 hover:bg-emerald-900 text-emerald-100 border-emerald-400/30'
            }`}
            title="मेरा प्लान व सब्सक्रिप्शन स्थिति देखें"
          >
            <Crown className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="hidden sm:inline">मेरा प्लान:</span>
            <span>{planShortLabel}</span>
          </button>

          {/* Pricing / Plans Button */}
          <button
            onClick={onNavigatePricing}
            aria-label="प्लान्स और कीमतें"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 text-amber-950 text-xs font-black transition active:scale-95 shadow-xs"
            title="प्लान्स और UPI भुगतान देखें"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>प्लान्स</span>
          </button>

          {/* Android Project Button */}
          <button
            onClick={onOpenAndroidProject}
            aria-label="Android प्रोजेक्ट कोड"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-900/70 hover:bg-emerald-900 text-emerald-100 border border-emerald-400/30 text-xs font-medium transition active:scale-95"
            title="Android Studio Kotlin / Jetpack Compose प्रोजेक्ट देखें"
          >
            <Smartphone className="w-4 h-4 text-emerald-300" />
            <span className="hidden md:inline">Android APK प्रोजेक्ट</span>
          </button>

          {/* Last Receipt Quick Button */}
          {lastReceipt && (
            <button
              onClick={onOpenReceipt}
              aria-label="पिछला बिल देखें"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition active:scale-95"
              title="पिछला बिल देखें या प्रिंट करें"
            >
              <Receipt className="w-4 h-4 text-emerald-200" />
              <span className="hidden sm:inline">बिल #{lastReceipt.invoiceNo.split('-').slice(-1)[0]}</span>
            </button>
          )}

          {/* User badge */}
          {currentUser && (
            <div className="hidden sm:flex items-center gap-1.5 bg-black/20 backdrop-blur-xs px-2.5 py-1 rounded-full border border-white/15 text-xs">
              <UserIcon className="w-3.5 h-3.5 text-emerald-200" />
              <span className="font-medium text-emerald-50 max-w-[100px] truncate">{currentUser.name}</span>
              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${roleInfo.bg}`}>
                {roleInfo.label}
              </span>
            </div>
          )}

          {/* Logout */}
          <button
            onClick={logout}
            aria-label="लॉगआउट"
            className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white/90 transition active:scale-95"
            title="लॉगआउट करें"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
};
