const axios = require('axios');
const jwt = require('jsonwebtoken');

const token = jwt.sign({ id: 1, name: 'System Admin', role: 'admin' }, 'CopFriendlySuperSecret123');

axios.post('http://localhost:5000/api/admin/station', {
  name: "HQ Station",
  location: "Downtown Main St"
}, {
  headers: { Authorization: `Bearer ${token}` }
})
.then(res => console.log('STATION SUCCESS:', res.data))
.catch(err => console.error('STATION ERROR:', err.response ? err.response.data : err.message));
