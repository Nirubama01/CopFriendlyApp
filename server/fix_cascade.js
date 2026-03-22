const { query } = require('./src/db');
async function fix() {
  try {
    // Drop all foreign keys that link down from Citizen
    const toDrop = [
      { t: 'COMPLAINT', sql: `ALTER TABLE COMPLAINT DROP CONSTRAINT (SELECT constraint_name FROM user_constraints WHERE table_name = 'COMPLAINT' AND constraint_type = 'R' AND r_constraint_name IN (SELECT constraint_name FROM user_constraints WHERE table_name = 'CITIZEN' AND constraint_type='P'))` },
      { t: 'FIR', sql: `ALTER TABLE FIR DROP CONSTRAINT (SELECT constraint_name FROM user_constraints WHERE table_name = 'FIR' AND constraint_type = 'R' AND r_constraint_name IN (SELECT constraint_name FROM user_constraints WHERE table_name = 'COMPLAINT' AND constraint_type='P'))` },
      { t: 'EMERGENCY_REQUEST', sql: `ALTER TABLE EMERGENCY_REQUEST DROP CONSTRAINT (SELECT constraint_name FROM user_constraints WHERE table_name = 'EMERGENCY_REQUEST' AND constraint_type = 'R' AND r_constraint_name IN (SELECT constraint_name FROM user_constraints WHERE table_name = 'CITIZEN' AND constraint_type='P'))` },
    ];
    
    for (const d of toDrop) {
      try {
        const cRes = await query(`
          SELECT constraint_name FROM user_constraints 
          WHERE table_name = '${d.t}' AND constraint_type = 'R' 
          AND r_constraint_name IN (
            SELECT constraint_name FROM user_constraints 
            WHERE table_name = '${d.t === 'FIR' ? 'COMPLAINT' : 'CITIZEN'}' AND constraint_type='P'
          )
        `);
        for (const row of cRes.rows) {
          console.log(`Dropping ${row.CONSTRAINT_NAME} from ${d.t}`);
          await query(`ALTER TABLE ${d.t} DROP CONSTRAINT ${row.CONSTRAINT_NAME}`);
        }
      } catch (err) {
        console.log(`Skip dropping on ${d.t}: ${err.message}`);
      }
    }

    console.log('Purging orphans...');
    await query(`DELETE FROM FIR WHERE COMPLAINT_ID NOT IN (SELECT COMPLAINT_ID FROM COMPLAINT)`);
    await query(`DELETE FROM COMPLAINT WHERE CITIZEN_ID NOT IN (SELECT CITIZEN_ID FROM CITIZEN)`);
    await query(`DELETE FROM EMERGENCY_REQUEST WHERE CITIZEN_ID NOT IN (SELECT CITIZEN_ID FROM CITIZEN)`);

    console.log('Adding ON DELETE CASCADE...');
    await query(`ALTER TABLE COMPLAINT ADD CONSTRAINT fk_complaint_citizen FOREIGN KEY (CITIZEN_ID) REFERENCES CITIZEN(CITIZEN_ID) ON DELETE CASCADE`);
    await query(`ALTER TABLE FIR ADD CONSTRAINT fk_fir_complaint FOREIGN KEY (COMPLAINT_ID) REFERENCES COMPLAINT(COMPLAINT_ID) ON DELETE CASCADE`);
    await query(`ALTER TABLE EMERGENCY_REQUEST ADD CONSTRAINT fk_sos_citizen FOREIGN KEY (CITIZEN_ID) REFERENCES CITIZEN(CITIZEN_ID) ON DELETE CASCADE`);
    
    console.log("Constraints added successfully!");
  } catch(e) {
    console.error("Error:", e);
  }
  process.exit(0);
}
fix();
