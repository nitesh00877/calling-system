// const db = require('../config/database');
// const { v4: uuidv4 } = require('uuid');

// exports.getCallLogs = async (req, res) => {
//   try {
//     const { mode, startDate, endDate, number, page = 1, limit = 50 } = req.query;
//     const offset = (page - 1) * limit;

//     let query = `SELECT cl.*, u.name as agent_name FROM call_logs cl LEFT JOIN users u ON cl.user_id = u.id WHERE cl.company_id = $1`;
//     const params = [req.companyId];
//     let idx = 2;

//     if (mode) { query += ` AND cl.mode = $${idx++}`; params.push(mode); }
//     if (startDate) { query += ` AND cl.created_at >= $${idx++}`; params.push(startDate); }
//     if (endDate) { query += ` AND cl.created_at <= $${idx++}`; params.push(endDate + ' 23:59:59'); }
//     if (number) { query += ` AND (cl.caller_number ILIKE $${idx} OR cl.called_number ILIKE $${idx})`; params.push(`%${number}%`); idx++; }

//     const countQuery = query.replace('SELECT cl.*, u.name as agent_name', 'SELECT COUNT(*)');
//     query += ` ORDER BY cl.created_at DESC LIMIT $${idx++} OFFSET $${idx}`;
//     params.push(parseInt(limit), offset);

//     const [result, countResult] = await Promise.all([
//       db.query(query, params),
//       db.query(countQuery, params.slice(0, -2))
//     ]);

//     res.json({ logs: result.rows, total: parseInt(countResult.rows[0].count), page: parseInt(page), limit: parseInt(limit) });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ error: 'Server error' });
//   }
// };

// exports.getTodayCalls = async (req, res) => {
//   try {
//     const result = await db.query(
//       `SELECT cl.*, u.name as agent_name FROM call_logs cl LEFT JOIN users u ON cl.user_id = u.id
//        WHERE cl.company_id = $1 AND cl.created_at >= CURRENT_DATE ORDER BY cl.created_at DESC LIMIT 200`,
//       [req.companyId]
//     );
//     res.json({ logs: result.rows });
//   } catch (err) {
//     res.status(500).json({ error: 'Server error' });
//   }
// };

// exports.getCallLog = async (req, res) => {
//   try {
//     const result = await db.query('SELECT * FROM call_logs WHERE id=$1 AND company_id=$2', [req.params.id, req.companyId]);
//     if (!result.rows[0]) return res.status(404).json({ error: 'Not found' });
//     res.json(result.rows[0]);
//   } catch (err) {
//     res.status(500).json({ error: 'Server error' });
//   }
// };

// exports.createCallLog = async (req, res) => {
//   try {
//     const { mode, callerName, callerNumber, calledNumber, duration, clientId, disposition, recordingPath, terminalNo, flag, notes, sipCallId, hangupCause, callStart, callAnswer, callEnd } = req.body;
//     const id = uuidv4();
//     const result = await db.query(
//       `INSERT INTO call_logs (id, company_id, user_id, mode, caller_name, caller_number, called_number, duration, client_id, disposition, recording_path, terminal_no, flag, notes, sip_call_id, hangup_cause, call_start, call_answer, call_end)
//        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19) RETURNING *`,
//       [id, req.companyId, req.userId, mode, callerName, callerNumber, calledNumber, duration || 0, clientId, disposition, recordingPath, terminalNo || 0, flag || 0, notes, sipCallId, hangupCause, callStart, callAnswer, callEnd]
//     );
//     res.status(201).json(result.rows[0]);
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ error: 'Server error' });
//   }
// };

// exports.updateCallLog = async (req, res) => {
//   try {
//     const { disposition, notes, flag } = req.body;
//     const result = await db.query(
//       'UPDATE call_logs SET disposition=$1, notes=$2, flag=$3 WHERE id=$4 AND company_id=$5 RETURNING *',
//       [disposition, notes, flag, req.params.id, req.companyId]
//     );
//     if (!result.rows[0]) return res.status(404).json({ error: 'Not found' });
//     res.json(result.rows[0]);
//   } catch (err) {
//     res.status(500).json({ error: 'Server error' });
//   }
// };

// exports.getDashboardStats = async (req, res) => {
//   try {
//     const today = new Date().toISOString().split('T')[0];
//     const [todayStats, totalStats, campaignStats, agentStats] = await Promise.all([
//       db.query(
//         `SELECT 
//           COUNT(*) as total_calls,
//           COUNT(*) FILTER (WHERE mode='inbound') as inbound,
//           COUNT(*) FILTER (WHERE mode='outbound') as outbound,
//           COUNT(*) FILTER (WHERE mode='missed') as missed,
//           COALESCE(SUM(duration),0) as total_duration,
//           COALESCE(AVG(duration) FILTER (WHERE duration > 0), 0) as avg_duration
//          FROM call_logs WHERE company_id=$1 AND created_at >= $2`,
//         [req.companyId, today]
//       ),
//       db.query(
//         `SELECT COUNT(*) as total_contacts FROM contacts WHERE company_id=$1`,
//         [req.companyId]
//       ),
//       db.query(
//         `SELECT COUNT(*) as running FROM campaigns WHERE company_id=$1 AND status='running'`,
//         [req.companyId]
//       ),
//       db.query(
//         `SELECT u.name, COUNT(cl.id) as call_count FROM users u LEFT JOIN call_logs cl ON cl.user_id=u.id AND cl.created_at >= $2 WHERE u.company_id=$1 GROUP BY u.id, u.name ORDER BY call_count DESC LIMIT 5`,
//         [req.companyId, today]
//       )
//     ]);

//     res.json({
//       today: todayStats.rows[0],
//       totalContacts: totalStats.rows[0].total_contacts,
//       runningCampaigns: campaignStats.rows[0].running,
//       topAgents: agentStats.rows,
//     });
//   } catch (err) {
//     console.error(err);
//     res.status(500).json({ error: 'Server error' });
//   }
// };

// exports.getAnalytics = async (req, res) => {
//   try {
//     const { days = 7 } = req.query;
//     const result = await db.query(
//       `SELECT 
//         DATE(created_at) as date,
//         COUNT(*) as total,
//         COUNT(*) FILTER (WHERE mode='inbound') as inbound,
//         COUNT(*) FILTER (WHERE mode='outbound') as outbound,
//         COUNT(*) FILTER (WHERE mode='missed') as missed,
//         COALESCE(SUM(duration),0) as total_duration
//        FROM call_logs WHERE company_id=$1 AND created_at >= NOW() - INTERVAL '${parseInt(days)} days'
//        GROUP BY DATE(created_at) ORDER BY date ASC`,
//       [req.companyId]
//     );
//     res.json({ analytics: result.rows });
//   } catch (err) {
//     res.status(500).json({ error: 'Server error' });
//   }
// };



const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');

exports.getCallLogs = async (req, res) => {
  try {
    const { mode, startDate, endDate, number, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;

    let query = `SELECT cl.*, u.name as agent_name FROM call_logs cl LEFT JOIN users u ON cl.user_id = u.id WHERE cl.company_id = $1`;
    const params = [req.companyId];
    let idx = 2;

    if (mode) { query += ` AND cl.mode = $${idx++}`; params.push(mode); }
    if (startDate) { query += ` AND cl.created_at >= $${idx++}`; params.push(startDate); }
    if (endDate) { query += ` AND cl.created_at <= $${idx++}`; params.push(endDate + ' 23:59:59'); }
    if (number) { query += ` AND (cl.caller_number LIKE $${idx} OR cl.called_number LIKE $${idx})`; params.push(`%${number}%`); idx++; }

    const countQuery = query.replace('SELECT cl.*, u.name as agent_name', 'SELECT COUNT(*)');
    query += ` ORDER BY cl.created_at DESC LIMIT $${idx++} OFFSET $${idx}`;
    params.push(parseInt(limit), offset);

    const [result, countResult] = await Promise.all([
      db.query(query, params),
      db.query(countQuery, params.slice(0, -2))
    ]);

    res.json({ logs: result.rows, total: parseInt(countResult.rows[0].count), page: parseInt(page), limit: parseInt(limit) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getTodayCalls = async (req, res) => {
  try {
    const result = await db.query(
      `SELECT cl.*, u.name as agent_name FROM call_logs cl LEFT JOIN users u ON cl.user_id = u.id
       WHERE cl.company_id = $1 AND cl.created_at >= CURRENT_DATE ORDER BY cl.created_at DESC LIMIT 200`,
      [req.companyId]
    );
    res.json({ logs: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getCallLog = async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM call_logs WHERE id=$1 AND company_id=$2', [req.params.id, req.companyId]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.createCallLog = async (req, res) => {
  try {
    const { mode, callerName, callerNumber, calledNumber, duration, clientId, disposition, recordingPath, terminalNo, flag, notes, sipCallId, hangupCause, callStart, callAnswer, callEnd } = req.body;
    const id = uuidv4();
    await db.query(
      `INSERT INTO call_logs (id, company_id, user_id, mode, caller_name, caller_number, called_number, duration, client_id, disposition, recording_path, terminal_no, flag, notes, sip_call_id, hangup_cause, call_start, call_answer, call_end)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`,
      [id, req.companyId, req.userId, mode, callerName, callerNumber, calledNumber, duration || 0, clientId, disposition, recordingPath, terminalNo || 0, flag || 0, notes, sipCallId, hangupCause, callStart, callAnswer, callEnd]
    );
    const selectRes = await db.query('SELECT * FROM call_logs WHERE id = $1', [id]);
    res.status(201).json(selectRes.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.updateCallLog = async (req, res) => {
  try {
    const { disposition, notes, flag } = req.body;
    await db.query(
      'UPDATE call_logs SET disposition=$1, notes=$2, flag=$3 WHERE id=$4 AND company_id=$5',
      [disposition, notes, flag, req.params.id, req.companyId]
    );
    const selectRes = await db.query('SELECT * FROM call_logs WHERE id = $1 AND company_id = $2', [req.params.id, req.companyId]);
    if (!selectRes.rows[0]) return res.status(404).json({ error: 'Not found' });
    res.json(selectRes.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getDashboardStats = async (req, res) => {
  try {
    const today = new Date().toISOString().split('T')[0];
    const [todayStats, totalStats, campaignStats, agentStats] = await Promise.all([
      db.query(
        `SELECT 
          COUNT(*) as total_calls,
          SUM(CASE WHEN mode='inbound' THEN 1 ELSE 0 END) as inbound,
          SUM(CASE WHEN mode='outbound' THEN 1 ELSE 0 END) as outbound,
          SUM(CASE WHEN mode='missed' THEN 1 ELSE 0 END) as missed,
          COALESCE(SUM(duration),0) as total_duration,
          ROUND(COALESCE(AVG(CASE WHEN duration > 0 THEN duration ELSE NULL END), 0)) as avg_duration
         FROM call_logs WHERE company_id=$1 AND created_at >= $2`,
        [req.companyId, today]
      ),
      db.query(
        `SELECT COUNT(*) as total_contacts FROM contacts WHERE company_id=$1`,
        [req.companyId]
      ),
      db.query(
        `SELECT COUNT(*) as running FROM campaigns WHERE company_id=$1 AND status='running'`,
        [req.companyId]
      ),
      db.query(
        `SELECT u.name, COUNT(cl.id) as call_count FROM users u LEFT JOIN call_logs cl ON cl.user_id=u.id AND cl.created_at >= $2 WHERE u.company_id=$1 GROUP BY u.id, u.name ORDER BY call_count DESC LIMIT 5`,
        [req.companyId, today]
      )
    ]);

    res.json({
      today: todayStats.rows[0],
      totalContacts: totalStats.rows[0].total_contacts,
      runningCampaigns: campaignStats.rows[0].running,
      topAgents: agentStats.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
};

exports.getAnalytics = async (req, res) => {
  try {
    const { days = 7 } = req.query;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(days));

    const result = await db.query(
      `SELECT 
        DATE(created_at) as date,
        COUNT(*) as total,
        SUM(CASE WHEN mode='inbound' THEN 1 ELSE 0 END) as inbound,
        SUM(CASE WHEN mode='outbound' THEN 1 ELSE 0 END) as outbound,
        SUM(CASE WHEN mode='missed' THEN 1 ELSE 0 END) as missed,
        COALESCE(SUM(duration),0) as total_duration
       FROM call_logs WHERE company_id=$1 AND created_at >= $2
       GROUP BY DATE(created_at) ORDER BY date ASC`,
      [req.companyId, startDate]
    );
    res.json({ analytics: result.rows });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};