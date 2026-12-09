# Asterisk Softphone (WebView APK)

A complete WebRTC SIP softphone that connects to your Asterisk PBX over WebSocket.
It runs inside an Android WebView, and the same web code also works directly in any browser.

## Project layout

```
softphone/
├── www/                 # Web softphone (runs in browser or Android WebView)
│   ├── index.html       # UI: login, dial pad, call screen, history, debug log
│   ├── css/style.css    # Mobile-friendly dark theme
│   ├── js/config.js     # EDIT THIS — your Asterisk WebSocket URL, extension, password
│   └── js/app.js        # SIP.js client: register, call, answer, mute, hold, DTMF
├── android/             # Android WebView wrapper (Java)
│   ├── app/src/main/java/com/softphone/MainActivity.java
│   ├── app/src/main/res/layout/activity_main.xml
│   ├── app/src/main/AndroidManifest.xml
│   ├── app/build.gradle
│   ├── build.gradle
│   └── settings.gradle
├── BUILD-INSTRUCTIONS.md
└── README.md
```

## Step 1 — Configure your Asterisk details (REQUIRED)

Edit `softphone/www/js/config.js` and set:

```js
const SOFTPHONE_CONFIG = {
    wsServer: "wss://YOUR_ASTERISK_IP:8089/ws",   // your PJSIP WebSocket transport
    extension: "1001",                              // your SIP extension
    password: "secret",                             // SIP secret from pjsip.conf
    displayName: "Softphone",
    transport: "WS",
    stunServers: ["stun:stun.l.google.com:19302"],
    debug: true                                     // set false to hide debug panel
};
```

These values are pre-filled into the login screen, but you can still edit them at runtime.

## Step 2 — Asterisk PJSIP configuration

Your Asterisk must have `res_pjsip_websocket.so` loaded and a WebSocket transport. Example `/etc/asterisk/pjsip.conf`:

```ini
[transport-websocket]
type=transport
protocol=websocket
bind=0.0.0.0:8089

[1001](!)
type=endpoint
context=from-internal
disallow=all
allow=ulaw
allow=alaw
allow=opus
webrtc=yes
auth=1001-auth
aors=1001-aor

[1001-auth]
type=auth
auth_type=userpass
password=secret
username=1001

[1001-aor]
type=aor
max_contacts=1
```

Reload Asterisk: `pjsip reload` or `module res_pjsip_websocket.so reload`

Test WebSocket: `pjsip show transports`

## Step 3 — Test in browser (no SDK needed)

Open `softphone/www/index.html` in Chrome/Firefox/Edge:
1. Click "Load saved config values" (or enter your details manually).
2. Click **Connect & Register**.
3. You should see "Registered" and the dialer screen appears.
4. Dial an extension and press **Call**.

The debug panel (bottom, collapsible) shows SIP registration and call events.

## Step 4 — Build the APK

An APK requires the Android SDK. See `BUILD-INSTRUCTIONS.md`.

Quick summary with Android Studio:
1. Open `softphone/android` in Android Studio.
2. Build → Build Bundle(s) / APK(s) → Build APK(s).
3. APK output: `softphone/android/app/build/outputs/apk/debug/app-debug.apk`

## Step 5 — Install on your phone

1. Copy the `.apk` to your Android device.
2. Enable "Install unknown apps" for your file manager/browser.
3. Open the APK and install.
4. Launch the app, grant microphone permission.
5. Your pre-configured Asterisk details should already be filled in.

## Features

- Register with Asterisk (extension + password + WebSocket)
- Outbound calls via dial pad
- Answer / reject incoming calls
- Hang up, mute, hold, speakerphone toggle
- DTMF tones during an active call
- Call history with duration
- Debug log for troubleshooting registration/call issues

## Troubleshooting

| Problem | Likely cause / fix |
|---------|-------------------|
| Registration fails | Wrong WebSocket URL, port, extension, or password. Check Asterisk `pjsip show transports` and `pjsip show endpoints`. |
| No audio | Microphone permission not granted. Asterisk codecs must include ulaw/alaw/opus and `webrtc=yes`. |
| Calls fail one-way audio | NAT/firewall blocking RTP. Ensure STUN is configured and RTP ports (10000-20000 typically) are open. |
| WSS connection fails | Use a trusted TLS certificate on Asterisk. Android WebView rejects self-signed certs by default. |
| Debug panel empty | Set `debug: true` in `config.js`. |
