const { query } = require('./src/db');
const fs = require('fs');

async function test() {
  try {
    const res = await query("SELECT table_name FROM user_tables WHERE table_name IN ('EMERGENCY_REQUEST', 'POLICE_STATION', 'SOS_SEQ', 'STATION_SEQ')");
    const seq = await query("SELECT sequence_name FROM user_sequences WHERE sequence_name IN ('SOS_SEQ', 'STATION_SEQ')");
    const cols = await query("SELECT column_name FROM user_tab_columns WHERE table_name = 'EMERGENCY_REQUEST'");

    const out = {
      tables: res.rows,
      sequences: seq.rows,
      columns: cols.rows,
    };
    fs.writeFileSync('schema_out.json', JSON.stringify(out, null, 2));
    console.log("Wrote to schema_out.json");
  } catch(e) {
    console.error(e);
  }
}
test();
