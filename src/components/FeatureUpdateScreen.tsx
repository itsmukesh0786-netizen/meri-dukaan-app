import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  Sparkles,
  RefreshCw,
  Download,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  Sliders,
  Database,
} from 'lucide-react';

export const FeatureUpdateScreen: React.FC = () => {
  const {
    currentVersion,
    currentVersionCode,
    remoteFeatureFlags,
    isCheckingUpdates,
    updateCheckError,
    lastUpdateCheckTime,
    checkForUpdates,
    toggleRemoteFeature,
    resetRemoteFeatures,
    exportBackup,
    can,
  } = useApp();

  const [activeTab, setActiveTab] = useState<'overview' | 'remote_config'>('overview');

  return (
    <div className="space-y-4 animate-in fade-in duration-150 pb-6">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-emerald-800 via-emerald-700 to-green-700 rounded-2xl p-4 sm:p-5 text-white shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-200 text-xs font-semibold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            <span>संस्करण व फ़ीचर सेटिंग्स</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black mt-1">ऐप संस्करण व फ़ीचर नियंत्रण</h2>
          <p className="text-xs sm:text-sm text-emerald-100/90 mt-0.5">
            वर्तमान ऐप संस्करण देखें और उपलब्ध वेब फ़ीचर्स को चालू या बंद करें।
          </p>
        </div>

        <button
          onClick={() => checkForUpdates(false)}
          disabled={isCheckingUpdates}
          className="flex items-center gap-2 bg-white text-emerald-900 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm shadow-md hover:bg-emerald-50 active:scale-95 transition shrink-0"
        >
          <RefreshCw className={`w-4 h-4 text-emerald-700 ${isCheckingUpdates ? 'animate-spin' : ''}`} />
          <span>{isCheckingUpdates ? 'जाँच हो रही है...' : 'अपडेट जाँचें'}</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex bg-white p-1 rounded-2xl border border-slate-200/80 shadow-xs text-xs sm:text-sm font-bold">
        <button
          onClick={() => setActiveTab('overview')}
          className={`flex-1 py-2 sm:py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 ${
            activeTab === 'overview'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>संस्करण स्थिति</span>
        </button>

        <button
          onClick={() => setActiveTab('remote_config')}
          className={`flex-1 py-2 sm:py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 ${
            activeTab === 'remote_config'
              ? 'bg-emerald-800 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Sliders className="w-4 h-4" />
          <span>फ़ीचर फ्लैग्स ({remoteFeatureFlags.length})</span>
        </button>
      </div>

      {/* TAB 1: OVERVIEW & VERSION STATUS */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          {/* Version Status Card */}
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Current App Version */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-tight">वर्तमान संस्करण</span>
                    <span className="bg-slate-200 text-slate-700 text-[10px] font-bold px-2 py-0.5 rounded-full">
                      वेब ऐप
                    </span>
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
                    v{currentVersion}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">बिल्ड कोड: {currentVersionCode}</p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center gap-1.5 text-xs text-slate-600">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>ब्राउज़र लोकल स्टोरेज (localStorage) सक्रिय</span>
                </div>
              </div>

              {/* Honest Up-to-Date Status */}
              <div className="p-4 rounded-xl border bg-slate-50 border-slate-200 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-500 uppercase tracking-tight">अपडेट स्थिति</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      अप-टू-डेट
                    </span>
                  </div>
                  <div className="text-lg sm:text-xl font-black text-emerald-800 mt-2 flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>कोई नया अपडेट उपलब्ध नहीं है</span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
                    आप मेरी दुकान के वर्तमान संस्करण <strong>v{currentVersion}</strong> का उपयोग कर रहे हैं।
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs">
                  <span className="text-slate-500">
                    आखिरी जाँच:{' '}
                    {lastUpdateCheckTime
                      ? new Date(lastUpdateCheckTime).toLocaleTimeString('hi-IN', { hour: '2-digit', minute: '2-digit' })
                      : 'अभी नहीं'}
                  </span>
                </div>
              </div>
            </div>

            {updateCheckError && (
              <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                <span>{updateCheckError} (ऑफलाइन मोड में स्थानीय सेटिंग्स काम कर रही हैं)</span>
              </div>
            )}
          </div>

          {/* Manual Backup Card */}
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-200/80 text-emerald-900 flex items-center justify-center shrink-0">
                <Database className="w-5 h-5" />
              </div>
              <div>
                <h4 className="font-bold text-emerald-950 text-sm sm:text-base">मैनुअल डेटा बैकअप (JSON)</h4>
                <p className="text-xs text-emerald-800 mt-0.5">
                  अपनी दुकान के स्टॉक, बिल, ग्राहक और खर्च का बैकअप समय-समय पर JSON फ़ाइल के रूप में डाउनलोड करके सुरक्षित रखें।
                </p>
              </div>
            </div>

            <button
              onClick={exportBackup}
              className="flex items-center gap-1.5 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl font-bold text-xs shadow-xs transition shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>बैकअप डाउनलोड करें</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 2: FEATURE FLAGS */}
      {activeTab === 'remote_config' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-xs space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-extrabold text-slate-900 text-base">फ़ीचर नियंत्रण (Feature Flags)</h3>
                <p className="text-xs text-slate-500">
                  इस ऐप की उपलब्ध बिलिंग सुविधाओं को यहाँ से चालू या बंद करें।
                </p>
              </div>

              {can('settings') && (
                <button
                  onClick={resetRemoteFeatures}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl font-bold text-xs transition"
                >
                  डिफ़ॉल्ट पर रीसेट करें
                </button>
              )}
            </div>

            {/* Feature Flags Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {remoteFeatureFlags.map((flag) => {
                return (
                  <div
                    key={flag.key}
                    className={`p-4 rounded-xl border transition flex flex-col justify-between gap-3 ${
                      flag.enabled
                        ? 'bg-emerald-50/40 border-emerald-200'
                        : 'bg-slate-50/50 border-slate-200/80'
                    }`}
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-slate-900 text-sm">{flag.name}</span>
                        <span
                          className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                            flag.enabled
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {flag.enabled ? 'चालू (ON)' : 'बंद (OFF)'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">{flag.description}</p>
                      <div className="flex items-center gap-2 mt-2 text-[10px] text-slate-400 font-mono">
                        <span>कुंजी: {flag.key}</span>
                        <span>·</span>
                        <span>संस्करण: v{flag.minVersionRequired}</span>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between">
                      <span className="text-[11px] text-slate-500">
                        {flag.enabled ? 'यह सुविधा दुकान में सक्रिय है' : 'यह सुविधा अभी निष्क्रिय है'}
                      </span>

                      {can('settings') ? (
                        <button
                          onClick={() => toggleRemoteFeature(flag.key)}
                          className={`px-3 py-1.5 rounded-xl font-bold text-xs transition active:scale-95 ${
                            flag.enabled
                              ? 'bg-rose-100 hover:bg-rose-200 text-rose-800'
                              : 'bg-emerald-700 hover:bg-emerald-800 text-white'
                          }`}
                        >
                          {flag.enabled ? 'बंद करें (Disable)' : 'चालू करें (Enable)'}
                        </button>
                      ) : (
                        <span className="text-xs text-slate-400 font-medium">केवल मालिक/एडमिन</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
