const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { query } = require('../db');
const {
  registerCitizen,
  loginCitizen,
  loginOfficer,
} = require('../inMemoryStore');

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || 'cop-friendly-dev-jwt-secret';

function isOracleConfigured() {
  const user = process.env.ORACLE_USER?.trim();
  const pass = process.env.ORACLE_PASSWORD?.trim();
  const connect = process.env.ORACLE_CONNECT_STRING?.trim();
  return Boolean(user && pass && connect);
}

function isDbConnectionError(err) {
  const code = String(err?.code || '');
  return code.startsWith('NJS') || code.startsWith('ORA');
}

router.post('/register', async (req, res) => {
  const { name, phone, address, password } = req.body;
  if (!name || !phone || !password) {
    return res.status(400).json({ message: 'Missing required fields' });
  }

  try {
    if (!isOracleConfigured()) {
      await registerCitizen({ name, phone, address, password });
      return res.status(201).json({ message: 'Registered successfully' });
    }

    const hashed = await bcrypt.hash(password, 10);
    await query(
      `INSERT INTO Citizen (Citizen_ID, Name, Phone, Address, PasswordHash)
       VALUES (Citizen_seq.NEXTVAL, :name, :phone, :address, :passwordHash)`,
      { name, phone, address, passwordHash: hashed }
    );

    return res.status(201).json({ message: 'Registered successfully' });
  } catch (err) {
    console.error(err);
    if (isDbConnectionError(err)) {
      try {
        await registerCitizen({ name, phone, address, password });
        return res.status(201).json({ message: 'Registered successfully' });
      } catch (fallbackErr) {
        if (fallbackErr.statusCode) {
          return res.status(fallbackErr.statusCode).json({ message: fallbackErr.message });
        }
      }
    }
    if (err.statusCode) return res.status(err.statusCode).json({ message: err.message });
    res.status(500).json({ message: 'Registration failed' });
  }
});

router.post('/login', async (req, res) => {
  const { phone, password, role } = req.body;
  const oracleOn = isOracleConfigured();

  try {
    if (!oracleOn && role !== 'police' && role !== 'admin') {
      const citizen = await loginCitizen({ phone, password });
      if (!citizen) return res.status(401).json({ message: 'Invalid credentials' });

      const token = jwt.sign(
        { id: citizen.id, name: citizen.name, role: 'citizen' },
        JWT_SECRET,
        { expiresIn: '8h' }
      );
      return res.json({ token, user: { id: citizen.id, name: citizen.name, role: 'citizen' } });
    }

    if (role === 'police') {
      if (!oracleOn) {
        const officer = await loginOfficer(phone, password);
        if (!officer) {
          // Default dev police login when no DB is configured
          if (phone === '9000000000' && password === 'Police@123') {
            const token = jwt.sign(
              { id: 999, name: 'Default Officer', role: 'police' },
              JWT_SECRET,
              { expiresIn: '8h' }
            );
            return res.json({
              token,
              user: { id: 999, name: 'Default Officer', role: 'police' },
            });
          }
          return res.status(401).json({ message: 'Invalid credentials' });
        }
        const token = jwt.sign(
          { id: officer.officerId, name: officer.name, role: 'police' },
          JWT_SECRET,
          { expiresIn: '8h' }
        );
        return res.json({ token, user: { id: officer.officerId, name: officer.name, role: 'police' } });
      }
      try {
        const result = await query(
          `SELECT Officer_ID as id, Name, Rank, PasswordHash
           FROM Police_Officer WHERE Phone = :phone`,
          { phone }
        );
        const user = result.rows[0];
        if (!user) return res.status(401).json({ message: 'Invalid credentials' });

        const ok = await bcrypt.compare(password, user.PASSWORDHASH);
        if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

        const token = jwt.sign(
          { id: user.ID, name: user.NAME, role: 'police' },
          JWT_SECRET,
          { expiresIn: '8h' }
        );
        return res.json({ token, user: { id: user.ID, name: user.NAME, role: 'police' } });
      } catch (err) {
        if (!isDbConnectionError(err)) throw err;
        const officer = await loginOfficer(phone, password);
        if (officer) {
          const token = jwt.sign(
            { id: officer.officerId, name: officer.name, role: 'police' },
            JWT_SECRET,
            { expiresIn: '8h' }
          );
          return res.json({ token, user: { id: officer.officerId, name: officer.name, role: 'police' } });
        }
        if (phone === '9000000000' && password === 'Police@123') {
          const token = jwt.sign(
            { id: 999, name: 'Default Officer', role: 'police' },
            JWT_SECRET,
            { expiresIn: '8h' }
          );
          return res.json({
            token,
            user: { id: 999, name: 'Default Officer', role: 'police' },
          });
        }
        return res.status(401).json({ message: 'Invalid credentials' });
      }
    }

    if (role === 'admin') {
      // Always allow the built-in dev admin.
      if (phone === 'admin' && password === 'Cop@Admin123') {
        const token = jwt.sign(
          { id: 1, name: 'System Admin', role: 'admin' },
          JWT_SECRET,
          { expiresIn: '8h' }
        );
        return res.json({
          token,
          user: { id: 1, name: 'System Admin', role: 'admin' },
        });
      }

      if (!oracleOn) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const result = await query(
        `SELECT Admin_ID as id, Name, PasswordHash FROM Admin_User WHERE Username = :phone`,
        { phone }
      );
      const user = result.rows[0];
      if (!user) return res.status(401).json({ message: 'Invalid credentials' });
      const ok = await bcrypt.compare(password, user.PASSWORDHASH);
      if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

      const token = jwt.sign(
        { id: user.ID, name: user.NAME, role: 'admin' },
        JWT_SECRET,
        { expiresIn: '8h' }
      );
      return res.json({ token, user: { id: user.ID, name: user.NAME, role: 'admin' } });
    }

    if (!oracleOn) {
      const citizen = await loginCitizen({ phone, password });
      if (!citizen) return res.status(401).json({ message: 'Invalid credentials' });
      const token = jwt.sign(
        { id: citizen.id, name: citizen.name, role: 'citizen' },
        JWT_SECRET,
        { expiresIn: '8h' }
      );
      return res.json({ token, user: { id: citizen.id, name: citizen.name, role: 'citizen' } });
    }

    try {
      const result = await query(
        `SELECT Citizen_ID as id, Name, Phone, PasswordHash FROM Citizen WHERE Phone = :phone`,
        { phone }
      );
      const user = result.rows[0];
      if (!user) return res.status(401).json({ message: 'Invalid credentials' });

      const ok = await bcrypt.compare(password, user.PASSWORDHASH);
      if (!ok) return res.status(401).json({ message: 'Invalid credentials' });

      const token = jwt.sign(
        { id: user.ID, name: user.NAME, role: 'citizen' },
        JWT_SECRET,
        { expiresIn: '8h' }
      );
      return res.json({ token, user: { id: user.ID, name: user.NAME, role: 'citizen' } });
    } catch (err) {
      if (!isDbConnectionError(err)) throw err;
      const citizen = await loginCitizen({ phone, password });
      if (!citizen) return res.status(401).json({ message: 'Invalid credentials' });
      const token = jwt.sign(
        { id: citizen.id, name: citizen.name, role: 'citizen' },
        JWT_SECRET,
        { expiresIn: '8h' }
      );
      return res.json({ token, user: { id: citizen.id, name: citizen.name, role: 'citizen' } });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Login failed' });
  }
});

module.exports = router;

