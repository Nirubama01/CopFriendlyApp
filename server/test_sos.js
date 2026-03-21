const axios = require('axios');
const jwt = require('jsonwebtoken');

const token = jwt.sign({ id: 2, name: 'Citizen Joe', role: 'citizen' }, 'CopFriendlySuperSecret123');

axios.post('http://localhost:5000/api/complaints/sos', {}, {
  headers: { Authorization: `Bearer ${token}` }
})
.then(res => console.log('POST SOS SUCCESS:', res.data))
.catch(err => console.error('POST SOS ERROR:', err.response ? err.response.data : err.message));

axios.get('http://localhost:5000/api/complaints/sos/history', {
  headers: { Authorization: `Bearer ${token}` }
})
.then(res => console.log('GET SOS HISTORY SUCCESS:', res.data))
.catch(err => console.error('GET SOS HISTORY ERROR:', err.response ? err.response.data : err.message));
