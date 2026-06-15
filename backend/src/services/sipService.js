/**
 * FreeSWITCH ESL (Event Socket Library) Service
 * 
 * PRODUCTION SETUP:
 * 1. Install: npm install modesl
 * 2. Configure FreeSWITCH event_socket.conf.xml
 * 3. Uncomment the code below and replace the stubs
 * 
 * FreeSWITCH config at: /etc/freeswitch/autoload_configs/event_socket.conf.xml
 * <configuration name="event_socket.conf" description="Socket Client">
 *   <settings>
 *     <param name="nat-map" value="false"/>
 *     <param name="listen-ip" value="127.0.0.1"/>
 *     <param name="listen-port" value="8021"/>
 *     <param name="password" value="ClueCon"/>
 *   </settings>
 * </configuration>
 */

// const esl = require('modesl');
// let eslClient = null;

class SipService {
  constructor() {
    this.connected = false;
    this.activeCalls = new Map();
  }

  async connect() {
    // PRODUCTION:
    // eslClient = new esl.Connection(
    //   process.env.FREESWITCH_HOST,
    //   parseInt(process.env.FREESWITCH_PORT),
    //   process.env.FREESWITCH_PASSWORD,
    //   () => {
    //     this.connected = true;
    //     console.log('✅ FreeSWITCH ESL connected');
    //     eslClient.subscribe(['CHANNEL_CREATE', 'CHANNEL_ANSWER', 'CHANNEL_HANGUP', 'CHANNEL_BRIDGE', 'DTMF']);
    //     eslClient.on('esl::event::CHANNEL_HANGUP::**', this.onHangup.bind(this));
    //   }
    // );
    console.log('[SipService] Running in simulation mode. Configure FreeSWITCH for production.');
  }

  /**
   * Originate an outbound call via FreeSWITCH
   * @param {string} destination - Phone number to call
   * @param {string} callerIdNumber - Caller ID
   * @param {string} application - FS application (playback, bridge, etc.)
   * @param {string} applicationData - Application arguments
   */
  async originateCall(destination, callerIdNumber, application = 'bridge', applicationData = 'user/1001') {
    // PRODUCTION:
    // const cmd = `originate {origination_caller_id_number=${callerIdNumber},call_timeout=30}sofia/gateway/tata/${destination} &${application}(${applicationData})`;
    // return new Promise((resolve, reject) => {
    //   eslClient.bgapi(cmd, (res) => {
    //     const callId = res.getBody().trim().replace('+OK ', '');
    //     this.activeCalls.set(callId, { destination, startTime: Date.now() });
    //     resolve(callId);
    //   });
    // });

    console.log(`[SipService] Simulated call to ${destination}`);
    return `simulated-${Date.now()}`;
  }

  async hangupCall(callId) {
    // PRODUCTION: eslClient.api(`uuid_kill ${callId}`);
    console.log(`[SipService] Simulated hangup for ${callId}`);
  }

  async holdCall(callId) {
    // PRODUCTION: eslClient.api(`uuid_hold ${callId}`);
  }

  async transferCall(callId, destination) {
    // PRODUCTION: eslClient.api(`uuid_transfer ${callId} ${destination} XML default`);
  }

  async getActiveCalls() {
    // PRODUCTION:
    // return new Promise((resolve) => {
    //   eslClient.api('show channels as json', (res) => {
    //     resolve(JSON.parse(res.getBody()));
    //   });
    // });
    return { channels: [] };
  }

  onHangup(event) {
    const callId = event.getHeader('Unique-ID');
    const cause = event.getHeader('Hangup-Cause');
    const duration = event.getHeader('billsec') || 0;
    this.activeCalls.delete(callId);
    console.log(`[FreeSWITCH] Call ${callId} hung up: ${cause} (${duration}s)`);
  }
}

const sipService = new SipService();
module.exports = sipService;
