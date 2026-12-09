# Building the APK

You need the Android SDK to compile the APK. This project does not include a pre-built APK.

## Option 1: Android Studio (recommended)

1. Install [Android Studio](https://developer.android.com/studio) — includes the SDK and Gradle.
2. Open Android Studio → **Open an existing Android Studio project**.
3. Select the `softphone/android` folder.
4. Wait for Gradle sync to finish.
5. **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
6. The APK will be at:
   ```
   softphone/android/app/build/outputs/apk/debug/app-debug.apk
   ```
7. Copy that APK to your phone and install it.

## Option 2: Command-line SDK tools

```bash
cd /home/x0b1010/asterisk/softphone/android
export ANDROID_HOME=$HOME/Android/Sdk
./gradlew assembleDebug
```

Result: `app/build/outputs/apk/debug/app-debug.apk`

## Option 3: No SDK on your computer (no-code builder)

Use MIT App Inventor, Thunkable, or Kodular:
1. Create a project, add a **WebView** component.
2. Point it at your hosted `www/index.html` or bundle the `www/` files.
3. Build the APK through their website — they compile it for you.

## What the APK contains

The Java `MainActivity` is a thin WebView wrapper. It:
- Enables JavaScript, WebRTC audio, and microphone permissions
- Loads `www/index.html` from `assets/`
- Grants WebRTC permission requests automatically
- Keeps the screen on while the app is open

All SIP calling logic lives in `www/js/app.js` using SIP.js, so you never touch native SIP code.
