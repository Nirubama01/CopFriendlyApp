const { query } = require('./src/db');
async function run() {
  console.log('--- CITIZENS ---');
  const c = await query(`SELECT * FROM Citizen`);
  console.log(c.rows);

  console.log('--- COMPLAINTS ---');
  const comp = await query(`SELECT * FROM Complaint`);
  console.log(comp.rows);

  console.log('--- FIRs ---');
  const f = await query(`SELECT * FROM FIR`);
  console.log(f.rows);

  process.exit(0);
}
run();
