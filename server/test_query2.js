const db = require('./src/db');
async function run() {
  try {
    const f = await db.query(`SELECT Officer_ID, COUNT(*) as fir_count FROM FIR GROUP BY Officer_ID`);
    console.log("OK F", f.rows);
  } catch(e) { console.log("ERR F", e.message); }
  
  const jwt = require('jsonwebtoken');
  const token = jwt.sign({id:1,role:'admin'}, 'CopFriendlySuperSecret123');
  const headers = { Authorization: 'Bearer ' + token };
  
  try {
    const r = await fetch('http://localhost:5000/api/admin/reports', {headers});
    console.log('REPORTS', r.status, await r.text());
  } catch(e) { console.log('REQ ERR', e.message); }
  
  try {
    const r = await fetch('http://localhost:5000/api/admin/firs', {headers});
    console.log('FIRS', r.status, await r.text());
  } catch(e) { console.log('REQ ERR', e.message); }
  process.exit();
}
run();
