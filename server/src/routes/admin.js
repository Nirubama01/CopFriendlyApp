const express = require('express');
const { query } = require('../db');
const auth = require('../middleware/auth');
const bcrypt = require('bcryptjs');
const oracledb = require('oracledb');
const {
  addStation,
  listStations,
  updateStation,
  deleteStation,
  addOfficer,
  listOfficers,
  updateOfficer,
  deleteOfficer,
  getReports,
  listAllComplaints,
  listAllFirs,
  listCitizens,
  deleteCitizen,
} = require('../inMemoryStore');

const router = express.Router();

function isOracleConfigured() {
  const user = process.env.ORACLE_USER?.trim();
  const pass = process.env.ORACLE_PASSWORD?.trim();
  const connect = process.env.ORACLE_CONNECT_STRING?.trim();
  return Boolean(user && pass && connect);
}

router.post('/officer', auth('admin'), async (req, res) => {
  const { name, rank, stationId, phone, password } = req.body;
  try {
    if (!isOracleConfigured()) {
      await addOfficer({ name, rank, stationId, phone, password });
      return res.status(201).json({ message: 'Officer added' });
    }
    const hash = await bcrypt.hash(password, 10);
    await query(
      `INSERT INTO Police_Officer (Officer_ID, Name, Rank, Station_ID, Phone, PasswordHash)
       VALUES (Officer_seq.NEXTVAL, :name, :rank, :stationId, :phone, :hash)`,
      {
        name,
        rank,
        stationId: stationId ? Number(stationId) : { val: null, type: oracledb.NUMBER },
        phone,
        hash
      }
    );
    res.status(201).json({ message: 'Officer added' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not add officer' });
  }
});

router.get('/officers', auth('admin'), async (req, res) => {
  try {
    if (!isOracleConfigured()) {
      const list = listOfficers();
      return res.json(
        list.map((o) => ({
          OFFICER_ID: o.officerId,
          NAME: o.name,
          RANK: o.rank,
          STATION_ID: o.stationId,
          PHONE: o.phone,
        }))
      );
    }
    const result = await query(
      `SELECT Officer_ID, Name, Rank, Station_ID, Phone FROM Police_Officer`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not fetch officers' });
  }
});

router.post('/station', auth('admin'), async (req, res) => {
  const { name, location } = req.body;
  try {
    if (!isOracleConfigured()) {
      addStation({ name, location });
      return res.status(201).json({ message: 'Station added' });
    }
    await query(
      `INSERT INTO Police_Station (Station_ID, Name, Location)
       VALUES (Station_seq.NEXTVAL, :name, :location)`,
      { name, location }
    );
    res.status(201).json({ message: 'Station added' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not add station' });
  }
});

router.get('/stations', auth('admin'), async (req, res) => {
  try {
    if (!isOracleConfigured()) {
      const list = listStations();
      return res.json(
        list.map((s) => ({
          STATION_ID: s.stationId,
          NAME: s.name,
          LOCATION: s.location,
        }))
      );
    }
    const result = await query(
      `SELECT Station_ID, Name, Location FROM Police_Station ORDER BY Station_ID`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not fetch stations' });
  }
});

router.put('/station/:id', auth('admin'), async (req, res) => {
  const { id } = req.params;
  const { name, location } = req.body;
  try {
    if (!isOracleConfigured()) {
      const ok = updateStation({ stationId: id, name, location });
      if (!ok) return res.status(404).json({ message: 'Station not found' });
      return res.json({ message: 'Station updated' });
    }
    await query(
      `UPDATE Police_Station
       SET Name = :name, Location = :location
       WHERE Station_ID = :id`,
      { name, location, id: Number(id) }
    );
    res.json({ message: 'Station updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not update station' });
  }
});

router.delete('/station/:id', auth('admin'), async (req, res) => {
  const { id } = req.params;
  try {
    if (!isOracleConfigured()) {
      const ok = deleteStation(id);
      if (!ok) return res.status(404).json({ message: 'Station not found' });
      return res.json({ message: 'Station deleted' });
    }
    await query(`UPDATE Police_Officer SET Station_ID = NULL WHERE Station_ID = :id`, { id: Number(id) });
    await query(`DELETE FROM Police_Station WHERE Station_ID = :id`, { id: Number(id) });
    res.json({ message: 'Station deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not delete station' });
  }
});

router.get('/reports', auth('admin'), async (req, res) => {
  try {
    if (!isOracleConfigured()) {
      const data = getReports();
      return res.json({
        complaints: data.complaints,
        firs: data.firs,
        metrics: data.metrics,
      });
    }
    const complaints = await query(`SELECT Status, COUNT(*) as count FROM Complaint GROUP BY Status`);
    const firs = await query(
      `SELECT Officer_ID, COUNT(*) as fir_count
       FROM FIR GROUP BY Officer_ID`
    );
    const pOfficers = await query(`SELECT COUNT(*) as OFFICERS_COUNT FROM Police_Officer`);
    const metrics = await query(
      `SELECT
         COUNT(*) as TOTAL_COMPLAINTS,
         SUM(CASE WHEN Status = 'Pending' THEN 1 ELSE 0 END) as PENDING_CASES,
         SUM(CASE WHEN UPPER(Status) IN ('RESOLVED','CLOSED') THEN 1 ELSE 0 END) as RESOLVED_CASES
       FROM Complaint`
    );

    const metricRow = metrics.rows[0] || {};
    const normalizedMetrics = {
      total_complaints: metricRow.TOTAL_COMPLAINTS ?? 0,
      pending_cases: metricRow.PENDING_CASES ?? 0,
      resolved_cases: metricRow.RESOLVED_CASES ?? 0,
      officers_count: pOfficers.rows[0]?.OFFICERS_COUNT ?? 0,
    };

    res.json({
      complaints: complaints.rows,
      firs: firs.rows,
      metrics: normalizedMetrics,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not load reports', error: err.message, stack: err.stack });
  }
});

router.get('/complaints', auth('admin'), async (req, res) => {
  try {
    if (!isOracleConfigured()) {
      return res.json(listAllComplaints());
    }
    const result = await query(
      `SELECT
         c.Complaint_ID,
         c.Citizen_ID,
         NVL(ci.Name, '(Deleted User)') as Citizen_Name,
         c.Complaint_Type,
         c.Status,
         c.Details,
         c.Created_At
       FROM Complaint c
       LEFT JOIN Citizen ci ON c.Citizen_ID = ci.Citizen_ID
       ORDER BY c.Created_At DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not fetch complaints' });
  }
});

router.get('/firs', auth('admin'), async (req, res) => {
  try {
    if (!isOracleConfigured()) {
      return res.json(listAllFirs());
    }
    const result = await query(
      `SELECT
         f.FIR_ID,
         f.Complaint_ID,
         c.Citizen_ID,
         NVL(ci.Name, '(Deleted User)') as Citizen_Name,
         c.Complaint_Type,
         c.Status as Complaint_Status,
         f.Officer_ID,
         o.Name as Officer_Name,
         f.FIR_Date,
         f.Details as FIR_Details
       FROM FIR f
       LEFT JOIN Complaint c ON f.Complaint_ID = c.Complaint_ID
       LEFT JOIN Citizen ci ON c.Citizen_ID = ci.Citizen_ID
       LEFT JOIN Police_Officer o ON f.Officer_ID = o.Officer_ID
       ORDER BY f.FIR_Date DESC`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not fetch FIR records' });
  }
});

router.put('/officer/:id', auth('admin'), async (req, res) => {
  const { id } = req.params;
  const { name, rank, stationId, phone, password } = req.body;
  try {
    if (!isOracleConfigured()) {
      const ok = await updateOfficer({
        officerId: id,
        name,
        rank,
        stationId,
        phone,
        password,
      });
      if (!ok) return res.status(404).json({ message: 'Officer not found' });
      return res.json({ message: 'Officer updated' });
    }
    let passwordHash = null;
    if (password && password.trim()) {
      passwordHash = await bcrypt.hash(password, 10);
    }

    await query(
      `UPDATE Police_Officer
       SET
         Name = :name,
         Rank = :rank,
         Station_ID = :stationId,
         Phone = :phone,
         PasswordHash = NVL(:passwordHash, PasswordHash)
       WHERE Officer_ID = :id`,
      {
        name,
        rank,
        stationId: stationId ? Number(stationId) : { val: null, type: oracledb.NUMBER },
        phone,
        passwordHash: passwordHash ? passwordHash : { val: null, type: oracledb.STRING },
        id: Number(id)
      }
    );

    res.json({ message: 'Officer updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not update officer' });
  }
});

router.delete('/officer/:id', auth('admin'), async (req, res) => {
  const { id } = req.params;
  try {
    if (!isOracleConfigured()) {
      const ok = deleteOfficer(id);
      if (!ok) return res.status(404).json({ message: 'Officer not found' });
      return res.json({ message: 'Officer deleted' });
    }
    await query(`UPDATE FIR SET Officer_ID = NULL WHERE Officer_ID = :id`, { id: Number(id) });
    await query(`DELETE FROM Police_Officer WHERE Officer_ID = :id`, { id: Number(id) });
    res.json({ message: 'Officer deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not delete officer' });
  }
});

router.get('/citizens', auth('admin'), async (req, res) => {
  try {
    if (!isOracleConfigured()) {
      return res.json(listCitizens());
    }
    const result = await query(
      `SELECT Citizen_ID, Name, Phone, Address FROM Citizen ORDER BY Citizen_ID`
    );
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not fetch citizens' });
  }
});

router.delete('/citizen/:id', auth('admin'), async (req, res) => {
  const { id } = req.params;
  try {
    if (!isOracleConfigured()) {
      const ok = deleteCitizen(id);
      if (!ok) return res.status(404).json({ message: 'Citizen not found' });
      return res.json({ message: 'Citizen deleted' });
    }
    // Database cascades will take care of Complaints, FIRs, Emergency Requests.
    const cid = Number(id);
    await query(`DELETE FROM Citizen WHERE Citizen_ID = :id`, { id: cid });
    res.json({ message: 'Citizen deleted entirely' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Could not delete citizen' });
  }
});

module.exports = router;

