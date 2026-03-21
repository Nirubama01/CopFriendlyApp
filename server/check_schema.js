const { query } = require('./src/db');

async function test() {
  try {
    const res = await query("SELECT table_name FROM user_tables WHERE table_name IN ('EMERGENCY_REQUEST', 'POLICE_STATION', 'SOS_SEQ', 'STATION_SEQ')");
    console.log("Tables found:", res.rows);
    
    // Also check sequences
    const seq = await query("SELECT sequence_name FROM user_sequences WHERE sequence_name IN ('SOS_SEQ', 'STATION_SEQ')");
    console.log("Sequences found:", seq.rows);
    
    // Check columns of Emergency_Request
    const cols = await query("SELECT column_name FROM user_tab_columns WHERE table_name = 'EMERGENCY_REQUEST'");
    console.log("Emergency_Request Columns:", cols.rows);
  } catch(e) {
    console.error(e);
  }
}
test();
