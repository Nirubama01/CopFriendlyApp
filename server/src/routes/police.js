const express = require('express');
const { query } = require('../db');
const auth = require('../middleware/auth');
const {
  listComplaintsForPolice,
  createFir,
  updateFirStatus,
  listSOSForPolice,
  actOnSOS,
} = require('../inMemoryStore');

const router = express.Router();

function isOracleConfigured() {
  const user = process.env.ORACLE_USER?.trim();
  const pass = process.env.ORACLE_PASSWORD?.trim();
  const connect = process.env.ORACLE_CONNECT_STRING?.trim();
  return Boolean(user && pass && connect);
}

function isDbError(err) {
  const code = String(err?.code || '');
  return code.startsWith('NJS') || code.startsWith('ORA');
}

router.get('/complaints', auth('police'), async (req, res) => {
  try {
    if (!isOracleConfigured()) {
      return res.json(listComplaintsForPolice());
    }
    const result = await query(
      `SELECT c.Complaint_ID, c.Complaint_Type, c.Status, c.Details,
              ct.Name as Citizen_Name, ct.Phone as Citizen_Phone,
              f.FIR_ID
       FROM Complaint c
       JOIN Citizen ct ON c.Citizen_ID = ct.Citizen_ID
       LEFT JOIN FIR f ON f.Complaint_ID = c.Complaint_ID`
    );
    res.json(result.rows);
  } catch (err) {
    if (isDbError(err)) {
      return res.json(listComplaintsForPolice());
    }
    console.error(err);
    res.status(500).json({ message: 'Could not fetch complaints' });
  }
});

router.post('/fir', auth('police'), async (req, res) => {
  const officerId = req.user.id;
  const { complaintId, details } = req.body;

  try {
    if (!isOracleConfigured()) {
      const firId = createFir({ complaintId, officerId, details });
      if (!firId) return res.status(404).json({ message: 'Complaint not found' });
      return res.status(201).json({ message: 'FIR created successfully' });
    }
    await query(
      `INSERT INTO FIR (FIR_ID, Complaint_ID, Officer_ID, FIR_Date, Details)
       VALUES (FIR_seq.NEXTVAL, :complaintId, :officerId, SYSTIMESTAMP, :details)`,
      { complaintId, officerId, details }
    );

    await query(
      `UPDATE Complaint SET Status = 'FIR Registered' WHERE Complaint_ID = :complaintId`,
      { complaintId }
    );

    res.status(201).json({ message: 'FIR created successfully' });
  } catch (err) {
    if (isDbError(err)) {
      const firId = createFir({ complaintId, officerId, details });
      if (!firId) return res.status(404).json({ message: 'Complaint not found' });
      return res.status(201).json({ message: 'FIR created successfully' });
    }
    console.error(err);
    res.status(500).json({ message: 'Could not create FIR' });
  }
});

router.put('/fir/:id', auth('police'), async (req, res) => {
  const { id } = req.params;
  const officerId = req.user.id;
  const { status } = req.body;

  try {
    if (!isOracleConfigured()) {
      const ok = updateFirStatus({ firId: id, officerId, status });
      if (!ok) return res.status(404).json({ message: 'FIR not found' });
      return res.json({ message: 'FIR status updated' });
    }
    await query(
      `UPDATE Complaint
       SET Status = :status
       WHERE Complaint_ID = (
         SELECT Complaint_ID FROM FIR WHERE FIR_ID = :id AND Officer_ID = :officerId
       )`,
      { status, id: Number(id), officerId }
    );
    res.json({ message: 'FIR status updated' });
  } catch (err) {
    if (isDbError(err)) {
      const ok = updateFirStatus({ firId: id, officerId, status });
      if (!ok) return res.status(404).json({ message: 'FIR not found' });
      return res.json({ message: 'FIR status updated' });
    }
    console.error(err);
    res.status(500).json({ message: 'Could not update FIR status' });
  }
});

router.get('/sos', auth('police'), async (req, res) => {
  try {
    if (!isOracleConfigured()) {
      return res.json(listSOSForPolice());
    }
    const result = await query(
      `SELECT
         e.SOS_ID,
         e.Citizen_ID,
         c.Name as Citizen_Name,
         c.Phone as Citizen_Phone,
         e.Time,
         e.Status
       FROM Emergency_Request e
       JOIN Citizen c ON c.Citizen_ID = e.Citizen_ID
       ORDER BY e.Time DESC`
    );
    res.json(result.rows);
  } catch (err) {
    if (isDbError(err)) {
      return res.json(listSOSForPolice());
    }
    console.error(err);
    res.status(500).json({ message: 'Could not fetch SOS requests' });
  }
});

router.put('/sos/:id', auth('police'), async (req, res) => {
  const { id } = req.params;
  const { actionNotes } = req.body;
  try {
    if (!isOracleConfigured()) {
      const ok = actOnSOS({ sosId: id, actionNotes });
      if (!ok) return res.status(404).json({ message: 'SOS not found' });
      return res.json({ message: 'SOS action recorded' });
    }
    await query(
      `UPDATE Emergency_Request
       SET Status = 'Action Taken', Action_Notes = :actionNotes, Acted_At = SYSTIMESTAMP
       WHERE SOS_ID = :id`,
      { actionNotes, id: Number(id) }
    );
    res.json({ message: 'SOS action recorded' });
  } catch (err) {
    if (isDbError(err)) {
      const ok = actOnSOS({ sosId: id, actionNotes });
      if (!ok) return res.status(404).json({ message: 'SOS not found' });
      return res.json({ message: 'SOS action recorded' });
    }
    console.error(err);
    res.status(500).json({ message: 'Could not update SOS action' });
  }
});

module.exports = router;

