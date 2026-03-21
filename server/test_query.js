const db = require('./src/db');
async function run() {
  try {
    console.log("Q1");
    const m = await db.query(`
      SELECT
         COUNT(*) as total_complaints,
         SUM(CASE WHEN Status = 'Pending' THEN 1 ELSE 0 END) as pending_cases,
         SUM(CASE WHEN UPPER(Status) IN ('RESOLVED','CLOSED') THEN 1 ELSE 0 END) as resolved_cases,
         (SELECT COUNT(*) FROM Police_Officer) as officers_count
       FROM Complaint`);
    console.log("OK M", m.rows);
  } catch (e) {
    console.log("ERR M", e.message);
  }

  try {
    console.log("Q2");
    const c = await db.query(`SELECT Status, COUNT(*) as count FROM Complaint GROUP BY Status`);
    console.log("OK C", c.rows);
  } catch (e) {
    console.log("ERR C", e.message);
  }

  process.exit();
}
run();
