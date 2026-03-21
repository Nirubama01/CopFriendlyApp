const { query } = require('./src/db');

async function test() {
  try {
    const res = await query("SELECT table_name FROM user_tables");
    console.log("Tables:", res.rows.map(r => Object.values(r)[0]));
  } catch(e) {
    console.error(e);
  }
}
test();
