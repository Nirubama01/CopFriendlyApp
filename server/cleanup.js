const { query } = require('./src/db');

(async () => {
  try {
    console.log('Cleaning up orphaned records...');
    
    // Delete FIRs linked to orphaned Complaints
    await query(`DELETE FROM FIR WHERE Complaint_ID IN (SELECT Complaint_ID FROM Complaint WHERE Citizen_ID IS NULL)`);
    
    // Delete Complaint_Logs linked to orphaned Complaints
    await query(`DELETE FROM Complaint_Log WHERE Complaint_ID IN (SELECT Complaint_ID FROM Complaint WHERE Citizen_ID IS NULL)`);
    
    // Delete the orphaned Complaints themselves
    await query(`DELETE FROM Complaint WHERE Citizen_ID IS NULL`);
    
    // Delete orphaned Emergency Requests
    await query(`DELETE FROM Emergency_Request WHERE Citizen_ID IS NULL`);
    
    console.log('Cleanup complete!');
  } catch (err) {
    console.error('Error:', err.message);
  }
  process.exit(0);
})();
