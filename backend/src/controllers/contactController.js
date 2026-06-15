const db = require('../config/database');
const { v4: uuidv4 } = require('uuid');
const XLSX = require('xlsx');
const csv = require('csv-parser');
const fs = require('fs');

exports.getContacts = async (req, res) => {
  try {
    const { search, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;
    let query = 'SELECT * FROM contacts WHERE company_id = $1';
    const params = [req.companyId];
    if (search) { query += ' AND (name LIKE $2 OR number LIKE $2 OR client_id LIKE $2)'; params.push(`%${search}%`); }
    const countQ = query.replace('SELECT *', 'SELECT COUNT(*)');
    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(parseInt(limit), offset);
    const [result, countResult] = await Promise.all([db.query(query, params), db.query(countQ, params.slice(0, -2))]);
    res.json({ contacts: result.rows, total: parseInt(countResult.rows[0].count) });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.createContact = async (req, res) => {
  try {
    const { clientId, name, number, state, city, ...others } = req.body;
    if (!number) return res.status(400).json({ error: 'Number is required' });
    const id = uuidv4();
    await db.query(
      `INSERT INTO contacts (id, company_id, client_id, name, number, state, city, other1, other2, other3, other4, other5, other6, other7, other8, other9, other10)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
      [id, req.companyId, clientId, name, number, state, city, others.other1, others.other2, others.other3, others.other4, others.other5, others.other6, others.other7, others.other8, others.other9, others.other10]
    );
    const selectRes = await db.query('SELECT * FROM contacts WHERE id = $1', [id]);
    res.status(201).json(selectRes.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.updateContact = async (req, res) => {
  try {
    const { clientId, name, number, state, city, ...others } = req.body;
    await db.query(
      `UPDATE contacts SET client_id=$1, name=$2, number=$3, state=$4, city=$5 WHERE id=$6 AND company_id=$7`,
      [clientId, name, number, state, city, req.params.id, req.companyId]
    );
    const selectRes = await db.query('SELECT * FROM contacts WHERE id = $1 AND company_id = $2', [req.params.id, req.companyId]);
    if (!selectRes.rows[0]) return res.status(404).json({ error: 'Not found' });
    res.json(selectRes.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.deleteContact = async (req, res) => {
  try {
    await db.query('DELETE FROM contacts WHERE id=$1 AND company_id=$2', [req.params.id, req.companyId]);
    res.json({ message: 'Deleted' });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
};

exports.importContacts = async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'File required' });

  try {
    const { columnMapping, addToPhonebook = true } = req.body;
    const mapping = typeof columnMapping === 'string' ? JSON.parse(columnMapping) : columnMapping;
    const ext = req.file.originalname.split('.').pop().toLowerCase();

    let rows = [];
    if (['xlsx', 'xls'].includes(ext)) {
      const wb = XLSX.readFile(req.file.path);
      const ws = wb.Sheets[wb.SheetNames[0]];
      rows = XLSX.utils.sheet_to_json(ws, { header: 1 });
      const headers = rows[0];
      rows = rows.slice(1).map(r => {
        const obj = {};
        headers.forEach((h, i) => { if (r[i] !== undefined) obj[h] = String(r[i]); });
        return obj;
      });
    } else {
      rows = await new Promise((resolve, reject) => {
        const results = [];
        fs.createReadStream(req.file.path).pipe(csv()).on('data', d => results.push(d)).on('end', () => resolve(results)).on('error', reject);
      });
    }

    const contacts = rows.map(row => {
      const c = {};
      for (const [field, colName] of Object.entries(mapping)) {
        if (colName && row[colName] !== undefined) c[field] = String(row[colName]).trim();
      }
      return c;
    }).filter(c => c.number);

    if (addToPhonebook !== 'false') {
      const client = await db.getClient();
      try {
        await client.query('BEGIN');
        for (const c of contacts) {
          await client.query(
            `INSERT IGNORE INTO contacts (id, company_id, client_id, name, number, state, city, other1, other2, other3, other4, other5, other6, other7, other8, other9, other10)
             VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)`,
            [uuidv4(), req.companyId, c.clientId, c.name, c.number, c.state, c.city, c.other1, c.other2, c.other3, c.other4, c.other5, c.other6, c.other7, c.other8, c.other9, c.other10]
          );
        }
        await client.query('COMMIT');
      } catch (e) {
        await client.query('ROLLBACK');
        throw e;
      } finally {
        client.release();
      }
    }

    fs.unlink(req.file.path, () => {});
    res.json({ message: `${contacts.length} contacts parsed`, contacts });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error: ' + err.message });
  }
};