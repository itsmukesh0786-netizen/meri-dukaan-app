import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import {
  Camera,
  X,
  Zap,
  ZapOff,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Barcode,
  Keyboard,
  Layers,
  Sparkles,
} from 'lucide-react';
import { Product, playScannerBeep, formatCurrency } from '../utils/billing';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  onProductScanned: (product: Product) => void;
  onBarcodeNotFound?: (barcode: string) => void;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen,
  onClose,
  products,
  onProductScanned,
  onBarcodeNotFound,
}) => {
  const [cameras, setCameras] = useState<Array<{ id: string; label: string }>>([]);
  const [selectedCameraId, setSelectedCameraId] = useState<string>('');
  const [isScanning, setIsScanning] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [torchEnabled, setTorchEnabled] = useState(false);
  const [hasTorchCapability, setHasTorchCapability] = useState(false);
  const [continuousMode, setContinuousMode] = useState(true);
  const [manualCode, setManualCode] = useState('');
  const [recentScan, setRecentScan] = useState<{
    code: string;
    product?: Product;
    timestamp: number;
    status: 'success' | 'out_of_stock' | 'not_found';
    message: string;
  } | null>(null);

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScannedCodeRef = useRef<string>('');
  const lastScannedTimeRef = useRef<number>(0);
  const readerElementId = 'meri-dukaan-barcode-scanner';

  // Find product matching scanned text
  const matchProduct = useCallback(
    (rawCode: string): Product | undefined => {
      const code = rawCode.trim().toLowerCase();
      if (!code) return undefined;
      return products.find((p) => {
        if (p.barcode && p.barcode.trim().toLowerCase() === code) return true;
        if (p.sku && p.sku.trim().toLowerCase() === code) return true;
        if (p.id && p.id.toLowerCase() === code) return true;
        return false;
      });
    },
    [products]
  );

  // Process barcode text
  const handleDetectedCode = useCallback(
    (decodedText: string) => {
      const now = Date.now();
      const cleanCode = decodedText.trim();
      if (!cleanCode) return;

      // Prevent duplicate scan firing in rapid succession (1.4s cooldown for identical barcode)
      if (
        cleanCode.toLowerCase() === lastScannedCodeRef.current.toLowerCase() &&
        now - lastScannedTimeRef.current < 1400
      ) {
        return;
      }

      lastScannedCodeRef.current = cleanCode;
      lastScannedTimeRef.current = now;

      const product = matchProduct(cleanCode);

      if (product) {
        if (product.qty <= 0) {
          playScannerBeep('warning');
          setRecentScan({
            code: cleanCode,
            product,
            timestamp: now,
            status: 'out_of_stock',
            message: `⚠️ '${product.name}' स्टॉक में उपलब्ध नहीं है (0 मात्रा)`,
          });
        } else {
          playScannerBeep('success');
          if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
            try {
              navigator.vibrate(80);
            } catch {
              // ignore
            }
          }
          onProductScanned(product);
          setRecentScan({
            code: cleanCode,
            product,
            timestamp: now,
            status: 'success',
            message: `✓ '${product.name}' कार्ट में जोड़ा गया (${formatCurrency(product.salePrice)})`,
          });

          if (!continuousMode) {
            setTimeout(() => {
              onClose();
            }, 600);
          }
        }
      } else {
        playScannerBeep('error');
        setRecentScan({
          code: cleanCode,
          timestamp: now,
          status: 'not_found',
          message: `बारकोड '${cleanCode}' वाला सामान स्टॉक में नहीं मिला`,
        });
        if (onBarcodeNotFound) {
          onBarcodeNotFound(cleanCode);
        }
      }
    },
    [matchProduct, onProductScanned, continuousMode, onClose, onBarcodeNotFound]
  );

  // Stop scanner safely
  const stopScanner = useCallback(async () => {
    if (scannerRef.current) {
      try {
        if (scannerRef.current.isScanning) {
          await scannerRef.current.stop();
        }
        await scannerRef.current.clear();
      } catch {
        // scanner stopped or DOM element detached
      } finally {
        scannerRef.current = null;
        setIsScanning(false);
      }
    }
  }, []);

  // Start scanner
  const startScanner = useCallback(
    async (cameraId?: string) => {
      setCameraError(null);
      await stopScanner();

      // Check if element exists in DOM
      const elem = document.getElementById(readerElementId);
      if (!elem) return;

      try {
        const scanner = new Html5Qrcode(readerElementId, {
          formatsToSupport: [
            Html5QrcodeSupportedFormats.EAN_13,
            Html5QrcodeSupportedFormats.EAN_8,
            Html5QrcodeSupportedFormats.CODE_128,
            Html5QrcodeSupportedFormats.CODE_39,
            Html5QrcodeSupportedFormats.UPC_A,
            Html5QrcodeSupportedFormats.UPC_E,
            Html5QrcodeSupportedFormats.QR_CODE,
          ],
          verbose: false,
        });
        scannerRef.current = scanner;

        const config = {
          fps: 15,
          qrbox: { width: 260, height: 180 },
          aspectRatio: 1.0,
        };

        const cameraIdOrConfig = cameraId
          ? cameraId
          : { facingMode: 'environment' };

        await scanner.start(
          cameraIdOrConfig,
          config,
          (decodedText) => {
            handleDetectedCode(decodedText);
          },
          () => {
            // frame without barcode, silent ignore
          }
        );

        setIsScanning(true);

        // Check torch capability
        try {
          const track = scanner.getRunningTrackCameraCapabilities();
          if (track && 'torch' in track) {
            setHasTorchCapability(true);
          }
        } catch {
          setHasTorchCapability(false);
        }
      } catch (err: unknown) {
        const errorMsg =
          err instanceof Error
            ? err.message
            : 'कैमरा शुरू करने में समस्या आई। कृपया अनुमति जांचें।';
        setCameraError(errorMsg);
        setIsScanning(false);
      }
    },
    [handleDetectedCode, stopScanner]
  );

  // Switch camera
  const handleSwitchCamera = async () => {
    if (cameras.length <= 1) return;
    const currentIndex = cameras.findIndex((c) => c.id === selectedCameraId);
    const nextIndex = (currentIndex + 1) % cameras.length;
    const nextCamera = cameras[nextIndex];
    setSelectedCameraId(nextCamera.id);
    await startScanner(nextCamera.id);
  };

  // Toggle flashlight / torch
  const handleToggleTorch = async () => {
    if (!scannerRef.current) return;
    try {
      const nextState = !torchEnabled;
      await scannerRef.current.applyVideoConstraints({
        // @ts-expect-error torch is valid in MediaTrackConstraints for supported devices
        advanced: [{ torch: nextState }],
      });
      setTorchEnabled(nextState);
    } catch {
      setHasTorchCapability(false);
    }
  };

  // Initialize camera list and start default camera on open
  useEffect(() => {
    if (!isOpen) return;

    let isMounted = true;

    // Small delay to let modal DOM render
    const timer = setTimeout(async () => {
      try {
        const devices = await Html5Qrcode.getCameras();
        if (!isMounted) return;

        if (devices && devices.length > 0) {
          setCameras(devices);
          // Prefer back/rear camera if detected in label
          const backCam =
            devices.find(
              (d) =>
                d.label.toLowerCase().includes('back') ||
                d.label.toLowerCase().includes('rear') ||
                d.label.toLowerCase().includes('environment')
            ) || devices[0];

          setSelectedCameraId(backCam.id);
          await startScanner(backCam.id);
        } else {
          // Fallback to default facingMode environment
          await startScanner();
        }
      } catch (err: unknown) {
        if (!isMounted) return;
        const msg =
          err instanceof Error
            ? err.message
            : 'कैमरा उपलब्ध नहीं है या अनुमति अस्वीकृत की गई है।';
        setCameraError(msg);
      }
    }, 150);

    return () => {
      isMounted = false;
      clearTimeout(timer);
      stopScanner();
    };
  }, [isOpen, startScanner, stopScanner]);

  // Handle manual code entry submit
  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) return;
    handleDetectedCode(manualCode);
    setManualCode('');
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/75 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl overflow-hidden border border-slate-200 flex flex-col max-h-[92vh]">
        {/* Modal Header */}
        <div className="bg-slate-900 text-white px-4 py-3.5 flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm tracking-wide flex items-center gap-1.5">
                बारकोड स्कैनर (Barcode Scanner)
                <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              </h3>
              <p className="text-[11px] text-slate-400 font-medium">
                कैमरे के सामने बारकोड लाएं, तुरंत बिल में जुड़ेगा
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              stopScanner();
              onClose();
            }}
            className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition"
            aria-label="बंद करें"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Viewfinder Area */}
        <div className="relative bg-slate-950 flex flex-col items-center justify-center min-h-[280px] sm:min-h-[300px] overflow-hidden">
          {/* Target Element for Html5Qrcode */}
          <div
            id={readerElementId}
            className="w-full h-full max-h-[320px] overflow-hidden rounded-none [&_video]:w-full [&_video]:h-full [&_video]:object-cover"
          />

          {/* Viewfinder Target Overlays when scanning */}
          {isScanning && !cameraError && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
              <div className="relative w-64 h-44 rounded-2xl border-2 border-emerald-400/70 shadow-[0_0_20px_rgba(16,185,129,0.3)] flex items-center justify-center overflow-hidden">
                {/* Corner Accents */}
                <span className="absolute -top-1 -left-1 w-5 h-5 border-t-4 border-l-4 border-emerald-400 rounded-tl-lg" />
                <span className="absolute -top-1 -right-1 w-5 h-5 border-t-4 border-r-4 border-emerald-400 rounded-tr-lg" />
                <span className="absolute -bottom-1 -left-1 w-5 h-5 border-b-4 border-l-4 border-emerald-400 rounded-bl-lg" />
                <span className="absolute -bottom-1 -right-1 w-5 h-5 border-b-4 border-r-4 border-emerald-400 rounded-br-lg" />

                {/* Animated Scan Line */}
                <div className="w-full h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent absolute animate-[pulse_1.5s_ease-in-out_infinite] shadow-[0_0_8px_#34d399]" />

                <div className="absolute bottom-2 text-[10px] text-emerald-300 font-semibold tracking-wider bg-slate-950/70 px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                  स्कैन गाइड (Center Barcode)
                </div>
              </div>
            </div>
          )}

          {/* Camera Error / Permission Fallback View */}
          {cameraError && (
            <div className="absolute inset-0 bg-slate-900/95 flex flex-col items-center justify-center p-6 text-center text-white space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center border border-amber-500/30">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <h4 className="font-bold text-sm text-amber-200">कैमरा चालू नहीं हो सका</h4>
                <p className="text-xs text-slate-300 max-w-xs">
                  {cameraError.includes('NotAllowedError') || cameraError.includes('Permission')
                    ? 'कैमरा अनुमति (Camera Permission) ब्लॉक है। ब्राउज़र सेटिंग में कैमरा चालू करें।'
                    : 'सिस्टम पर कैमरा नहीं मिला या दूसरा ऐप इस्तेमाल कर रहा है। नीचे बारकोड टाइप करें।'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => startScanner(selectedCameraId)}
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                दोबारा कोशिश करें
              </button>
            </div>
          )}

          {/* Quick Controls Bar on Camera overlay */}
          <div className="absolute top-3 right-3 flex items-center gap-2 z-10">
            {hasTorchCapability && (
              <button
                type="button"
                onClick={handleToggleTorch}
                className={`p-2 rounded-xl backdrop-blur-md transition ${
                  torchEnabled
                    ? 'bg-amber-500 text-white shadow-lg shadow-amber-500/30'
                    : 'bg-slate-900/80 text-slate-200 hover:bg-slate-900 border border-slate-700/50'
                }`}
                title="फ़्लैशलाइट चालू/बंद करें"
              >
                {torchEnabled ? <Zap className="w-4 h-4 fill-current" /> : <ZapOff className="w-4 h-4" />}
              </button>
            )}

            {cameras.length > 1 && (
              <button
                type="button"
                onClick={handleSwitchCamera}
                className="p-2 rounded-xl bg-slate-900/80 hover:bg-slate-900 text-slate-200 backdrop-blur-md border border-slate-700/50 transition"
                title="कैमरा बदलें (Switch Camera)"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Live Feedback Toast/Banner */}
        {recentScan && (
          <div
            className={`px-4 py-2.5 flex items-center justify-between text-xs font-bold transition-all ${
              recentScan.status === 'success'
                ? 'bg-emerald-50 text-emerald-900 border-b border-emerald-200'
                : recentScan.status === 'out_of_stock'
                ? 'bg-amber-50 text-amber-900 border-b border-amber-200'
                : 'bg-rose-50 text-rose-900 border-b border-rose-200'
            }`}
          >
            <div className="flex items-center gap-2 truncate">
              {recentScan.status === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              )}
              <span className="truncate">{recentScan.message}</span>
            </div>
            <span className="font-mono text-[10px] bg-white/70 px-2 py-0.5 rounded border border-slate-200 shrink-0">
              {recentScan.code}
            </span>
          </div>
        )}

        {/* Footer Settings & Manual Barcode Entry */}
        <div className="p-4 space-y-3 bg-white overflow-y-auto">
          {/* Continuous Scanning Toggle */}
          <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-200 text-xs">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-slate-600" />
              <div>
                <span className="font-bold text-slate-800">लगातार स्कैन मोड (Continuous)</span>
                <p className="text-[10px] text-slate-500">
                  {continuousMode ? 'स्कैन के बाद कैमरा खुला रहेगा (तेज बिलिंग)' : 'एक बार स्कैन के बाद बंद होगा'}
                </p>
              </div>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={continuousMode}
              onClick={() => setContinuousMode(!continuousMode)}
              className={`relative inline-flex h-5 w-10 items-center rounded-full transition-colors ${
                continuousMode ? 'bg-emerald-600' : 'bg-slate-300'
              }`}
            >
              <span
                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                  continuousMode ? 'translate-x-5' : 'translate-x-1'
                }`}
              />
            </button>
          </div>

          {/* Manual Entry Fallback / Barcode Gun Input */}
          <form onSubmit={handleManualSubmit} className="space-y-1.5">
            <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
              <Keyboard className="w-3.5 h-3.5 text-slate-500" />
              मैन्युअल बारकोड / SKU दर्ज करें या बारकोड गन से स्कैन करें:
            </label>
            <div className="flex gap-2">
              <div className="relative grow">
                <Barcode className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="उदा. 8901234567890 या SKU कोड"
                  className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-xl text-xs font-mono font-bold uppercase focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                />
              </div>
              <button
                type="submit"
                disabled={!manualCode.trim()}
                className="px-4 py-2 bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-200 disabled:text-slate-400 text-white rounded-xl text-xs font-bold transition shrink-0"
              >
                जोड़ें
              </button>
            </div>
          </form>

          {/* Close Action */}
          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={() => {
                stopScanner();
                onClose();
              }}
              className="w-full py-2.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 transition"
            >
              पूर्ण (स्कैनर बंद करें)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
