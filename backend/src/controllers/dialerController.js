const db = require('../config/database');
const dialerService = require('../services/dialerService');

exports.getDialerContacts = async (req, res) => {
  try {
    const { campaignId } = req.query;
    if (!campaignId) return res.status(400).json({ error: 'campaignId required' });

    const result = await db.query(
      `SELECT cc.*, c.name as contact_name FROM campaign_contacts cc LEFT JOIN contacts c ON cc.contact_id = c.id
       WHERE cc.campaign_id = $1 ORDER BY cc.created_at ASC`,
      [campaignId]
    );
    res.json({ contacts: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.startDialer = async (req, res) => {
  try {
    const { campaignId } = req.body;
    const campaign = await db.query('SELECT * FROM campaigns WHERE id=$1 AND company_id=$2', [campaignId, req.companyId]);
    if (!campaign.rows[0]) return res.status(404).json({ error: 'Campaign not found' });

    dialerService.startDialer(campaignId, req.companyId, req.app.get('io'));
    await db.query("UPDATE campaigns SET status='running', started_at=NOW() WHERE id=$1", [campaignId]);
    res.json({ message: 'Dialer started' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.stopDialer = async (req, res) => {
  try {
    const { campaignId } = req.body;
    dialerService.stopDialer(campaignId);
    await db.query("UPDATE campaigns SET status='stopped', stopped_at=NOW() WHERE id=$1 AND company_id=$2", [campaignId, req.companyId]);
    res.json({ message: 'Dialer stopped' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.updateDisposition = async (req, res) => {
  try {
    const { contactId, disposition, notes } = req.body;
    await db.query(
      'UPDATE campaign_contacts SET disposition=$1, notes=$2 WHERE id=$3',
      [disposition, notes, contactId]
    );
    res.json({ message: 'Disposition updated' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getTodayDialerCalls = async (req, res) => {
  try {
    const { campaignId } = req.query;
    const result = await db.query(
      `SELECT * FROM campaign_contacts WHERE campaign_id=$1 AND dialed_at >= CURRENT_DATE ORDER BY dialed_at DESC`,
      [campaignId]
    );
    res.json({ contacts: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getDispositions = async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM dispositions WHERE company_id=$1 OR company_id IS NULL ORDER BY name',
      [req.companyId]
    );
    res.json({ dispositions: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.manageContacts = async (req, res) => {
  try {
    const { campaignId } = req.params;
    const result = await db.query(
      'SELECT * FROM campaign_contacts WHERE campaign_id=$1 ORDER BY created_at ASC',
      [campaignId]
    );
    res.json({ contacts: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};
