# मेरी दुकान (Meri Dukaan) — Android Studio Project & APK Build Guide

**ऐप का नाम (App Name):** Meri Dukaan (मेरी दुकान)  
**पैकेज आईडी (Package ID):** `com.meridukaan.app`  
**वास्तुशिल्प:** Android Native WebView (Capacitor) + React 19 + Tailwind CSS + 100% Offline Storage (IndexedDB/Cache)

---

## 📱 Windows कंप्यूटर पर 1-क्लिक में APK कैसे बनाएँ:

### तरीका 1: Android Studio के जरिए (सबसे सरल और अनुशंसित)
1. **Android Studio** खोलें (डाउनलोड लिंक: [developer.android.com/studio](https://developer.android.com/studio)).
2. **"Open"** पर क्लिक करें और इस अनज़िप किए गए `android` फोल्डर को चुनें।
3. Android Studio को पहली बार Gradle Sync पूरा करने दें (1-2 मिनट लगेगा)।
4. ऊपर मेनू बार से:
   - **Build** ➜ **Build Bundle(s) / APK(s)** ➜ **Build APK(s)** पर क्लिक करें।
5. निर्माण पूरा होने पर नीचे दाईं ओर **"locate"** का लिंक आएगा।
6. आपका इंस्टॉल करने योग्य APK यहाँ तैयार मिलेगा:
   `android/app/build/outputs/apk/debug/app-debug.apk`
7. इस `app-debug.apk` को अपने Android मोबाइल फोन में भेजें (USB, WhatsApp या Google Drive से) और "Install" पर टैप करें!

---

### तरीका 2: Windows Command Prompt (बिना Android Studio खोले)
यदि आपके कंप्यूटर पर Java (JDK 17 या नया) स्थापित है:
1. इस फोल्डर में मौजूद `build-apk-windows.bat` फाइल पर डबल-क्लिक करें।
2. या फिर Command Prompt / PowerShell में चलाएँ:
   ```cmd
   gradlew.bat assembleDebug
   ```
3. APK तैयार होने के बाद सीधे `app\build\outputs\apk\debug\app-debug.apk` में मिल जाएगा।

---

### तरीका 3: Mac या Linux पर
```bash
./gradlew assembleDebug
```
APK पाथ: `app/build/outputs/apk/debug/app-debug.apk`

---

## 🔒 सुरक्षा और अनुमतियाँ (Permissions)
- **कैमरा अनुमति (CAMERA):** बिलिंग स्क्रीन पर बारकोड और QR कोड तेजी से स्कैन करने के लिए।
- **इंटरनेट अनुमति (INTERNET):** वैकल्पिक फीचर अपडेट और बैकअप सिंक के लिए (ऐप 100% बिना इंटरनेट के भी काम करता है)।
- **स्टोरेज (STORAGE):** रिपोर्ट्स का CSV और डेटा बैकअप JSON डाउनलोड करने के लिए।

---

## 📦 ऐप की मुख्य विशेषताएँ
1. **ऑफलाइन बिलिंग:** बिना इंटरनेट सामान जोड़ें, मात्रा बदलें, छूट और GST गणना।
2. **बारकोड स्कैनर:** मोबाइल कैमरे से बारकोड स्कैन करके कार्ट में आइटम जोड़ें।
3. **थर्मल रसीद प्रिंटिंग:** 58mm / 80mm थर्मल प्रिंटर और A4 इनवॉइस प्रिंटिंग।
4. **स्टॉक प्रबंधन:** कम स्टॉक अलर्ट, इन-स्टॉक/आउट-ऑफ़-स्टॉक स्थिति।
5. **ग्राहक उधारी खाता:** ग्राहक उधारी, भुगतान इतिहास और 1-क्लिक WhatsApp तगादा।
6. **खर्च और रिपोर्ट:** दैनिक खर्च, सकल लाभ और वित्तीय विश्लेषण।
