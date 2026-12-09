// ============================================================
// Softphone Configuration — EDIT THESE VALUES FOR YOUR ASTERISK
// ============================================================

const SOFTPHONE_CONFIG = {
    // Asterisk WebSocket URL (PJSIP WebSocket transport)
    // Example: "wss://pbx.example.com:8089/ws" or "ws://192.168.1.100:8089/ws"
    wsServer: "wss://192.168.1.100:8089/ws",

    // Default extension / username
    extension: "1001",

    // SIP password / secret
    password: "secret",

    // Display name shown on calls
    displayName: "Softphone",

    // Transport: "WS" (WebSocket) or "UDP" (note: Web client uses WebSocket)
    transport: "WS",

    // STUN servers for NAT traversal (helps calls work across networks)
    stunServers: [
        "stun:stun.l.google.com:19302",
        "stun:stun1.l.google.com:19302"
    ],

    // Enable debug logging to the on-screen console
    debug: true
};
