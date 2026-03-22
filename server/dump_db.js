const { query } = require('./src/db');
const fs = require('fs');

async function run() {
  try {
    const citizens = await query(`SELECT * FROM Citizen`);
    const complaints = await query(`SELECT * FROM Complaint`);
    const firs = await query(`SELECT * FROM FIR`);
    fs.writeFileSync('dump.json', JSON.stringify({ 
      citizens: citizens.rows, 
      complaints: complaints.rows, 
      firs: firs.rows 
    }, null, 2));
    console.log('Saved to dump.json');
  } catch(e) {
    console.error(e);
  }
  process.exit(0);
}
run();
