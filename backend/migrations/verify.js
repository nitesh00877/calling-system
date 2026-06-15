/**
 * TeleCRM — Database Verification Script
 * Run: node migrations/verify.js
 * Shows counts and sample rows from every table
 */

require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT) || 5432,
  database: process.env.DB_NAME     || 'telephony_crm',
  user:     process.env.DB_USER     || 'postgres',
  password: process.env.DB_PASSWORD || '',
});

async function verify() {
  const client = await pool.connect();
  try {
    console.log('\n🔍 TeleCRM — Database Verification\n');
    console.log('═══════════════════════════════════════════════════════');

    const tables = [
      { name: 'companies',             cols: 'id, name, plan, wallet_balance' },
      { name: 'users',                 cols: 'id, name, email, role, extension, company_id' },
      { name: 'contacts',              cols: 'id, client_id, name, number, city, state' },
      { name: 'campaigns',             cols: 'id, name, type, status, total_contacts, dialed_count' },
      { name: 'campaign_contacts',     cols: 'id, name, number, status, disposition, campaign_id' },
      { name: 'call_logs',             cols: 'id, mode, caller_name, caller_number, duration, disposition, created_at' },
      { name: 'did_numbers',           cols: 'id, number, provider, monthly_cost' },
      { name: 'ivr_flows',             cols: 'id, name, did_number, is_active' },
      { name: 'dispositions',          cols: 'id, name, color, is_callback' },
      { name: 'recordings',            cols: 'id, filename, duration, file_size' },
      { name: 'billing_transactions',  cols: 'id, type, amount, balance_after, description' },
    ];

    let totalRecords = 0;

    for (const t of tables) {
      const countRes = await client.query(`SELECT COUNT(*) FROM ${t.name}`);
      const count = parseInt(countRes.rows[0].count);
      totalRecords += count;

      console.log(`\n📋 ${t.name.toUpperCase()} — ${count} records`);
      console.log('───────────────────────────────────────────────────────');

      if (count > 0) {
        const sampleRes = await client.query(
          `SELECT ${t.cols} FROM ${t.name} ORDER BY created_at DESC NULLS LAST LIMIT 3`
        );
        console.table(sampleRes.rows.map(r => {
          // Truncate long values for display
          const clean = {};
          for (const [k, v] of Object.entries(r)) {
            if (v === null) clean[k] = 'NULL';
            else if (typeof v === 'string' && v.length > 40) clean[k] = v.slice(0, 37) + '...';
            else if (v instanceof Date) clean[k] = v.toLocaleString('en-IN');
            else clean[k] = v;
          }
          return clean;
        }));
      } else {
        console.log('   (empty)');
      }
    }

    // Summary stats
    console.log('\n═══════════════════════════════════════════════════════');
    console.log(`📊 Total records across all tables: ${totalRecords}`);

    // Today's call stats
    const todayStats = await client.query(`
      SELECT
        COUNT(*)                                         AS total,
        COUNT(*) FILTER (WHERE mode='inbound')           AS inbound,
        COUNT(*) FILTER (WHERE mode='outbound')          AS outbound,
        COUNT(*) FILTER (WHERE mode='missed')            AS missed,
        SUM(duration)                                    AS total_seconds,
        ROUND(AVG(duration) FILTER (WHERE duration > 0)) AS avg_duration
      FROM call_logs
      WHERE created_at >= CURRENT_DATE
    `);
    const ts = todayStats.rows[0];
    console.log('\n📞 Today\'s Call Summary:');
    console.log(`   Total    : ${ts.total}  |  Inbound: ${ts.inbound}  |  Outbound: ${ts.outbound}  |  Missed: ${ts.missed}`);
    console.log(`   Total Duration: ${Math.floor((ts.total_seconds||0)/60)} min  |  Avg: ${ts.avg_duration||0} sec`);

    // Campaign summary
    const campStats = await client.query(`
      SELECT type, status, COUNT(*) as count
      FROM campaigns GROUP BY type, status ORDER BY type, status
    `);
    console.log('\n📢 Campaign Summary:');
    console.table(campStats.rows);

    // Wallet balance
    const wallets = await client.query(`SELECT name, wallet_balance, per_minute_rate FROM companies`);
    console.log('\n💰 Wallet Balances:');
    console.table(wallets.rows);

    console.log('\n✅ Verification complete. Database is ready.\n');
    console.log('🔑 Login: http://localhost:3000');
    console.log('   admin@techrecruit.in / Admin@123\n');

  } catch (err) {
    console.error('❌ Verification error:', err.message);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

verify();
