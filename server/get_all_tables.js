const { query } = require('./src/db');
const fs = require('fs');

async function test() {
  try {
    const res = await query("SELECT table_name FROM user_tables");
    const tables = res.rows.map(r => r.TABLE_NAME);
    fs.writeFileSync('all_tables.json', JSON.stringify(tables, null, 2));
    console.log("Wrote all_tables.json", tables);
  } catch(e) {
    console.error(e);
  }
}
test();
