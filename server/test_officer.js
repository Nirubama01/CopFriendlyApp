const axios = require('axios');
const jwt = require('jsonwebtoken');

const token = jwt.sign({ id: 1, name: 'System Admin', role: 'admin' }, 'CopFriendlySuperSecret123');

axios.post('http://localhost:5000/api/admin/officer', {
  name: "John Doe",
  rank: "Constable",
  stationId: 1,
  phone: "555-0001",
  password: "password123"
}, {
  headers: { Authorization: `Bearer ${token}` }
})
.then(res => console.log('OFFICER SUCCESS:', res.data))
.catch(err => console.error('OFFICER ERROR:', err.response ? err.response.data : err.message));
