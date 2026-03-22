const { query } = require('./src/db');

async function testCascade() {
  try {
    // 1. Insert a test citizen
    const t = new Date().getTime();
    await query(`INSERT INTO Citizen (Citizen_ID, Name, Phone, Address, PasswordHash, Is_Deleted) VALUES (Citizen_seq.NEXTVAL, 'Test Casc', '999${t.toString().slice(-7)}', 'Test Addr', 'hash', 0)`);
    console.log('Inserted citizen');
    
    // Get the citizen ID
    const cRes = await query(`SELECT Citizen_ID FROM Citizen WHERE Name = 'Test Casc' ORDER BY Citizen_ID DESC FETCH FIRST 1 ROWS ONLY`);
    const citizenId = cRes.rows[0].CITIZEN_ID;
    console.log('Got Citizen ID:', citizenId);

    // 2. Insert a complaint referencing the citizen
    await query(`INSERT INTO Complaint (Complaint_ID, Citizen_ID, Complaint_Type, Status, Details) VALUES (Complaint_seq.NEXTVAL, :cid, 'Test', 'Pending', 'Test complaint')`, { cid: citizenId });
    console.log('Inserted complaint');

    // Get the complaint ID
    const compRes = await query(`SELECT Complaint_ID FROM Complaint WHERE Citizen_ID = :cid`, { cid: citizenId });
    const complaintId = compRes.rows[0].COMPLAINT_ID;
    console.log('Got Complaint ID:', complaintId);

    // 3. Delete the citizen
    console.log('Deleting citizen...');
    await query(`DELETE FROM Citizen WHERE Citizen_ID = :cid`, { cid: citizenId });
    
    // 4. Verify complaint is gone
    const verifyRes = await query(`SELECT COUNT(*) as count FROM Complaint WHERE Complaint_ID = :compid`, { compid: complaintId });
    if (verifyRes.rows[0].COUNT === 0) {
      console.log('VERIFICATION SUCCESS: ON DELETE CASCADE worked. Complaint was automatically deleted.');
    } else {
      console.error('VERIFICATION FAILED: Complaint still exists!');
    }
  } catch (err) {
    console.error('Test error:', err);
  }
  process.exit(0);
}

testCascade();
