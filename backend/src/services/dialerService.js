/**
 * Auto-Dialer Service
 * Manages predictive/power dialer campaigns
 * For production: integrate with FreeSWITCH ESL (esl npm package)
 */
const db = require('../config/database');

const activeDialers = new Map();

function startDialer(campaignId, companyId, io) {
  if (activeDialers.has(campaignId)) return;
  const state = { running: true };
  activeDialers.set(campaignId, state);
  processDialer(campaignId, companyId, io, state);
}

async function processDialer(campaignId, companyId, io, state) {
  while (state.running) {
    try {
      const pending = await db.query(
        "SELECT * FROM campaign_contacts WHERE campaign_id=$1 AND status='pending' LIMIT 1",
        [campaignId]
      );
      if (!pending.rows[0]) {
        await db.query("UPDATE campaigns SET status='completed' WHERE id=$1", [campaignId]);
        state.running = false;
        io.to(`company:${companyId}`).emit('dialer:completed', { campaignId });
        break;
      }

      const contact = pending.rows[0];
      await db.query("UPDATE campaign_contacts SET status='dialing', dialed_at=NOW() WHERE id=$1", [contact.id]);

      io.to(`company:${companyId}`).emit('dialer:calling', {
        campaignId, contact: { id: contact.id, name: contact.name, number: contact.number }
      });

      // PRODUCTION: FreeSWITCH originate here
      // await eslClient.bgapi(`originate sofia/gateway/tata/${contact.number} &bridge(user/1001)`);
      await simulateDialerCall(contact, campaignId, companyId, io);
      await sleep(2000);
    } catch (err) {
      console.error('[Dialer] Error:', err.message);
      await sleep(3000);
    }
  }
  activeDialers.delete(campaignId);
}

async function simulateDialerCall(contact, campaignId, companyId, io) {
  return new Promise(resolve => {
    const delay = 4000 + Math.random() * 6000;
    setTimeout(async () => {
      const outcomes = ['answered', 'no_answer', 'busy'];
      const outcome = outcomes[Math.floor(Math.random() * outcomes.length)];
      const duration = outcome === 'answered' ? Math.floor(Math.random() * 120 + 10) : 0;

      await db.query(
        'UPDATE campaign_contacts SET status=$1, call_duration=$2 WHERE id=$3',
        [outcome, duration, contact.id]
      );

      io.to(`company:${companyId}`).emit('dialer:call_result', {
        campaignId, contactId: contact.id, outcome, duration, number: contact.number
      });
      resolve();
    }, delay);
  });
}

function stopDialer(campaignId) {
  const state = activeDialers.get(campaignId);
  if (state) { state.running = false; activeDialers.delete(campaignId); }
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

module.exports = { startDialer, stopDialer };
