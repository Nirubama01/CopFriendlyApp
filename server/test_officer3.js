const { query } = require('./src/db');
const bcrypt = require('bcryptjs');

async function testAdd() {
  try {
    const hash = await bcrypt.hash('password123', 10);
    console.log("Adding officer with null station...");
    await query(
      `INSERT INTO Police_Officer (Officer_ID, Name, Rank, Station_ID, Phone, PasswordHash)
       VALUES (Officer_seq.NEXTVAL, :name, :rank, :stationId, :phone, :hash)`,
      { name: 'John Doe', rank: 'Constable', stationId: null, phone: '555-0002', hash }
    );
    console.log("Success");
  } catch(e) {
    console.error("DB ERROR MSG:", e.message);
  }
}
testAdd();
