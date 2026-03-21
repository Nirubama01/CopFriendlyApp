const express = require('express');
const { query } = require('../db');
const auth = require('../middleware/auth');
const {
  createComplaint,
  listComplaintsByCitizenId,
  sendSOS,
  listSOSByCitizenId,
} = require('../inMemoryStore');

const router = express.Router();

function isOracleConfigured() {
  const user = process.env.ORACLE_USER?.trim();
  const pass = process.env.ORACLE_PASSWORD?.trim();
  const connect = process.env.ORACLE_CONNECT_STRING?.trim();
  return Boolean(user && pass && connect);
}

router.post('/', auth('citizen'), async (req, res) => {
  const citizenId = req.user.id;
  const { complaintType, details } = req.body;

  try {
    if (!isOracleConfigured()) {
      createComplaint({ citizenId, complaintType, details });
      return res.status(201).json({ message: 'Complaint filed successfully' });
    }

    await query(
      `INSERT INTO Complaint (Complaint_ID, Citizen_ID, Complaint_Type, Status, Details)
       VALUES (Complaint_seq.NEXTVAL, :citizenId, :complaintType, 'Pending', :details)`,
      { citizenId, complaintType, details }
    );
    res.status(201).json({ message: 'Complaint filed successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not file complaint' });
  }
});

router.get('/:citizenId', auth('citizen'), async (req, res) => {
  const { citizenId } = req.params;
  if (parseInt(citizenId, 10) !== req.user.id) {
    return res.status(403).json({ message: 'Forbidden' });
  }

  try {
    if (!isOracleConfigured()) {
      const list = listComplaintsByCitizenId(citizenId);
      return res.json(
        list.map((c) => ({
          COMPLAINT_ID: c.complaintId,
          COMPLAINT_TYPE: c.complaintType,
          STATUS: c.status,
          DETAILS: c.details,
        }))
      );
    }

    const result = await query(
      `SELECT Complaint_ID, Complaint_Type, Status, Details
       FROM Complaint WHERE Citizen_ID = :citizenId`,
      { citizenId }
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not fetch complaints' });
  }
});

router.post('/sos', auth('citizen'), async (req, res) => {
  const citizenId = req.user.id;

  try {
    if (!isOracleConfigured()) {
      sendSOS({ citizenId });
      return res.status(201).json({ message: 'SOS sent to nearest station' });
    }

    await query(
      `INSERT INTO Emergency_Request (SOS_ID, Citizen_ID, Time, Status)
       VALUES (SOS_seq.NEXTVAL, :citizenId, SYSTIMESTAMP, 'Pending')`,
      { citizenId }
    );
    res.status(201).json({ message: 'SOS sent to nearest station' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not send SOS' });
  }
});

router.get('/sos/history', auth('citizen'), async (req, res) => {
  const citizenId = req.user.id;
  try {
    if (!isOracleConfigured()) {
      return res.json(listSOSByCitizenId(citizenId));
    }

    const result = await query(
      `SELECT SOS_ID, Time, Status, Action_Notes, Acted_At
       FROM Emergency_Request WHERE Citizen_ID = :citizenId
       ORDER BY Time DESC`,
      { citizenId }
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not fetch SOS history' });
  }
});

module.exports = router;

