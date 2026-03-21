const axios = require('axios');
const jwt = require('jsonwebtoken');

const token = jwt.sign({ id: 1, name: 'System Admin', role: 'admin' }, 'CopFriendlySuperSecret123');
const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

async function fetchAll() {
  try {
    const [
      officersRes,
      stationsRes,
      reportsRes,
      complaintsRes,
      firsRes,
    ] = await Promise.all([
      axios.get('http://localhost:5000/api/admin/officers', authHeaders),
      axios.get('http://localhost:5000/api/admin/stations', authHeaders),
      axios.get('http://localhost:5000/api/admin/reports', authHeaders),
      axios.get('http://localhost:5000/api/admin/complaints', authHeaders),
      axios.get('http://localhost:5000/api/admin/firs', authHeaders),
    ]);
    console.log("All Fetched successfully!");
  } catch(e) {
    console.error("FETCH ALL FAILED:", e.response ? e.response.data : e.message);
  }
}

fetchAll();
