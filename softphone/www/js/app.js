/* ============================================================
   Asterisk Softphone — WebRTC SIP client using SIP.js (0.18.x)
   Features: register, call, answer, hangup, mute, hold, DTMF, debug log
   ============================================================ */

(function () {
    'use strict';

    // ---------------- Debug logging ----------------
    let debugEnabled = typeof SOFTPHONE_CONFIG !== 'undefined' && SOFTPHONE_CONFIG.debug === true;

    function debug(msg, type) {
        if (!debugEnabled && type !== 'err') return;
        const line = document.createElement('div');
        line.className = 'debug-entry ' + (type || 'info');
        const ts = new Date().toLocaleTimeString();
        line.textContent = '[' + ts + '] ' + msg;
        const content = document.getElementById('debug-content');
        if (content) {
            content.appendChild(line);
            content.scrollTop = content.scrollHeight;
        }
        try { console.log('[Softphone]', msg); } catch (e) {}
    }

    function toggleDebug() {
        const panel = document.getElementById('debug-panel');
        const content = document.getElementById('debug-content');
        const toggle = document.getElementById('debug-toggle');
        if (panel.classList.contains('hidden')) {
            panel.classList.remove('hidden');
            toggle.textContent = '▸';
        } else {
            panel.classList.add('hidden');
            toggle.textContent = '▾';
        }
    }

    // ---------------- DOM elements ----------------
    const loginScreen = document.getElementById('login-screen');
    const dialerScreen = document.getElementById('dialer-screen');

    const wsServerInput   = document.getElementById('ws-server');
    const extInput        = document.getElementById('ext-input');
    const passwordInput   = document.getElementById('password-input');
    const displayNameInput= document.getElementById('display-name');
    const transportSelect = document.getElementById('transport-select');
    const btnConnect      = document.getElementById('btn-connect');
    const btnLoadConfig   = document.getElementById('btn-load-config');
    const connectStatus   = document.getElementById('connect-status');

    const regStatusIndicator = document.getElementById('reg-status-indicator');
    const regStatusText      = document.getElementById('reg-status-text');
    const userDisplay        = document.getElementById('user-display');

    const displayEl      = document.getElementById('display');
    const callHistoryEl  = document.getElementById('call-history');

    const callCard       = document.getElementById('call-card');
    const callDirection  = document.getElementById('call-direction');
    const callPeer       = document.getElementById('call-peer');
    const callState      = document.getElementById('call-state');
    const callDuration   = document.getElementById('call-duration');

    const btnMute   = document.getElementById('btn-mute');
    const btnHold   = document.getElementById('btn-hold');
    const btnSpk    = document.getElementById('btn-speaker');
    const btnHangup = document.getElementById('btn-hangup');

    const incomingBanner  = document.getElementById('incoming-banner');
    const incomingFrom    = document.getElementById('incoming-from');
    const btnAnswer       = document.getElementById('btn-answer');
    const btnReject       = document.getElementById('btn-reject');

    const btnCall       = document.getElementById('btn-call');
    const btnDelete     = document.getElementById('btn-delete');
    const btnSettings   = document.getElementById('btn-settings');
    const btnDisconnect = document.getElementById('btn-disconnect');
    const btnDisconnectTop = document.getElementById('btn-disconnect-top');

    const remoteAudio = document.getElementById('remote-audio');
    const localAudio  = document.getElementById('local-audio');

    // ---------------- State ----------------
    let ua = null;                 // SIP.UserAgent
    let session = null;            // current call session
    let isMuted = false;
    let isOnHold = false;
    let isSpeakerOn = false;
    let callStartTime = 0;
    let durationTimer = null;
    let callHistory = [];
    let isRegistered = false;

    // ---------------- Helpers ----------------
    function setRegStatus(text, kind) {
        regStatusText.textContent = text;
        regStatusIndicator.className = 'status-indicator';
        if (kind === 'ok')   regStatusIndicator.classList.add('reg-ok');
        if (kind === 'err')  regStatusIndicator.classList.add('reg-err');
        if (kind === 'wait') regStatusIndicator.classList.add('reg-wait');
        debug(text, kind === 'err' ? 'err' : (kind === 'ok' ? 'ok' : 'info'));
    }

    function setConnectStatus(text, kind) {
        connectStatus.textContent = text;
        connectStatus.className = 'status ' + (kind || 'info');
        debug(text, kind === 'err' ? 'err' : 'info');
    }

    function showScreen(name) {
        loginScreen.classList.remove('active');
        dialerScreen.classList.remove('active');
        if (name === 'login')  loginScreen.classList.add('active');
        if (name === 'dialer') dialerScreen.classList.add('active');
    }

    function setDigit(d) {
        if (displayEl.textContent.length < 32) {
            displayEl.textContent += d;
        }
    }

    function addHistory(number, type, durationSec) {
        const now = new Date();
        const item = { number: number || 'Unknown', type: type || 'unknown', time: now, duration: durationSec || 0 };
        callHistory.unshift(item);
        if (callHistory.length > 50) callHistory.pop();
        renderHistory();
    }

    function renderHistory() {
        callHistoryEl.innerHTML = '';
        if (callHistory.length === 0) {
            callHistoryEl.innerHTML = '<div class="history-empty">No recent calls</div>';
            return;
        }
        callHistory.forEach(function (c) {
            const div = document.createElement('div');
            div.className = 'history-item';
            const typeLabel = c.type === 'incoming' ? 'Incoming' : (c.type === 'outgoing' ? 'Outgoing' : 'Missed');
            const typeColor = c.type === 'incoming' ? '#22c55e' : (c.type === 'outgoing' ? '#6366f1' : '#ef4444');
            const t = c.time;
            const timeStr = t.getHours().toString().padStart(2,'0') + ':' +
                            t.getMinutes().toString().padStart(2,'0');
            let durStr = '';
            if ((c.type === 'outgoing' || c.type === 'incoming') && c.duration > 0) {
                const m = Math.floor(c.duration / 60);
                const s = c.duration % 60;
                durStr = ' · ' + m.toString().padStart(2,'0') + ':' + s.toString().padStart(2,'0');
            }
            div.innerHTML =
                '<div class="history-info">' +
                '  <div class="history-number" style="color:' + typeColor + '">' + escapeHtml(c.number) + '</div>' +
                '  <div class="history-type">' + typeLabel + durStr + '</div>' +
                '</div>' +
                '<div class="history-time">' + timeStr + '</div>';
            callHistoryEl.appendChild(div);
        });
    }

    function escapeHtml(s) {
        return String(s).replace(/[&<>"']/g, function (c) {
            return ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":"&#39;" })[c];
        });
    }

    function formatDuration(sec) {
        const m = Math.floor(sec / 60);
        const s = sec % 60;
        return m.toString().padStart(2,'0') + ':' + s.toString().padStart(2,'0');
    }

    function startDurationTimer() {
        callStartTime = Date.now() / 1000;
        if (durationTimer) clearInterval(durationTimer);
        durationTimer = setInterval(function () {
            const elapsed = Math.floor(Date.now() / 1000 - callStartTime);
            callDuration.textContent = formatDuration(elapsed);
        }, 1000);
    }

    function stopDurationTimer() {
        if (durationTimer) {
            clearInterval(durationTimer);
            durationTimer = null;
        }
    }

    // ---------------- Call UI ----------------
    function showCallCard(show) {
        callCard.classList.toggle('hidden', !show);
    }

    function updateCallUI(direction, peer, state) {
        callDirection.textContent = direction || '';
        callPeer.textContent = peer || '';
        callState.textContent = state || '';
    }

    function endCallUI() {
        session = null;
        showCallCard(false);
        incomingBanner.classList.add('hidden');
        stopDurationTimer();
        btnMute.textContent = '🔇 Mute';
        btnHold.textContent = '⏸ Hold';
        btnSpk.textContent = '🔊 Speaker';
        isMuted = false;
        isOnHold = false;
        isSpeakerOn = false;
    }

    // ---------------- SIP URI helpers ----------------
    function parseWsHost(wsUrl) {
        // Extract hostname from wss://host:port/path or ws://host:port/path
        try {
            return new URL(wsUrl).hostname;
        } catch (e) {
            // Fallback manual parse
            return wsUrl.replace(/^wss?:\/\//, '').split('/')[0].split(':')[0];
        }
    }

    function buildSipUri(username, wsUrl) {
        const host = parseWsHost(wsUrl);
        return 'sip:' + username + '@' + host;
    }

    // ---------------- SIP.js initialization ----------------
    function connect() {
        const wsServer = wsServerInput.value.trim();
        const username = extInput.value.trim();
        const password = passwordInput.value.trim();
        const displayName = displayNameInput.value.trim() || username;

        if (!wsServer) {
            setConnectStatus('Please enter the Asterisk WebSocket server URL.', 'err');
            return;
        }
        if (!username) {
            setConnectStatus('Please enter an extension.', 'err');
            return;
        }
        if (!password) {
            setConnectStatus('Please enter a password.', 'err');
            return;
        }

        btnConnect.disabled = true;
        btnConnect.textContent = 'Connecting...';
        setConnectStatus('Initialising SIP client...', 'info');
        setRegStatus('Connecting...', 'wait');

        debug('WS Server: ' + wsServer);
        debug('Username: ' + username);
        debug('SIP URI: ' + buildSipUri(username, wsServer));

        const sockets = [wsServer];

        const config = {
            uri: buildSipUri(username, wsServer),
            displayName: displayName,
            authorizationUser: username,
            password: password,
            wsServers: sockets,
            register: true,
            traceSip: true,
            media: {
                constraints: { audio: true, video: false }
            },
            rtcConfiguration: {
                iceServers: SOFTPHONE_CONFIG.stunServers.map(function (s) { return { urls: s }; })
            },
            // Connection recovery
            connectionRecovery: true,
            connectionRecoveryMinInterval: 2,
            connectionRecoveryMaxInterval: 30
        };

        debug('SIP config created: ' + JSON.stringify({ uri: config.uri, wsServers: config.wsServers }));

        try {
            if (typeof SIP === 'undefined') {
                throw new Error('SIP.js library not loaded. Check internet connection for CDN.');
            }

            ua = new SIP.Web.Simple(config);

            // ---------- Event handlers ----------
            ua.on('connected', function () {
                debug('SIP: connected to WebSocket server');
                setConnectStatus('Connected to Asterisk WebSocket.', 'info');
                setRegStatus('Registering...', 'wait');
            });

            ua.on('disconnected', function () {
                debug('SIP: disconnected from WebSocket', 'err');
                setConnectStatus('Disconnected from server.', 'err');
                setRegStatus('Disconnected', 'err');
                isRegistered = false;
            });

            ua.on('registered', function () {
                isRegistered = true;
                debug('SIP: registered successfully as ' + username);
                setConnectStatus('Registered as ' + username, 'ok');
                setRegStatus('Registered', 'ok');
                userDisplay.textContent = username;
                showScreen('dialer');
                btnConnect.disabled = false;
                btnConnect.textContent = 'Connect & Register';
            });

            ua.on('unregistered', function () {
                isRegistered = false;
                debug('SIP: unregistered', 'err');
                setRegStatus('Unregistered', 'err');
                setConnectStatus('Unregistered from server.', 'err');
            });

            ua.on('registrationFailed', function (response) {
                isRegistered = false;
                var code = response && response.status_code ? response.status_code : 'unknown';
                var cause = response && response.cause ? response.cause : '';
                debug('SIP: registration failed (' + code + ') ' + cause, 'err');
                setConnectStatus('Registration failed: ' + code + ' ' + cause, 'err');
                setRegStatus('Registration failed', 'err');
                btnConnect.disabled = false;
                btnConnect.textContent = 'Connect & Register';
            });

            ua.on('invite', function (incomingSession) {
                // Incoming call
                debug('SIP: incoming call from ' + (incomingSession.remoteIdentity.uri.user || 'Unknown'));
                session = incomingSession;

                var remoteName = incomingSession.remoteIdentity.displayName ||
                                 incomingSession.remoteIdentity.uri.user ||
                                 'Unknown';
                incomingFrom.textContent = remoteName;
                updateCallUI('Incoming', remoteName, 'Ringing...');
                incomingBanner.classList.remove('hidden');

                // Optional ringback via local audio (best effort)
                try { localAudio.play().catch(function(){}); } catch (e) {}

                incomingSession.on('accepted', function () {
                    debug('SIP: incoming call accepted');
                    incomingBanner.classList.add('hidden');
                    showCallCard(true);
                    updateCallUI('Incoming', remoteName, 'Connected');
                    startDurationTimer();
                    try { localAudio.pause(); localAudio.currentTime = 0; } catch (e) {}
                    attachMedia(incomingSession);
                    addHistory(remoteName, 'incoming', 0);
                });

                incomingSession.on('progress', function () {
                    debug('SIP: incoming call progress');
                    updateCallUI('Incoming', remoteName, 'Ringing...');
                });

                incomingSession.on('terminated', function () {
                    debug('SIP: incoming session terminated');
                    incomingBanner.classList.add('hidden');
                    endCallUI();
                    addHistory(remoteName, 'missed', 0);
                });

                incomingSession.on('failed', function () {
                    debug('SIP: incoming session failed', 'err');
                    incomingBanner.classList.add('hidden');
                    endCallUI();
                    addHistory(remoteName, 'missed', 0);
                });
            });

            ua.on('message', function () { /* not used */ });

        } catch (err) {
            debug('SIP: error — ' + err.message, 'err');
            setConnectStatus('Error: ' + err.message, 'err');
            setRegStatus('Error', 'err');
            btnConnect.disabled = false;
            btnConnect.textContent = 'Connect & Register';
            console.error(err);
        }
    }

    function disconnect() {
        debug('User requested disconnect');
        if (session) {
            try { session.terminate(); } catch (e) {}
            session = null;
        }
        if (ua) {
            try { ua.stop(); } catch (e) {}
            ua = null;
        }
        endCallUI();
        isRegistered = false;
        setRegStatus('Disconnected', 'err');
        regStatusText.textContent = 'Disconnected';
        userDisplay.textContent = 'User';
        showScreen('login');
        setConnectStatus('');
        btnConnect.disabled = false;
        btnConnect.textContent = 'Connect & Register';
        remoteAudio.srcObject = null;
        localAudio.srcObject = null;
    }

    // ---------------- Media attachment ----------------
    function attachMedia(sipSession) {
        if (!sipSession) return;
        var sdh = sipSession.sessionDescriptionHandler;
        if (!sdh || !sdh.peerConnection) {
            debug('No sessionDescriptionHandler/peerConnection available', 'warn');
            return;
        }
        var pc = sdh.peerConnection;
        debug('Attaching media streams');

        pc.ontrack = function (event) {
            debug('ontrack: ' + event.track.kind);
            if (event.track.kind === 'audio') {
                remoteAudio.srcObject = event.streams[0];
                try { remoteAudio.play(); } catch (e) { debug('remote audio play error: ' + e.message, 'err'); }
            }
        };

        // Fallback for older browsers using addstream
        if (pc.addEventListener) {
            // ontrack covers modern browsers; addstream handled implicitly
        }
    }

    // ---------------- Call actions ----------------
    function makeCall() {
        var number = displayEl.textContent.trim();
        if (!number) {
            setConnectStatus('Enter a number to call.', 'err');
            return;
        }
        if (!ua || !isRegistered) {
            setConnectStatus('Not registered. Please connect first.', 'err');
            return;
        }
        if (session) {
            setConnectStatus('Already on a call.', 'err');
            return;
        }

        var targetUri = 'sip:' + number + '@' + parseWsHost(wsServerInput.value);
        debug('Inviting: ' + targetUri);

        try {
            session = ua.invite(targetUri, {
                media: { constraints: { audio: true, video: false } },
                rtcConstraints: { optional: [{ googDscp: true }] }
            });

            updateCallUI('Outgoing', number, 'Calling...');
            showCallCard(true);
            startDurationTimer();

            session.on('accepted', function () {
                debug('Call accepted by ' + number);
                updateCallUI('Outgoing', number, 'Connected');
                attachMedia(session);
                addHistory(number, 'outgoing', 0);
            });

            session.on('progress', function () {
                debug('Call progress (ringing)');
                updateCallUI('Outgoing', number, 'Ringing...');
            });

            session.on('terminated', function () {
                debug('Outgoing session terminated');
                endCallUI();
                addHistory(number, 'missed', 0);
            });

            session.on('failed', function (response) {
                debug('Call failed: ' + (response && response.status_code ? response.status_code : 'unknown'), 'err');
                updateCallUI('Outgoing', number, 'Call failed');
                setTimeout(endCallUI, 1500);
                addHistory(number, 'missed', 0);
            });
        } catch (err) {
            debug('Invite error: ' + err.message, 'err');
            updateCallUI('Outgoing', number, 'Call failed');
            setTimeout(endCallUI, 1500);
        }
    }

    function hangup() {
        if (!session) return;
        debug('Hanging up call');
        try { session.terminate(); } catch (e) {}
        endCallUI();
        var n = callPeer.textContent;
        if (n) addHistory(n, 'missed', 0);
    }

    function answer() {
        if (!session) return;
        debug('Answering incoming call');
        try {
            session.accept({
                media: { constraints: { audio: true, video: false } }
            });
        } catch (e) {
            debug('Accept error: ' + e.message, 'err');
        }
        incomingBanner.classList.add('hidden');
    }

    function reject() {
        if (!session) return;
        debug('Rejecting incoming call');
        try { session.reject(); } catch (e) {}
        incomingBanner.classList.add('hidden');
        endCallUI();
        addHistory(incomingFrom.textContent, 'missed', 0);
    }

    function toggleMute() {
        if (!session) return;
        isMuted = !isMuted;
        btnMute.textContent = isMuted ? '🔊 Unmute' : '🔇 Mute';
        debug('Microphone ' + (isMuted ? 'muted' : 'unmuted'));
        try {
            var sdh = session.sessionDescriptionHandler;
            if (sdh && sdh.peerConnection) {
                sdh.peerConnection.getSenders().forEach(function (sender) {
                    if (sender.track && sender.track.kind === 'audio') {
                        sender.track.enabled = !isMuted;
                    }
                });
            }
        } catch (e) { debug('Mute error: ' + e.message, 'err'); }
    }

    function toggleHold() {
        if (!session) return;
        isOnHold = !isOnHold;
        btnHold.textContent = isOnHold ? '▶ Unhold' : '⏸ Hold';
        debug('Call ' + (isOnHold ? 'held' : 'unheld'));
        try {
            var sdh = session.sessionDescriptionHandler;
            if (sdh && sdh.peerConnection) {
                sdh.peerConnection.getSenders().forEach(function (sender) {
                    if (sender.track && sender.track.kind === 'audio') {
                        sender.track.enabled = !isOnHold;
                    }
                });
            }
        } catch (e) { debug('Hold error: ' + e.message, 'err'); }
    }

    function toggleSpeaker() {
        isSpeakerOn = !isSpeakerOn;
        btnSpk.textContent = isSpeakerOn ? '🔈 Earpiece' : '🔊 Speaker';
        debug('Speaker ' + (isSpeakerOn ? 'on' : 'off'));
        try {
            if (remoteAudio.setSinkId) {
                remoteAudio.setSinkId(isSpeakerOn ? 'default' : 'none').catch(function(){});
            }
        } catch (e) {}
    }

    function sendDTMF(digit) {
        if (!session) return;
        debug('Sending DTMF: ' + digit);
        try {
            session.sendDTMF(digit);
        } catch (e) {
            debug('DTMF error: ' + e.message, 'err');
        }
    }

    // ---------------- Event listeners ----------------
    btnConnect.addEventListener('click', connect);

    btnLoadConfig.addEventListener('click', function () {
        if (typeof SOFTPHONE_CONFIG !== 'undefined') {
            wsServerInput.value = SOFTPHONE_CONFIG.wsServer || '';
            extInput.value = SOFTPHONE_CONFIG.extension || '';
            passwordInput.value = SOFTPHONE_CONFIG.password || '';
            displayNameInput.value = SOFTPHONE_CONFIG.displayName || '';
            transportSelect.value = SOFTPHONE_CONFIG.transport || 'WS';
            setConnectStatus('Config values loaded from config.js', 'info');
        }
    });

    btnDisconnect.addEventListener('click', disconnect);
    btnDisconnectTop.addEventListener('click', disconnect);

    btnCall.addEventListener('click', makeCall);

    btnDelete.addEventListener('click', function () {
        displayEl.textContent = displayEl.textContent.slice(0, -1);
    });

    // Digit buttons
    document.querySelectorAll('.key-digit, .key-special').forEach(function (btn) {
        btn.addEventListener('click', function () {
            setDigit(this.getAttribute('data-digit'));
        });
    });

    // Call controls
    btnHangup.addEventListener('click', hangup);
    btnAnswer.addEventListener('click', answer);
    btnReject.addEventListener('click', reject);
    btnMute.addEventListener('click', toggleMute);
    btnHold.addEventListener('click', toggleHold);
    btnSpk.addEventListener('click', toggleSpeaker);

    // DTMF buttons during call
    document.querySelectorAll('.dtmf-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
            sendDTMF(this.getAttribute('data-digit'));
        });
    });

    btnSettings.addEventListener('click', function () {
        showScreen('login');
    });

    // Initialize
    showScreen('login');
    setRegStatus('Not connected', 'err');

    // Load config values into inputs on startup if available
    if (typeof SOFTPHONE_CONFIG !== 'undefined') {
        wsServerInput.value = SOFTPHONE_CONFIG.wsServer || wsServerInput.value;
        extInput.value = SOFTPHONE_CONFIG.extension || extInput.value;
        passwordInput.value = SOFTPHONE_CONFIG.password || passwordInput.value;
        displayNameInput.value = SOFTPHONE_CONFIG.displayName || displayNameInput.value;
    }

})();
