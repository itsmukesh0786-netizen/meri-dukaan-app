import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());

// Server-side current version manifest (honest v1.0.0 — no fake newer update)
const LATEST_RELEASE_MANIFEST = {
  version: '1.0.0',
  versionCode: 100,
  minSupportedVersion: '1.0.0',
  releaseDate: '2026-10-28',
  mandatory: false,
  apkDownloadUrl: '',
  aabDownloadUrl: '',
  apkSizeMb: 0,
  title: 'मेरी दुकान (Meri Dukaan) v1.0.0',
  highlights: [
    'कैमरा बारकोड स्कैनर सीधे बिलिंग स्क्रीन पर',
    'GST टैक्स ब्रेकडाउन (CGST + SGST) बिलिंग में',
    'स्टॉक, ग्राहक उधार खाता, खर्च और रिपोर्ट प्रबंधन',
    'JSON डेटा बैकअप और रीस्टोर सुविधा',
  ],
  featuresAdded: [],
  improvements: [],
  securityFixes: [],
  checksumSha256: '',
};

// Server-side remote feature flags (only verified, implemented web app features)
let REMOTE_FEATURE_FLAGS = [
  {
    key: 'enable_barcode_scanner',
    name: 'कैमरा बारकोड स्कैनर',
    description: 'बिलिंग करते समय फोन कैमरे से बारकोड स्कैन करके तुरंत सामान जोड़ने की सुविधा।',
    enabled: true,
    requiresRestart: false,
    category: 'billing',
    minVersionRequired: '1.0.0',
  },
  {
    key: 'enable_gst_tax_breakdown',
    name: 'GST टैक्स ब्रेकडाउन (CGST + SGST)',
    description: 'बिलिंग स्क्रीन पर GST टैक्स विभाजन (CGST व SGST) प्रदर्शित करें।',
    enabled: true,
    requiresRestart: false,
    category: 'billing',
    minVersionRequired: '1.0.0',
  },
];

// GET: Current published app version & status
app.get('/api/app-version', (_req: Request, res: Response) => {
  res.json({
    success: true,
    timestamp: new Date().toISOString(),
    data: LATEST_RELEASE_MANIFEST,
  });
});

// GET: Remote feature flags
app.get('/api/remote-features', (_req: Request, res: Response) => {
  res.json({
    success: true,
    timestamp: new Date().toISOString(),
    data: REMOTE_FEATURE_FLAGS,
  });
});

// POST: Safely toggle a remote feature flag from admin
app.post('/api/remote-features/toggle', (req: Request, res: Response) => {
  const { key, enabled } = req.body;
  if (!key) {
    return res.status(400).json({ success: false, message: 'Feature key is required' });
  }

  const flag = REMOTE_FEATURE_FLAGS.find((f) => f.key === key);
  if (!flag) {
    return res.status(404).json({ success: false, message: 'Feature flag not found' });
  }

  flag.enabled = typeof enabled === 'boolean' ? enabled : !flag.enabled;

  return res.json({
    success: true,
    message: `फ़ीचर '${flag.name}' को ${flag.enabled ? 'सक्रिय (ON)' : 'निष्क्रिय (OFF)'} किया गया।`,
    updatedFlag: flag,
    allFlags: REMOTE_FEATURE_FLAGS,
  });
});

// POST: Reset remote features to defaults
app.post('/api/remote-features/reset', (_req: Request, res: Response) => {
  REMOTE_FEATURE_FLAGS = REMOTE_FEATURE_FLAGS.map((f) => ({
    ...f,
    enabled: true,
  }));
  res.json({
    success: true,
    message: 'सभी फ़ीचर फ्लैग्स डिफ़ॉल्ट स्थिति में रीसेट हो गए।',
    allFlags: REMOTE_FEATURE_FLAGS,
  });
});

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'Meri Dukaan Update & Remote Config Engine' });
});

// Download Android Studio project ZIP
app.get(['/Meri-Dukaan-Android-Project.zip', '/api/download/android-project'], (_req: Request, res: Response) => {
  const filePath = path.resolve(__dirname, 'public', 'Meri-Dukaan-Android-Project.zip');
  res.setHeader('Content-Type', 'application/zip');
  res.download(filePath, 'Meri-Dukaan-Android-Project.zip', (err) => {
    if (err && !res.headersSent) {
      res.status(500).json({ success: false, message: 'डाउनलोड करने में त्रुटि आई' });
    }
  });
});


import http from 'http';

// Mount Vite or static production build
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  const httpServer = http.createServer(app);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      configFile: path.resolve(__dirname, 'vite.config.ts'),
      server: {
        middlewareMode: true,
        hmr: {
          server: httpServer,
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.resolve(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(__dirname, 'dist', 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Meri Dukaan Server running on port ${PORT} (http://localhost:${PORT})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
