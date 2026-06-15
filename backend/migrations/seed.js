/**
 * ============================================================
 * TeleCRM — Complete Dummy Data Seed Script
 * ============================================================
 * Run: node migrations/seed.js
 *
 * This seeds ALL tables:
 *   companies, users, contacts, campaigns,
 *   campaign_contacts, call_logs, did_numbers,
 *   ivr_flows, billing_transactions, dispositions, recordings
 * ============================================================
 */

require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME     || 'telephony_crm',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

// ─── Helpers ────────────────────────────────────────────────
const rnd  = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = (arr) => arr[rnd(0, arr.length - 1)];
const ago  = (days, hours = 0) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(d.getHours() - hours);
  return d.toISOString();
};

// ─── Master Data ─────────────────────────────────────────────
const FIRST_NAMES = [
  'Aarav','Priya','Rohan','Neha','Vikas','Anjali','Saurabh','Kavita',
  'Amit','Sunita','Rahul','Pooja','Deepak','Meera','Arjun','Ritu',
  'Vikram','Sneha','Karan','Divya','Suresh','Anita','Rajesh','Nisha',
  'Manoj','Seema','Arun','Rekha','Nitin','Priyanka','Sachin','Geeta',
  'Vivek','Madhuri','Ashok','Swati','Pankaj','Usha','Sandeep','Lata',
];
const LAST_NAMES = [
  'Sharma','Verma','Singh','Gupta','Kumar','Patel','Joshi','Agarwal',
  'Mishra','Yadav','Tiwari','Pandey','Srivastava','Saxena','Chauhan',
  'Dubey','Shukla','Tripathi','Malhotra','Kapoor','Mehta','Shah',
];
const CITIES = [
  ['Delhi','Delhi'],['Mumbai','Maharashtra'],['Bengaluru','Karnataka'],
  ['Hyderabad','Telangana'],['Chennai','Tamil Nadu'],['Kolkata','West Bengal'],
  ['Ahmedabad','Gujarat'],['Pune','Maharashtra'],['Jaipur','Rajasthan'],
  ['Lucknow','Uttar Pradesh'],['Kanpur','Uttar Pradesh'],['Nagpur','Maharashtra'],
  ['Noida','Uttar Pradesh'],['Gurgaon','Haryana'],['Chandigarh','Punjab'],
];
const DISPOSITIONS_LIST = [
  'Interested','Not Interested','Call Back','No Answer',
  'Busy','Wrong Number','DND','Voicemail','Follow Up',
];
const HANGUP_CAUSES = [
  'NORMAL_CLEARING','NO_ANSWER','USER_BUSY',
  'NO_USER_RESPONSE','CALL_REJECTED','UNALLOCATED_NUMBER',
];
const IVR_OPTIONS = [
  { key: '1', label: 'Sales' },
  { key: '2', label: 'HR' },
  { key: '3', label: 'Support' },
];

function randomPhone() {
  const prefixes = ['98','97','96','95','94','93','92','91','90','89','88','87','86','85','84','83','82','81','80','79','78','77','76','75','74','73','72','70','63','62'];
  return pick(prefixes) + String(rnd(10000000, 99999999));
}

function randomName() {
  return `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
}

// ─── IDs (fixed so FK references work) ───────────────────────
const COMPANY_A  = '11111111-1111-1111-1111-111111111111';
const COMPANY_B  = '22222222-2222-2222-2222-222222222222';

const USER_ADMIN  = 'aa000000-0000-0000-0000-000000000001';
const USER_SUP    = 'aa000000-0000-0000-0000-000000000002';
const USER_AG1    = 'aa000000-0000-0000-0000-000000000003';
const USER_AG2    = 'aa000000-0000-0000-0000-000000000004';
const USER_AG3    = 'aa000000-0000-0000-0000-000000000005';
const USER_B      = 'bb000000-0000-0000-0000-000000000001';

const CAMP_BROADCAST_1 = 'cc000001-0000-0000-0000-000000000001';
const CAMP_BROADCAST_2 = 'cc000001-0000-0000-0000-000000000002';
const CAMP_DIALER_1    = 'cc000002-0000-0000-0000-000000000001';
const CAMP_DIALER_2    = 'cc000002-0000-0000-0000-000000000002';

const IVR_1 = 'ef000001-0000-0000-0000-000000000001';
const IVR_2 = 'ef000002-0000-0000-0000-000000000001';

const DID_1 = 'dd000001-0000-0000-0000-000000000001';
const DID_2 = 'dd000002-0000-0000-0000-000000000002';
const DID_3 = 'dd000003-0000-0000-0000-000000000003';

// ─── Main Seed ────────────────────────────────────────────────
async function seed() {
  const client = await pool.connect();

  try {
    console.log('\n🌱 Starting TeleCRM seed...\n');
    await client.query('BEGIN');

    // ── 0. Clean existing seed data ─────────────────────────
    console.log('🧹 Cleaning previous seed data...');
    await client.query(`DELETE FROM recordings          WHERE company_id IN ($1,$2)`, [COMPANY_A, COMPANY_B]);
    await client.query(`DELETE FROM billing_transactions WHERE company_id IN ($1,$2)`, [COMPANY_A, COMPANY_B]);
    await client.query(`DELETE FROM call_logs           WHERE company_id IN ($1,$2)`, [COMPANY_A, COMPANY_B]);
    await client.query(`DELETE FROM campaign_contacts   WHERE company_id IN ($1,$2)`, [COMPANY_A, COMPANY_B]);
    await client.query(`DELETE FROM campaigns           WHERE company_id IN ($1,$2)`, [COMPANY_A, COMPANY_B]);
    await client.query(`DELETE FROM contacts            WHERE company_id IN ($1,$2)`, [COMPANY_A, COMPANY_B]);
    await client.query(`DELETE FROM did_numbers         WHERE company_id IN ($1,$2)`, [COMPANY_A, COMPANY_B]);
    await client.query(`DELETE FROM ivr_flows           WHERE company_id IN ($1,$2)`, [COMPANY_A, COMPANY_B]);
    await client.query(`DELETE FROM dispositions        WHERE company_id IN ($1,$2)`, [COMPANY_A, COMPANY_B]);
    await client.query(`DELETE FROM users               WHERE company_id IN ($1,$2)`, [COMPANY_A, COMPANY_B]);
    await client.query(`DELETE FROM companies           WHERE id IN ($1,$2)`, [COMPANY_A, COMPANY_B]);

    // ── 1. COMPANIES ─────────────────────────────────────────
    console.log('🏢 Seeding companies...');
    await client.query(`
      INSERT INTO companies (id, name, email, phone, plan, wallet_balance, per_minute_rate, is_active)
      VALUES
        ($1, 'TechRecruit India Pvt Ltd', 'admin@techrecruit.in',  '9911001100', 'enterprise', 15000.00, 0.45, true),
        ($2, 'QuickHire Solutions',        'admin@quickhire.com',   '9922002200', 'basic',       2500.00, 0.60, true)
    `, [COMPANY_A, COMPANY_B]);

    // ── 2. USERS ─────────────────────────────────────────────
    console.log('👤 Seeding users...');
    const hashAdmin = await bcrypt.hash('Admin@123', 10);
    const hashAgent = await bcrypt.hash('Agent@123', 10);

    const usersData = [
      [USER_ADMIN, COMPANY_A, 'Rajesh Sharma',   'admin@techrecruit.in',     hashAdmin, 'admin',      '1001', 'Admin@123'],
      [USER_SUP,   COMPANY_A, 'Priya Verma',      'priya@techrecruit.in',     hashAgent, 'supervisor', '1002', 'Agent@123'],
      [USER_AG1,   COMPANY_A, 'Amit Kumar',       'amit@techrecruit.in',      hashAgent, 'agent',      '1003', 'Agent@123'],
      [USER_AG2,   COMPANY_A, 'Neha Singh',       'neha@techrecruit.in',      hashAgent, 'agent',      '1004', 'Agent@123'],
      [USER_AG3,   COMPANY_A, 'Suresh Patel',     'suresh@techrecruit.in',    hashAgent, 'agent',      '1005', 'Agent@123'],
      [USER_B,     COMPANY_B, 'Admin QuickHire',  'admin@quickhire.com',      hashAdmin, 'admin',      '2001', 'Admin@123'],
    ];
    for (const u of usersData) {
      await client.query(`
        INSERT INTO users (id, company_id, name, email, password_hash, role, extension, plain_password, is_active, is_verified, last_login)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,true, true, NOW() - INTERVAL '${rnd(1,5)} hours')
      `, u);
    }

    // ── 3. DISPOSITIONS (company-specific) ───────────────────
    console.log('📋 Seeding dispositions...');
    const dispColors = {
      'Interested':     '#22c55e',
      'Not Interested': '#ef4444',
      'Call Back':      '#f59e0b',
      'No Answer':      '#6b7280',
      'Busy':           '#f97316',
      'Wrong Number':   '#8b5cf6',
      'DND':            '#dc2626',
      'Voicemail':      '#3b82f6',
      'Follow Up':      '#06b6d4',
    };
    for (const [name, color] of Object.entries(dispColors)) {
      await client.query(
        `INSERT INTO dispositions (id, company_id, name, color, is_callback)
         VALUES ($1,$2,$3,$4,$5)`,
        [uuidv4(), COMPANY_A, name, color, name === 'Call Back' || name === 'Follow Up']
      );
    }

    // ── 4. DID NUMBERS ───────────────────────────────────────
    console.log('📞 Seeding DID numbers...');
    const dids = [
      [DID_1, COMPANY_A, '01140001001', 'TATA Teleservices', 299.00],
      [DID_2, COMPANY_A, '01140001002', 'TATA Teleservices', 299.00],
      [DID_3, COMPANY_B, '02240002001', 'Airtel Business',   350.00],
    ];
    for (const [id, cid, num, provider, cost] of dids) {
      await client.query(`
        INSERT INTO did_numbers (id, company_id, number, provider, monthly_cost, is_active)
        VALUES ($1,$2,$3,$4,$5,true)
      `, [id, cid, num, provider, cost]);
    }

    // ── 5. IVR FLOWS ─────────────────────────────────────────
    console.log('🔀 Seeding IVR flows...');
    const ivrFlow1 = JSON.stringify({
      nodes: [
        { id: '1', type: 'greeting',  text: 'Namaste! TechRecruit India mein aapka swagat hai. Kripya sunein.' },
        { id: '2', type: 'menu',      text: 'Naukri ke liye 1 dabayein. HR ke liye 2 dabayein. Support ke liye 3 dabayein.', options: { '1': 'Jobs', '2': 'HR', '3': 'Support' } },
        { id: '3', type: 'transfer',  text: 'Aapki call transfer ho rahi hai...', destination: '1001' },
      ]
    });
    const ivrFlow2 = JSON.stringify({
      nodes: [
        { id: '1', type: 'greeting', text: 'Welcome to QuickHire. Your call is important to us.' },
        { id: '2', type: 'menu',     text: 'Press 1 for new jobs. Press 2 for interview status.', options: { '1': 'Jobs', '2': 'Interview' } },
        { id: '3', type: 'hangup',   text: 'Thank you for calling QuickHire. Goodbye.' },
      ]
    });
    await client.query(`
      INSERT INTO ivr_flows (id, company_id, name, did_number, flow_json, is_active)
      VALUES
        ($1, $2, 'Main Reception IVR',   '01140001001', $3, true),
        ($4, $5, 'After Hours IVR',       '02240002001', $6, true)
    `, [IVR_1, COMPANY_A, ivrFlow1, IVR_2, COMPANY_B, ivrFlow2]);

    // Update DID with IVR
    await client.query(`UPDATE did_numbers SET ivr_id=$1 WHERE id=$2`, [IVR_1, DID_1]);

    // ── 6. CONTACTS (Phonebook) ───────────────────────────────
    console.log('👥 Seeding 120 contacts...');
    const contactIds = [];
    for (let i = 0; i < 120; i++) {
      const id  = uuidv4();
      const [city, state] = pick(CITIES);
      const name = randomName();
      await client.query(`
        INSERT INTO contacts
          (id, company_id, client_id, name, number, state, city, other1, other2, other3, is_dnc)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
      `, [
        id, COMPANY_A,
        `CL-${String(i + 1).padStart(4, '0')}`,
        name,
        randomPhone(),
        state, city,
        pick(['Fresher','1-2 Years','3-5 Years','5+ Years']),   // Experience
        pick(['B.Tech','MBA','B.Com','BCA','MCA','12th Pass']),  // Education
        pick(['IT','Sales','HR','Finance','Operations','Marketing']), // Department
        i < 5, // first 5 are DNC
      ]);
      contactIds.push(id);
    }

    // ── 7. CAMPAIGNS ─────────────────────────────────────────
console.log('📢 Seeding campaigns...');

const campaignInsert = `
  INSERT INTO campaigns
    (id, company_id, name, type, status, delay_seconds, slot_count,
     total_contacts, dialed_count, answered_count, no_answer_count,
     busy_count, failed_count, created_by, started_at, stopped_at)
  VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
`;

await client.query(campaignInsert, [
  CAMP_BROADCAST_1, COMPANY_A, 'June Hiring Drive 2025', 'broadcast', 'completed',
  1, 2, 80, 80, 28, 42, 6, 4, USER_ADMIN, ago(3), ago(3, -2)
]);

await client.query(campaignInsert, [
  CAMP_BROADCAST_2, COMPANY_A, 'IT Freshers Campaign', 'broadcast', 'stopped',
  2, 1, 40, 0, 0, 0, 0, 0, USER_ADMIN, null, null
]);

await client.query(campaignInsert, [
  CAMP_DIALER_1, COMPANY_A, 'Sales Team Outreach', 'autodialer', 'completed',
  2, 1, 50, 50, 18, 25, 5, 2, USER_ADMIN, ago(7), ago(7, -3)
]);

await client.query(campaignInsert, [
  CAMP_DIALER_2, COMPANY_A, 'MBA Finance Calling', 'autodialer', 'stopped',
  1, 1, 30, 0, 0, 0, 0, 0, USER_ADMIN, null, null
]);
    






    // ── 8. CAMPAIGN CONTACTS ──────────────────────────────────
    console.log('📋 Seeding campaign contacts...');
    const broadcastStatuses = ['answered','answered','no_answer','no_answer','no_answer','busy','failed'];
    const dialerStatuses    = ['answered','no_answer','no_answer','busy'];

    // Broadcast Campaign 1 — 80 contacts (completed)
    for (let i = 0; i < 80; i++) {
      const status   = pick(broadcastStatuses);
      const duration = status === 'answered' ? rnd(15, 120) : 0;
      const cid      = contactIds[i] || null;
      const dialedAt = ago(rnd(2, 4), rnd(0, 5));
      await client.query(`
        INSERT INTO campaign_contacts
          (id, campaign_id, company_id, contact_id, client_id, name, number, status, dialed_at, call_duration)
        SELECT $1,$2,$3,$4,c.client_id,c.name,c.number,$5,$6,$7
        FROM contacts c WHERE c.id=$4
      `, [uuidv4(), CAMP_BROADCAST_1, COMPANY_A, contactIds[i % contactIds.length],
          status, dialedAt, duration]);
    }

    // Broadcast Campaign 2 — 40 contacts (pending)
    for (let i = 0; i < 40; i++) {
      await client.query(`
        INSERT INTO campaign_contacts
          (id, campaign_id, company_id, contact_id, client_id, name, number, status)
        SELECT $1,$2,$3,$4,c.client_id,c.name,c.number,'pending'
        FROM contacts c WHERE c.id=$4
      `, [uuidv4(), CAMP_BROADCAST_2, COMPANY_A, contactIds[(i + 40) % contactIds.length]]);
    }

    // Dialer Campaign 1 — 50 contacts (completed)
    for (let i = 0; i < 50; i++) {
      const status   = pick(dialerStatuses);
      const duration = status === 'answered' ? rnd(30, 300) : 0;
      const disp     = status === 'answered' ? pick(['Interested','Not Interested','Call Back','Follow Up']) : null;
      await client.query(`
        INSERT INTO campaign_contacts
          (id, campaign_id, company_id, contact_id, client_id, name, number,
           status, dialed_at, call_duration, disposition)
        SELECT $1,$2,$3,$4,c.client_id,c.name,c.number,$5,$6,$7,$8
        FROM contacts c WHERE c.id=$4
      `, [uuidv4(), CAMP_DIALER_1, COMPANY_A, contactIds[(i + 10) % contactIds.length],
          status, ago(rnd(6, 8), rnd(0, 6)), duration, disp]);
    }

    // Dialer Campaign 2 — 30 contacts (pending)
    for (let i = 0; i < 30; i++) {
      await client.query(`
        INSERT INTO campaign_contacts
          (id, campaign_id, company_id, contact_id, client_id, name, number, status)
        SELECT $1,$2,$3,$4,c.client_id,c.name,c.number,'pending'
        FROM contacts c WHERE c.id=$4
      `, [uuidv4(), CAMP_DIALER_2, COMPANY_A, contactIds[(i + 70) % contactIds.length]]);
    }

    // ── 9. CALL LOGS (CDR) ────────────────────────────────────
    console.log('📊 Seeding 200 call log records...');
    const agents   = [USER_ADMIN, USER_AG1, USER_AG2, USER_AG3, USER_SUP];
    const modes    = ['inbound','outbound','outbound','outbound','missed'];

    for (let i = 0; i < 200; i++) {
      const mode     = pick(modes);
      const daysAgo  = i < 30 ? 0 : i < 70 ? 1 : i < 110 ? 2 : rnd(3, 14);
      const hoursAgo = rnd(0, 8);
      const contact  = contactIds[i % contactIds.length];
      const duration = mode === 'missed' ? 0 : rnd(10, 480);
      const answered = duration > 0 ? new Date(new Date(ago(daysAgo, hoursAgo)).getTime() + 6000).toISOString() : null;
      const ended    = duration > 0 ? new Date(new Date(ago(daysAgo, hoursAgo)).getTime() + 6000 + duration * 1000).toISOString() : null;
      const agentId  = pick(agents);
      const disp     = mode !== 'missed' && duration > 0 ? pick(DISPOSITIONS_LIST) : null;
      const flag     = Math.random() < 0.1 ? 1 : 0;
      const recPath  = duration > 30 && Math.random() < 0.4
        ? `/uploads/recordings/rec_${Date.now()}_${i}.wav` : null;

      // get contact info
      const cRes = await client.query(`SELECT name,number,client_id FROM contacts WHERE id=$1`, [contact]);
      const cRow = cRes.rows[0];

      await client.query(`
        INSERT INTO call_logs
          (id, company_id, user_id, campaign_id, terminal_no, mode,
           caller_name, caller_number, called_number, client_id,
           disposition, duration, recording_path, flag,
           call_start, call_answer, call_end,
           hangup_cause, sip_call_id, created_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20)
      `, [
        uuidv4(), COMPANY_A, agentId,
        (i % 4 === 0) ? CAMP_BROADCAST_1 : (i % 4 === 1) ? CAMP_DIALER_1 : null,
        rnd(0, 4), mode,
        mode === 'inbound' ? cRow?.name : 'TechRecruit India',
        mode === 'inbound' ? cRow?.number : '01140001001',
        mode === 'inbound' ? '01140001001' : cRow?.number,
        cRow?.client_id || null,
        disp, duration, recPath, flag,
        ago(daysAgo, hoursAgo), answered, ended,
        mode === 'missed' ? 'NO_ANSWER' : pick(HANGUP_CAUSES),
        `${uuidv4().slice(0, 8)}-telecrm`,
        ago(daysAgo, hoursAgo),
      ]);
    }

    // ── 10. RECORDINGS ────────────────────────────────────────
    console.log('🎙️  Seeding recordings...');
    const longCalls = await client.query(
      `SELECT id FROM call_logs WHERE company_id=$1 AND duration > 30 AND recording_path IS NOT NULL LIMIT 20`,
      [COMPANY_A]
    );
    for (const row of longCalls.rows) {
      await client.query(`
        INSERT INTO recordings (id, company_id, call_log_id, filename, file_path, file_size, duration)
        VALUES ($1,$2,$3,$4,$5,$6,$7)
      `, [
        uuidv4(), COMPANY_A, row.id,
        `rec_${row.id.slice(0,8)}.wav`,
        `/uploads/recordings/rec_${row.id.slice(0,8)}.wav`,
        rnd(200000, 5000000),
        rnd(30, 480),
      ]);
    }

    // ── 11. BILLING TRANSACTIONS ──────────────────────────────
    console.log('💰 Seeding billing transactions...');

    // Initial recharge
    await client.query(`
  INSERT INTO billing_transactions
    (id, company_id, type, amount, balance_before, balance_after, description, created_at)
  VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
`, [uuidv4(), COMPANY_A, 'recharge', 10000.00, 0.00, 10000.00, 'Initial wallet top-up', ago(30)]);

await client.query(`
  INSERT INTO billing_transactions
    (id, company_id, type, amount, balance_before, balance_after, description, created_at)
  VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
`, [uuidv4(), COMPANY_A, 'recharge', 5000.00, 10000.00, 15000.00, 'Monthly recharge - June 2025', ago(5)]);

    // Per-call deductions (from answered calls)
    const answeredCalls = await client.query(
      `SELECT id, duration, created_at FROM call_logs WHERE company_id=$1 AND duration > 0 LIMIT 50`,
      [COMPANY_A]
    );
    let balance = 15000.00;
    for (const c of answeredCalls.rows) {
      const amount = parseFloat(((c.duration / 60) * 0.45).toFixed(4));
      const before = balance;
      balance = parseFloat((balance - amount).toFixed(4));
      await client.query(`
        INSERT INTO billing_transactions
          (id, company_id, type, amount, balance_before, balance_after,
           description, call_log_id, created_at)
        VALUES ($1,$2,'deduction',$3,$4,$5,$6,$7,$8)
      `, [
        uuidv4(), COMPANY_A,
        amount, before, balance,
        `Call charge — ${(c.duration / 60).toFixed(2)} min × ₹0.45`,
        c.id, c.created_at,
      ]);
    }

    // Update company wallet
    await client.query(
      `UPDATE companies SET wallet_balance=$1 WHERE id=$2`,
      [balance.toFixed(2), COMPANY_A]
    );

    // ── Done ──────────────────────────────────────────────────
    await client.query('COMMIT');

    // ── Summary ───────────────────────────────────────────────
    const counts = await client.query(`
      SELECT
        (SELECT COUNT(*) FROM companies            WHERE id IN ($1,$2))            AS companies,
        (SELECT COUNT(*) FROM users                WHERE company_id IN ($1,$2))    AS users,
        (SELECT COUNT(*) FROM contacts             WHERE company_id IN ($1,$2))    AS contacts,
        (SELECT COUNT(*) FROM campaigns            WHERE company_id IN ($1,$2))    AS campaigns,
        (SELECT COUNT(*) FROM campaign_contacts    WHERE company_id IN ($1,$2))    AS campaign_contacts,
        (SELECT COUNT(*) FROM call_logs            WHERE company_id IN ($1,$2))    AS call_logs,
        (SELECT COUNT(*) FROM did_numbers          WHERE company_id IN ($1,$2))    AS did_numbers,
        (SELECT COUNT(*) FROM ivr_flows            WHERE company_id IN ($1,$2))    AS ivr_flows,
        (SELECT COUNT(*) FROM dispositions         WHERE company_id IN ($1,$2))    AS dispositions,
        (SELECT COUNT(*) FROM recordings           WHERE company_id IN ($1,$2))    AS recordings,
        (SELECT COUNT(*) FROM billing_transactions WHERE company_id IN ($1,$2))    AS billing
    `, [COMPANY_A, COMPANY_B]);

    const r = counts.rows[0];
    console.log('\n✅ Seed completed successfully!\n');
    console.log('─────────────────────────────────────');
    console.log('📊 Records inserted per table:');
    console.log(`   companies            : ${r.companies}`);
    console.log(`   users                : ${r.users}`);
    console.log(`   contacts             : ${r.contacts}`);
    console.log(`   campaigns            : ${r.campaigns}`);
    console.log(`   campaign_contacts    : ${r.campaign_contacts}`);
    console.log(`   call_logs (CDR)      : ${r.call_logs}`);
    console.log(`   did_numbers          : ${r.did_numbers}`);
    console.log(`   ivr_flows            : ${r.ivr_flows}`);
    console.log(`   dispositions         : ${r.dispositions}`);
    console.log(`   recordings           : ${r.recordings}`);
    console.log(`   billing_transactions : ${r.billing}`);
    console.log('─────────────────────────────────────');
    console.log('\n🔑 Login Credentials:');
    console.log('   URL      : http://localhost:3000');
    console.log('   Admin    : admin@techrecruit.in  / Admin@123');
    console.log('   Agent    : amit@techrecruit.in   / Agent@123');
    console.log('   Supervisor: priya@techrecruit.in / Agent@123');
    console.log('\n   Company B: admin@quickhire.com  / Admin@123');
    console.log('─────────────────────────────────────\n');

  } catch (err) {
    await client.query('ROLLBACK');
    console.error('\n❌ Seed failed:', err.message);
    console.error(err.stack);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

seed();
