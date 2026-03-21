const { query } = require('./src/db');

async function fixEmergencyTable() {
  try {
    // Add missing columns if they don't exist
    // we use try-catch for each in case some exist
    try {
      await query("ALTER TABLE EMERGENCY_REQUEST ADD Status VARCHAR2(40) DEFAULT 'Pending'");
      console.log('Added Status column');
    } catch(e) { console.error('Status col error (might exist):', e.message); }
    
    try {
      await query("ALTER TABLE EMERGENCY_REQUEST ADD Action_Notes VARCHAR2(1000)");
      console.log('Added Action_Notes column');
    } catch(e) { console.error('Action_Notes col error:', e.message); }

    try {
      await query("ALTER TABLE EMERGENCY_REQUEST ADD Acted_At TIMESTAMP");
      console.log('Added Acted_At column');
    } catch(e) { console.error('Acted_At col error:', e.message); }
    
    console.log("Database schema fix applied for Emergency_Request");
  } catch (err) {
    console.error(err);
  }
}

fixEmergencyTable();
