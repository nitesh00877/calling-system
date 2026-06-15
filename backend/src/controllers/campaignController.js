const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const broadcastService = require('../services/broadcastService');

exports.getCampaigns = async (req, res) => {
  try {
    const { type, status, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    let query = `SELECT c.*, u.name as created_by_name FROM campaigns c LEFT JOIN users u ON c.created_by = u.id WHERE c.company_id = $1`;
    const params = [req.companyId];
    let idx = 2;
    if (type) { query += ` AND c.type = $${idx++}`; params.push(type); }
    if (status) { query += ` AND c.status = $${idx++}`; params.push(status); }
    query += ` ORDER BY c.created_at DESC LIMIT $${idx++} OFFSET $${idx}`;
    params.push(parseInt(limit), offset);

    const [result, countResult] = await Promise.all([
      db.query(query, params),
      db.query('SELECT COUNT(*) FROM campaigns WHERE company_id = $1', [req.companyId])
    ]);
    res.json({ campaigns: result.rows, total: parseInt(countResult.rows[0].count), page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getCampaign = async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM campaigns WHERE id = $1 AND company_id = $2', [req.params.id, req.companyId]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Campaign not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.createCampaign = async (req, res) => {
  try {
    const { name, type, delaySeconds, slotCount, stopTime, audioFile } = req.body;
    const id = uuidv4();
    const result = await db.query(
      `INSERT INTO campaigns (id, company_id, name, type, delay_seconds, slot_count, stop_time, audio_file, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [id, req.companyId, name, type || 'broadcast', delaySeconds || 1, slotCount || 1, stopTime || null, audioFile || null, req.userId]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.updateCampaign = async (req, res) => {
  try {
    const { name, delaySeconds, slotCount, stopTime, audioFile } = req.body;
    const result = await db.query(
      `UPDATE campaigns SET name=$1, delay_seconds=$2, slot_count=$3, stop_time=$4, audio_file=$5
       WHERE id=$6 AND company_id=$7 AND status='stopped' RETURNING *`,
      [name, delaySeconds, slotCount, stopTime, audioFile, req.params.id, req.companyId]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Campaign not found or is running' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.startCampaign = async (req, res) => {
  try {
    const campaign = await db.query('SELECT * FROM campaigns WHERE id = $1 AND company_id = $2', [req.params.id, req.companyId]);
    if (!campaign.rows[0]) return res.status(404).json({ error: 'Campaign not found' });
    if (campaign.rows[0].status === 'running') return res.status(400).json({ error: 'Campaign already running' });

    await db.query('UPDATE campaigns SET status=$1, started_at=NOW() WHERE id=$2', ['running', req.params.id]);
    broadcastService.startCampaign(req.params.id, req.companyId, req.app.get('io'));
    res.json({ message: 'Campaign started', status: 'running' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.stopCampaign = async (req, res) => {
  try {
    broadcastService.stopCampaign(req.params.id);
    await db.query('UPDATE campaigns SET status=$1, stopped_at=NOW() WHERE id=$2 AND company_id=$3', ['stopped', req.params.id, req.companyId]);
    res.json({ message: 'Campaign stopped', status: 'stopped' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.resetDialing = async (req, res) => {
  try {
    await db.query("UPDATE campaign_contacts SET status='pending', dialed_at=NULL WHERE campaign_id=$1", [req.params.id]);
    await db.query("UPDATE campaigns SET dialed_count=0, answered_count=0, no_answer_count=0, busy_count=0, failed_count=0 WHERE id=$1 AND company_id=$2", [req.params.id, req.companyId]);
    res.json({ message: 'Dialing reset successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getCampaignContacts = async (req, res) => {
  try {
    const { status, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;
    let query = 'SELECT * FROM campaign_contacts WHERE campaign_id = $1';
    const params = [req.params.id];
    if (status) { query += ' AND status = $2'; params.push(status); }
    query += ` ORDER BY created_at ASC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(parseInt(limit), offset);

    const [result, countResult] = await Promise.all([
      db.query(query, params),
      db.query('SELECT COUNT(*) FROM campaign_contacts WHERE campaign_id = $1', [req.params.id])
    ]);
    res.json({ contacts: result.rows, total: parseInt(countResult.rows[0].count) });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.addContacts = async (req, res) => {
  const client = await db.getClient();
  try {
    const { contacts, addToPhonebook } = req.body;
    if (!Array.isArray(contacts) || !contacts.length) return res.status(400).json({ error: 'Contacts array required' });

    await client.query('BEGIN');
    let inserted = 0;
    for (const c of contacts) {
      if (!c.number) continue;
      const ccId = uuidv4();
      await client.query(
        `INSERT INTO campaign_contacts (id, campaign_id, company_id, client_id, name, number, other6)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [ccId, req.params.id, req.companyId, c.clientId || null, c.name || null, c.number, c.other6 || null]
      );
      if (addToPhonebook) {
        await client.query(
          `INSERT INTO contacts (company_id, client_id, name, number, state, city)
           VALUES ($1,$2,$3,$4,$5,$6) ON CONFLICT DO NOTHING`,
          [req.companyId, c.clientId || null, c.name || null, c.number, c.state || null, c.city || null]
        );
      }
      inserted++;
    }
    await client.query('UPDATE campaigns SET total_contacts = total_contacts + $1 WHERE id = $2', [inserted, req.params.id]);
    await client.query('COMMIT');
    res.json({ message: `${inserted} contacts added`, inserted });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  } finally {
    client.release();
  }
};

exports.deleteCampaignContacts = async (req, res) => {
  try {
    const { type } = req.query; // 'dialled' or 'all'
    if (type === 'dialled') {
      await db.query("DELETE FROM campaign_contacts WHERE campaign_id=$1 AND status != 'pending'", [req.params.id]);
    } else {
      await db.query('DELETE FROM campaign_contacts WHERE campaign_id=$1', [req.params.id]);
      await db.query('UPDATE campaigns SET total_contacts=0, dialed_count=0, answered_count=0, no_answer_count=0, busy_count=0, failed_count=0 WHERE id=$1', [req.params.id]);
    }
    res.json({ message: 'Contacts deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.uploadAudio = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'Audio file required' });
    const filePath = `/uploads/audio/${req.file.filename}`;
    res.json({ path: filePath, filename: req.file.filename });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getCampaignReport = async (req, res) => {
  try {
    const campaign = await db.query('SELECT * FROM campaigns WHERE id=$1 AND company_id=$2', [req.params.id, req.companyId]);
    if (!campaign.rows[0]) return res.status(404).json({ error: 'Not found' });

    const stats = await db.query(
      `SELECT status, COUNT(*) as count FROM campaign_contacts WHERE campaign_id=$1 GROUP BY status`,
      [req.params.id]
    );
    res.json({ campaign: campaign.rows[0], stats: stats.rows });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};
