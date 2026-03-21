require('./db');
const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const authRoutes = require('./routes/auth');
const citizenRoutes = require('./routes/citizen');
const policeRoutes = require('./routes/police');
const adminRoutes = require('./routes/admin');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ message: 'Cop Friendly App API running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/complaints', citizenRoutes);
app.use('/api/police', policeRoutes);
app.use('/api/admin', adminRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

