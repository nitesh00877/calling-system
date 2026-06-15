const mysql = require("mysql2/promise");

// Create the MySQL connection pool
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT) || 3306,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  multipleStatements: true, // Needed for migrations
  waitForConnections: true,
  connectionLimit: 20,
  queueLimit: 0,
});

/**
 * Utility to convert PostgreSQL parameterized query syntax ($1, $2, etc.)
 * to MySQL (?) syntax and re-order parameters accordingly.
 */
function convertQuery(text, params) {
  if (!params || !params.length) {
    return { text, params };
  }
  const placeholderRegex = /\$(\d+)/g;
  const matchedIndices = [];
  const newText = text.replace(placeholderRegex, (match, number) => {
    const index = parseInt(number, 10) - 1;
    matchedIndices.push(index);
    return "?";
  });
  const newParams = matchedIndices.map(index => params[index]);
  return { text: newText, params: newParams };
}

/**
 * Wrap MySQL result to Postgres format { rows, rowCount }
 */
function wrapResult(rows) {
  if (Array.isArray(rows)) {
    return { rows, rowCount: rows.length };
  }
  return {
    rows: [],
    rowCount: rows ? rows.affectedRows || 0 : 0,
    insertId: rows ? rows.insertId : null,
  };
}

module.exports = {
  // Direct query on pool
  query: async (text, params) => {
    const converted = convertQuery(text, params);
    const [result] = await pool.query(converted.text, converted.params);
    return wrapResult(result);
  },

  // Get single connection client for transactions
  getClient: async () => {
    const connection = await pool.getConnection();
    
    // Create a mock PostgreSQL client
    const client = {
      query: async (text, params) => {
        const sql = text.trim();
        
        // Handle PostgreSQL transactions mapped to MySQL
        if (sql === "BEGIN") {
          await connection.beginTransaction();
          return wrapResult(null);
        } else if (sql === "COMMIT") {
          await connection.commit();
          return wrapResult(null);
        } else if (sql === "ROLLBACK") {
          await connection.rollback();
          return wrapResult(null);
        }
        
        const converted = convertQuery(text, params);
        const [result] = await connection.query(converted.text, converted.params);
        return wrapResult(result);
      },
      release: () => {
        connection.release();
      }
    };
    
    return client;
  },

  pool,
};