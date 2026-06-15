import JsSIP from 'jssip';

let ua = null;

function initialize() {
  if (ua) return ua;

  // ✅ Fallback WebSocket URL (empty env fix)
  const wsUrl =
    import.meta.env.VITE_SIP_WS_URL?.trim() ||
    'ws://13.126.118.174:5066';

  console.log('[callService] 🌐 WS URL:', wsUrl);

  const socket = new JsSIP.WebSocketInterface(wsUrl);

  const configuration = {
    sockets: [socket],
    uri: 'sip:1000@13.126.118.174',
    password: '1234',
    session_timers: false,
    register: true, // ✅ MUST for login
  };

  ua = new JsSIP.UA(configuration);

  // ✅ DEBUG EVENTS (very important)
  ua.on('connected', () => {
    console.log('✅ WebSocket Connected');
  });

  ua.on('disconnected', () => {
    console.log('❌ WebSocket Disconnected');
  });

  ua.on('registered', () => {
    console.log('✅ SIP Registered Successfully');
  });

  ua.on('registrationFailed', (e) => {
    console.log('❌ Registration Failed:', e);
  });

  ua.on('newRTCSession', (data) => {
    const session = data.session;

    if (session.direction === 'incoming') {
      console.log(
        '📞 Incoming call from:',
        session.remote_identity.uri.user
      );

      // 👉 auto answer (optional)
      session.answer({
        mediaConstraints: { audio: true, video: false },
      });
    }

    session.on('accepted', () => {
      console.log('✅ Call Connected');
    });

    session.on('ended', () => {
      console.log('❌ Call Ended');
    });

    session.on('failed', (e) => {
      console.log('⚠️ Call Failed:', e);
    });
  });

  ua.start();

  console.log('[callService] 🚀 UA Started');

  return ua;
}

function makeCall(number) {
  const userAgent = initialize();

  if (!userAgent) {
    console.error('[callService] ❌ UA not initialized');
    return null;
  }

  const target = `sip:${number}@13.126.118.174`;

  console.log('[callService] 📡 Calling:', target);

  const session = userAgent.call(target, {
    mediaConstraints: { audio: true, video: false },
  });

  return session;
}

export default {
  initialize,
  makeCall,
};