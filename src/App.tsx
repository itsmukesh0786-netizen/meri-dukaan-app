import React, { useState, useEffect, useCallback } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { TopAppBar } from './components/TopAppBar';
import { BottomNavBar, NavTab } from './components/BottomNavBar';
import { DashboardScreen } from './components/DashboardScreen';
import { BillingScreen } from './components/BillingScreen';
import { StockScreen } from './components/StockScreen';
import { CustomersScreen } from './components/CustomersScreen';
import { ExpensesScreen } from './components/ExpensesScreen';
import { ReportsScreen } from './components/ReportsScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { FeatureUpdateScreen } from './components/FeatureUpdateScreen';
import { PricingScreen } from './components/PricingScreen';
import { MyPlanScreen } from './components/MyPlanScreen';
import { SubscriptionPaywall } from './components/SubscriptionPaywall';
import { FeatureLockScreen } from './components/FeatureLockScreen';
import { ReceiptModal } from './components/ReceiptModal';
import { AndroidProjectModal } from './components/AndroidProjectModal';
import { LoginModal } from './components/LoginModal';
import { Sale } from './utils/billing';
import { CheckCircle2, AlertCircle, Info, FlaskConical, RotateCcw } from 'lucide-react';

const VALID_TABS: ReadonlySet<NavTab> = new Set<NavTab>([
  'dashboard',
  'billing',
  'stock',
  'customers',
  'expenses',
  'reports',
  'updates',
  'settings',
  'my_plan',
  'pricing',
]);

function parseTabFromUrl(): NavTab {
  if (typeof window === 'undefined') return 'dashboard';
  const rawHash = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase() as NavTab;
  if (VALID_TABS.has(rawHash)) return rawHash;
  return 'dashboard';
}

function MainAppContent() {
  const {
    isLoaded,
    currentUser,
    can,
    lastReceipt,
    activeToast,
    subscriptionStatus,
    refreshSubscriptionCheck,
    testModeState,
    setTestModeState,
  } = useApp();
  const [currentTab, setCurrentTab] = useState<NavTab>(() => parseTabFromUrl());
  const [activeReceipt, setActiveReceipt] = useState<Sale | null>(null);
  const [showAndroidProject, setShowAndroidProject] = useState(false);

  const navigateToTab = useCallback(
    (tab: NavTab) => {
      const safeTab: NavTab = VALID_TABS.has(tab) ? tab : 'dashboard';
      refreshSubscriptionCheck();
      setCurrentTab(safeTab);
      if (typeof window !== 'undefined') {
        const targetHash = `#${safeTab}`;
        if (window.location.hash !== targetHash) {
          window.history.replaceState(null, '', targetHash);
        }
      }
    },
    [refreshSubscriptionCheck]
  );

  // Run subscription check on every page load and whenever URL hash / history changes
  useEffect(() => {
    refreshSubscriptionCheck();
    const handleRouteChange = () => {
      refreshSubscriptionCheck();
      setCurrentTab(parseTabFromUrl());
    };
    window.addEventListener('hashchange', handleRouteChange);
    window.addEventListener('popstate', handleRouteChange);
    return () => {
      window.removeEventListener('hashchange', handleRouteChange);
      window.removeEventListener('popstate', handleRouteChange);
    };
  }, []);

  // Re-check subscription whenever tab or authenticated user changes
  useEffect(() => {
    refreshSubscriptionCheck();
  }, [currentTab, currentUser]);

  // Reset transient modal/tab state on logout or user/shop switch so a new customer always lands cleanly on Dashboard
  useEffect(() => {
    setActiveReceipt(null);
    if (!currentUser) {
      setCurrentTab('dashboard');
      if (typeof window !== 'undefined' && window.location.hash) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    }
  }, [currentUser?.id]);

  // Wait for local storage load so LoginModal accurately distinguishes first-time setup vs PIN login
  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-slate-900/70 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl px-6 py-4 shadow-xl text-sm font-bold text-slate-700">
          लोड हो रहा है...
        </div>
      </div>
    );
  }

  // If not authenticated, render Login/Setup Modal
  if (!currentUser) {
    return <LoginModal />;
  }

  const handleSaleComplete = (sale: Sale) => {
    setActiveReceipt(sale);
  };

  // Enforce subscription access check on active tab (cannot be bypassed via URL or nav state)
  const accessDecision = subscriptionStatus.canAccessFeature(currentTab);

  const renderMainViewport = () => {
    if (!accessDecision.allowed) {
      if (accessDecision.reason === 'expired') {
        return <SubscriptionPaywall onNavigate={navigateToTab} />;
      }
      if (accessDecision.reason === 'basic_locked') {
        if (currentTab === 'customers') {
          return (
            <FeatureLockScreen
              featureNameHindi="उधार खाता (ग्राहक लेजर)"
              descriptionHindi="आपका वर्तमान BASIC प्लान (₹199/माह) 1 दुकान के लिए स्टॉक और बिलिंग देता है। ग्राहकों का उधार खाता और भुगतान लेजर चलाने के लिए PRO प्लान में अपग्रेड करें।"
              onNavigate={navigateToTab}
            />
          );
        }
        return (
          <FeatureLockScreen
            featureNameHindi="बिक्री व दैनिक रिपोर्ट"
            descriptionHindi="आपका वर्तमान BASIC प्लान (₹199/माह) 1 दुकान के लिए स्टॉक और बिलिंग देता है। बिक्री, मुनाफ़ा और दैनिक रिपोर्ट्स देखने के लिए PRO प्लान में अपग्रेड करें।"
            onNavigate={navigateToTab}
          />
        );
      }
    }

    switch (currentTab) {
      case 'dashboard':
        return (
          <DashboardScreen
            onNavigate={navigateToTab}
            onViewReceipt={(sale) => setActiveReceipt(sale)}
          />
        );
      case 'billing':
        return <BillingScreen onSaleComplete={handleSaleComplete} />;
      case 'stock':
        return <StockScreen />;
      case 'customers':
        return <CustomersScreen />;
      case 'expenses':
        return <ExpensesScreen />;
      case 'reports':
        return <ReportsScreen onViewReceipt={(sale) => setActiveReceipt(sale)} />;
      case 'updates':
        return <FeatureUpdateScreen />;
      case 'settings':
        if (!can('settings')) {
          return (
            <div className="max-w-md mx-auto my-10 bg-white rounded-2xl p-6 border border-rose-200 shadow-sm text-center space-y-3">
              <h2 className="text-lg font-extrabold text-slate-900">केवल मालिक / एडमिन के लिए</h2>
              <p className="text-xs text-slate-600">
                दुकान सेटिंग्स, यूज़र प्रबंधन और UPI कॉन्फ़िगरेशन देखने या बदलने की अनुमति केवल मालिक/एडमिन को है।
              </p>
              <button
                type="button"
                onClick={() => navigateToTab('dashboard')}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold transition"
              >
                डैशबोर्ड पर वापस जाएँ
              </button>
            </div>
          );
        }
        return <SettingsScreen />;
      case 'my_plan':
        return <MyPlanScreen onNavigate={navigateToTab} />;
      case 'pricing':
        return <PricingScreen onNavigate={navigateToTab} />;
      default:
        return (
          <DashboardScreen
            onNavigate={navigateToTab}
            onViewReceipt={(sale) => setActiveReceipt(sale)}
          />
        );
    }
  };

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900 flex flex-col font-sans select-none antialiased">
      {/* Top Application Bar */}
      <TopAppBar
        onOpenAndroidProject={() => setShowAndroidProject(true)}
        onOpenReceipt={() => lastReceipt && setActiveReceipt(lastReceipt)}
        onNavigatePricing={() => navigateToTab('pricing')}
        onNavigateMyPlan={() => navigateToTab('my_plan')}
      />

      {/* Owner-Only Test Mode Active Strip */}
      {subscriptionStatus.isTestMode && testModeState && (
        <div className="bg-purple-800 text-white px-3 py-2 text-xs font-bold shadow-xs">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 truncate">
              <FlaskConical className="w-4 h-4 text-purple-200 shrink-0" />
              <span className="truncate">
                Owner Test Mode सक्रिय: {testModeState.toUpperCase()} प्रीव्यू (असली सब्सक्रिप्शन डेटा सुरक्षित है)
              </span>
            </div>
            <button
              type="button"
              onClick={() => setTestModeState(null)}
              className="inline-flex items-center gap-1 px-2.5 py-1 bg-white text-purple-900 hover:bg-purple-100 rounded-lg text-xs font-extrabold shrink-0 transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Test Mode बंद करें</span>
            </button>
          </div>
        </div>
      )}

      {/* Main Content Viewport */}
      <main className="grow max-w-7xl w-full mx-auto p-3 sm:p-5 pb-24 sm:pb-28">
        {renderMainViewport()}
      </main>

      {/* Bottom Material 3 Navigation Bar */}
      <BottomNavBar currentTab={currentTab} onSelectTab={navigateToTab} />

      {/* Printable Receipt Modal */}
      {activeReceipt && (
        <ReceiptModal sale={activeReceipt} onClose={() => setActiveReceipt(null)} />
      )}

      {/* Android Studio Gradle Project Modal */}
      {showAndroidProject && (
        <AndroidProjectModal onClose={() => setShowAndroidProject(false)} />
      )}

      {/* Floating Toast Notification */}
      {activeToast && (
        <div
          className={`fixed bottom-18 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-full shadow-xl text-xs sm:text-sm font-bold flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-150 ${
            activeToast.type === 'error'
              ? 'bg-rose-700 text-white'
              : activeToast.type === 'info'
              ? 'bg-slate-800 text-white'
              : 'bg-emerald-800 text-white'
          }`}
        >
          {activeToast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
          ) : activeToast.type === 'info' ? (
            <Info className="w-4 h-4 text-slate-300 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
          )}
          <span>{activeToast.text}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <MainAppContent />
    </AppProvider>
  );
}
