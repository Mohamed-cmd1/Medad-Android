# مِداد (Medad) — Android

مشروع Android يغلّف واجهة صفحة Medad الأصلية داخل Capacitor WebView حتى تبقى الشاشات والتصميم وسير العمل كما في الموقع. الملفات الأصلية لـ React/Vite موجودة في `src/`، ومشروع Android الجاهز في `android/`.

## تشغيله في Android Studio

1. افتح `android/` في Android Studio.
2. انتظر مزامنة Gradle.
3. اختر جهاز Android واضغط **Run**.

يتطلب Capacitor Android Studio وAndroid SDK. يطلب التطبيق إذن الكاميرا عند بدء المسح فقط. اختيار الصور وملفات PDF يتم من منتقي ملفات Android.

## تحديث واجهة التطبيق

من جذر المشروع شغّل:

```sh
npm ci
npm run android:sync
```

## إنشاء APK

يوجد workflow في `.github/workflows/android-apk.yml`. بعد رفع المشروع إلى GitHub، افتح **Actions → Build Android APK**. نزّل `wamda-android-debug-apk` من تشغيل ناجح.

أو من جذر المشروع، بعد تثبيت Android Studio وSDK:

```sh
npm ci
npm run android:sync
cd android
./gradlew assembleDebug
```

مكان APK التجريبي: `android/app/build/outputs/apk/debug/app-debug.apk`.

تُبنى نسخة الويب على Android `localhost`، لذا لا تحتاج إلى استضافة الموقع أو اتصال إنترنت أثناء الاستخدام. الميزات الحالية وتخزين المستندات المحلي تبقى ضمن التطبيق.
