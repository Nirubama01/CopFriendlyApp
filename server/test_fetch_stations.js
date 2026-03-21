const axios = require('axios');
const jwt = require('jsonwebtoken');

const token = jwt.sign({ id: 1, name: 'System Admin', role: 'admin' }, 'CopFriendlySuperSecret123');

axios.get('http://localhost:5000/api/admin/stations', {
  headers: { Authorization: `Bearer ${token}` }
})
.then(res => console.log('FETCH STATIONS SUCCESS:', res.data))
.catch(err => console.error('FETCH STATIONS ERROR:', err.response ? err.response.data : err.message));
