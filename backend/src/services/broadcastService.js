/**
 * Broadcast Service
 * Manages Voice Broadcasting campaigns - connects to FreeSWITCH ESL to initiate calls
 * For production: replace simulateCall() with actual FreeSWITCH originate commands
 */
const db = require('../config/database');

const activeCampaigns = new Map(); // campaignId -> { timer, running }

async function startCampaign(campaignId, companyId, io) {
  if (activeCampaigns.has(campaignId)) return;

  const state = { running: true, timer: null };
  activeCampaigns.set(campaignId, state);

  console.log(`[Broadcast] Campaign ${campaignId} started`);
  processCampaign(campaignId, companyId, io, state);
}

async function processCampaign(campaignId, companyId, io, state) {
  while (state.running) {
    try {
      const campaign = await db.query(
        'SELECT * FROM campaigns WHERE id=$1 AND status=$2',
        [campaignId, 'running']
      );
      if (!campaign.rows[0]) { state.running = false; break; }

      const cfg = campaign.rows[0];

      // Check stop time
      if (cfg.stop_time) {
        const now = new Date();
        const [h, m] = cfg.stop_time.split(':');
        const stopDate = new Date();
        stopDate.setHours(parseInt(h), parseInt(m), 0, 0);
        if (now >= stopDate) {
          await db.query("UPDATE campaigns SET status='stopped', stopped_at=NOW() WHERE id=$1", [campaignId]);
          state.running = false;
          io.to(`company:${companyId}`).emit('campaign:stopped', { campaignId, reason: 'stop_time_reached' });
          break;
        }
      }

      // Get pending contacts (slot_count contacts at a time)
      const pending = await db.query(
        "SELECT * FROM campaign_contacts WHERE campaign_id=$1 AND status='pending' LIMIT $2",
        [campaignId, cfg.slot_count || 1]
      );

      if (!pending.rows.length) {
        await db.query("UPDATE campaigns SET status='completed', stopped_at=NOW() WHERE id=$1", [campaignId]);
        state.running = false;
        io.to(`company:${companyId}`).emit('campaign:completed', { campaignId });
        break;
      }

      // Mark as dialing
      for (const contact of pending.rows) {
        await db.query(
          "UPDATE campaign_contacts SET status='dialing', dialed_at=NOW() WHERE id=$1",
          [contact.id]
        );

        // Emit real-time update to frontend
        io.to(`company:${companyId}`).emit('campaign:contact_update', {
          campaignId,
          contactId: contact.id,
          status: 'dialing',
          number: contact.number
        });

        // PRODUCTION: Replace this with actual FreeSWITCH ESL originate command
        // Example: esl.bgapi(`originate {origination_caller_id_number=${cfg.did_number}}sofia/gateway/tata/${contact.number} &playback(${cfg.audio_file})`);
        simulateCall(contact, campaignId, companyId, io, cfg);
      }

      // Delay between batches
      await sleep((cfg.delay_seconds || 1) * 1000);

    } catch (err) {
      console.error('[Broadcast] Error:', err.message);
      await sleep(2000);
    }
  }
  activeCampaigns.delete(campaignId);
}

async function simulateCall(contact, campaignId, companyId, io, cfg) {
  // Simulate call outcome for demo purposes
  // In production, this is replaced by FreeSWITCH ESL callbacks
  const delay = 3000 + Math.random() * 5000;
  const outcomes = ['answered', 'no_answer', 'busy', 'failed'];
  const weights = [0.35, 0.45, 0.10, 0.10];

  setTimeout(async () => {
    const rand = Math.random();
    let cum = 0;
    let outcome = 'no_answer';
    for (let i = 0; i < outcomes.length; i++) {
      cum += weights[i];
      if (rand < cum) { outcome = outcomes[i]; break; }
    }

    const duration = outcome === 'answered' ? Math.floor(Math.random() * 60 + 5) : 0;

    await db.query(
      'UPDATE campaign_contacts SET status=$1, call_duration=$2 WHERE id=$3',
      [outcome, duration, contact.id]
    );

    const counterField = outcome === 'answered' ? 'answered_count' : outcome === 'no_answer' ? 'no_answer_count' : outcome === 'busy' ? 'busy_count' : 'failed_count';
    await db.query(`UPDATE campaigns SET dialed_count = dialed_count + 1, ${counterField} = ${counterField} + 1 WHERE id=$1`, [campaignId]);

    // Log call
    const { v4: uuidv4 } = require('uuid');
    const callStart = new Date(Date.now() - duration * 1000);
    await db.query(
      `INSERT INTO call_logs (id, company_id, campaign_id, mode, caller_number, called_number, duration, hangup_cause, call_start, call_end)
       VALUES ($1,$2,$3,'outbound',$4,$5,$6,$7,$8,NOW())`,
      [uuidv4(), companyId, campaignId, cfg.did_number || 'UNKNOWN', contact.number, duration, outcome.toUpperCase(), callStart]
    );

    io.to(`company:${companyId}`).emit('campaign:contact_update', {
      campaignId, contactId: contact.id, status: outcome, duration, number: contact.number, name: contact.name
    });
  }, delay);
}

function stopCampaign(campaignId) {
  const state = activeCampaigns.get(campaignId);
  if (state) {
    state.running = false;
    activeCampaigns.delete(campaignId);
    console.log(`[Broadcast] Campaign ${campaignId} stopped`);
  }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

module.exports = { startCampaign, stopCampaign };
