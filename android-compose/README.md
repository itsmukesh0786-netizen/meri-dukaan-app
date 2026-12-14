# मेरी दुकान (Meri Dukaan) — Native Android (Kotlin + Jetpack Compose)

मेरी दुकान छोटे व मध्यम दुकानदारों के लिए एक संपूर्ण, 100% ऑफलाइन POS (Point of Sale), बिलिंग, स्टॉक और उधार खाता ऐप है।

---

## 🛠 मुख्य तकनीक (Tech Stack)
- **भाषा (Language):** Kotlin
- **UI फ्रेमवर्क:** Jetpack Compose (Material 3)
- **स्थानीय डेटाबेस:** Android Room Database (SQLite)
- **सुरक्षा:** SHA-256 PIN एन्क्रिप्शन व भूमिका-आधारित पहुँच (Role-Based Access Control)
- **वास्तुशिल्प:** MVVM (Model-View-ViewModel) + Coroutines Flow
- **इंटरनेट आवश्यकता:** शून्य (100% Offline-First)

---

## 🚀 APK कैसे बनाएँ और फोन में इंस्टॉल करें (Step-by-Step Guide)

### तरीका 1: Android Studio के जरिए (Recommended)
1. **Android Studio** खोलें (Hedgehog या नया संस्करण)।
2. **Open** पर क्लिक करें और इस प्रोजेक्ट के `android/` फोल्डर को चुनें।
3. Gradle Sync पूरा होने दें।
4. ऊपर मेनू बार से:
   - **Build** ➜ **Build Bundle(s) / APK(s)** ➜ **Build APK(s)** चुनें।
5. कुछ ही सेकंड में `app-debug.apk` तैयार हो जाएगा।
   - फाइल पाथ: `android/app/build/outputs/apk/debug/app-debug.apk`
6. इस APK को अपने फोन में भेजें (WhatsApp, Drive या USB केबल द्वारा) और "Install" पर टैप करें।

### तरीका 2: Terminal / Command Line के जरिए
यदि आपके पास Gradle व Android SDK स्थापित है:
```bash
cd android
./gradlew assembleDebug
```
बिल्ड होने के बाद APK यहाँ मिलेगा:
`android/app/build/outputs/apk/debug/app-debug.apk`

अपने कनेक्टेड फोन पर सीधे इंस्टॉल करने के लिए:
```bash
adb install -r app/build/outputs/apk/debug/app-debug.apk
```

---

## 📋 मुख्य फीचर्स
1. **डैशबोर्ड:** आज की कुल बिक्री, अनुमानित मुनाफा, कुल बकाया उधार और कम-स्टॉक अलर्ट।
2. **बिलिंग काउंटर:** आसान सामान चयन, मात्रा (+/-), नकद छूट, नकद/UPI/कार्ड/उधार भुगतान और थर्मल रसीद प्रिंट।
3. **स्टॉक इन्वेंटरी:** SKU, खरीद मूल्य, बिक्री मूल्य, स्टॉक मात्रा, कम स्टॉक सीमा और मार्जिन प्रतिशत।
4. **ग्राहक खाता (Khata):** उधारी बही, भुगतान जमा प्रविष्टि, लेन-देन इतिहास और WhatsApp तगादा संदेश।
5. **खर्च खाता:** किराया, बिजली, परिवहन, पैकिंग, वेतन, मरम्मत और अन्य खर्च।
6. **रिपोर्ट्स:** तारीख अनुसार बिक्री, सकल मुनाफा, खर्च व शुद्ध परिणाम। Excel (CSV) एक्सपोर्ट।
7. **डेटा बैकअप:** कभी भी एक क्लिक में JSON बैकअप लें और नए फोन में रीस्टोर करें।
