const { query } = require('./src/db');

async function testQueries() {
  try {
    console.log("Testing Q1...");
    await query(`SELECT Status, COUNT(*) as count FROM Complaint GROUP BY Status`);
    console.log("Q1 OK");
  } catch(e) { console.error("Q1 failed", e.message); }

  try {
    console.log("Testing Q2...");
    await query(`SELECT Officer_ID, COUNT(*) as fir_count FROM FIR GROUP BY Officer_ID`);
    console.log("Q2 OK");
  } catch(e) { console.error("Q2 failed", e.message); }

  try {
    console.log("Testing Q3...");
    await query(`SELECT
         COUNT(*) as total_complaints,
         SUM(CASE WHEN Status = 'Pending' THEN 1 ELSE 0 END) as pending_cases,
         SUM(CASE WHEN UPPER(Status) IN ('RESOLVED','CLOSED') THEN 1 ELSE 0 END) as resolved_cases,
         (SELECT COUNT(*) FROM Police_Officer) as officers_count
       FROM Complaint`);
    console.log("Q3 OK");
  } catch(e) { console.error("Q3 failed", e.message); }
}

testQueries();
