const { query } = require('./src/db');
const bcrypt = require('bcryptjs');

async function testAdd() {
  try {
    const hash = await bcrypt.hash('password123', 10);
    console.log("Adding officer...");
    await query(
      `INSERT INTO Police_Officer (Officer_ID, Name, Rank, Station_ID, Phone, PasswordHash)
       VALUES (Officer_seq.NEXTVAL, :name, :rank, :stationId, :phone, :hash)`,
      { name: 'John Doe', rank: 'Constable', stationId: 1, phone: '555-0001', hash }
    );
    console.log("Success");
  } catch(e) {
    console.error("DB ERROR:", e.message);
  }
}
testAdd();
