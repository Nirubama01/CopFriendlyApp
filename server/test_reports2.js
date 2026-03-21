const { query } = require('./src/db');
const fs = require('fs');

async function testQueries() {
  const out = [];
  try { out.push("Q3 OK"); await query(`SELECT
         COUNT(*) as TOTAL_COMPLAINTS,
         SUM(CASE WHEN Status = 'Pending' THEN 1 ELSE 0 END) as PENDING_CASES,
         SUM(CASE WHEN UPPER(Status) IN ('RESOLVED','CLOSED') THEN 1 ELSE 0 END) as RESOLVED_CASES
       FROM Complaint`); } catch(e) { out.push("Q3: " + e.message); }
  fs.writeFileSync('reports_out.txt', out.join('\n'));
}

testQueries();
