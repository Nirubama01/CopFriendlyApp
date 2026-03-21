const oracledb = require('oracledb');
const dotenv = require('dotenv');

dotenv.config();

oracledb.outFormat = oracledb.OUT_FORMAT_OBJECT;

async function getConnection() {
  return oracledb.getConnection({
    user: process.env.ORACLE_USER,
    password: process.env.ORACLE_PASSWORD,
    connectString: process.env.ORACLE_CONNECT_STRING,
  });
}

async function query(sql, binds = [], options = {}) {
  let connection;
  try {
    connection = await getConnection();
    const result = await connection.execute(sql, binds, {
      autoCommit: true,
      ...options,
    });
    return result;
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (err) {
        console.error('Error closing Oracle connection', err);
      }
    }
  }
}

async function testConnection() {
  if (!process.env.ORACLE_USER) return; // Skip if Oracle is turned off in .env

  let connection;
  try {
    connection = await getConnection();
    console.log("Connected to Oracle Database ✅");
  } catch (err) {
    console.error("DB Error:", err.message);
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (e) { }
    }
  }
}

// Run the connection test immediately
testConnection();

module.exports = {
  query,
  getConnection
};

