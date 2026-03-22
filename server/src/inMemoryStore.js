const bcrypt = require('bcryptjs');

// Simple in-memory fallback for when Oracle isn't configured.
// This lets Citizen auth + complaints + Admin stations/officers work during local UI testing.
const state = {
  nextCitizenId: 1,
  nextComplaintId: 1,
  nextSOSId: 1,
  nextStationId: 1,
  nextOfficerId: 1,
  nextFirId: 1,
  citizensByPhone: new Map(), // phone -> { id, name, phone, address, passwordHash }
  citizensById: new Map(), // id -> citizen
  complaintsById: new Map(), // complaintId -> { complaintId, citizenId, complaintType, status, details, createdAt }
  sosById: new Map(), // sosId -> { sosId, citizenId, time }
  stationsById: new Map(), // stationId -> { stationId, name, location }
  officersById: new Map(), // officerId -> { officerId, name, rank, stationId, phone, passwordHash }
  firsById: new Map(), // firId -> { firId, complaintId, officerId, firDate, details }
};

async function registerCitizen({ name, phone, address, password }) {
  if (state.citizensByPhone.has(phone)) {
    const err = new Error('Phone is already registered');
    err.statusCode = 409;
    throw err;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const id = state.nextCitizenId++;
  const citizen = { id, name, phone, address, passwordHash };
  state.citizensByPhone.set(phone, citizen);
  state.citizensById.set(id, citizen);
  return { id };
}

async function loginCitizen({ phone, password }) {
  const citizen = state.citizensByPhone.get(phone);
  if (!citizen) return null;
  const ok = await bcrypt.compare(password, citizen.passwordHash);
  if (!ok) return null;
  return citizen;
}

function listCitizens() {
  return Array.from(state.citizensById.values()).sort((a, b) => a.id - b.id);
}

function deleteCitizen(citizenId) {
  const id = Number(citizenId);
  if (!state.citizensById.has(id)) return false;
  
  const citizen = state.citizensById.get(id);

  // 1. Delete their FIRs
  const complaintsToDelete = new Set();
  for (const c of state.complaintsById.values()) {
    if (c.citizenId === id) {
      complaintsToDelete.add(c.complaintId);
    }
  }
  for (const f of state.firsById.values()) {
    if (complaintsToDelete.has(f.complaintId)) {
      state.firsById.delete(f.firId);
    }
  }

  // 2. Delete their Complaints
  for (const cid of complaintsToDelete) {
    state.complaintsById.delete(cid);
  }

  // 3. Delete SOS Requests
  for (const s of state.sosById.values()) {
    if (s.citizenId === id) {
      state.sosById.delete(s.sosId);
    }
  }

  // 4. Delete Citizen
  state.citizensByPhone.delete(citizen.phone);
  state.citizensById.delete(id);
  
  return true;
}

function createComplaint({ citizenId, complaintType, details }) {
  const complaintId = state.nextComplaintId++;
  const createdAt = new Date().toISOString();
  state.complaintsById.set(complaintId, {
    complaintId,
    citizenId,
    complaintType,
    status: 'Pending',
    details,
    createdAt,
  });
  return complaintId;
}

function listComplaintsByCitizenId(citizenId) {
  const list = [];
  for (const c of state.complaintsById.values()) {
    if (String(c.citizenId) === String(citizenId)) list.push(c);
  }
  list.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return list;
}

function sendSOS({ citizenId }) {
  const sosId = state.nextSOSId++;
  const time = new Date().toISOString();
  state.sosById.set(sosId, {
    sosId,
    citizenId,
    time,
    status: 'Pending',
    actionNotes: '',
    actedAt: null,
  });
  return sosId;
}

function listSOSByCitizenId(citizenId) {
  const list = [];
  for (const s of state.sosById.values()) {
    if (String(s.citizenId) === String(citizenId)) {
      list.push({
        SOS_ID: s.sosId,
        CITIZEN_ID: s.citizenId,
        TIME: s.time,
        STATUS: s.status || 'Pending',
        ACTION_NOTES: s.actionNotes || '',
        ACTED_AT: s.actedAt,
      });
    }
  }
  list.sort((a, b) => (String(a.TIME) < String(b.TIME) ? 1 : -1));
  return list;
}

function listSOSForPolice() {
  const list = [];
  for (const s of state.sosById.values()) {
    const citizen = state.citizensById.get(s.citizenId);
    list.push({
      SOS_ID: s.sosId,
      CITIZEN_ID: s.citizenId,
      CITIZEN_NAME: citizen?.name || 'Unknown',
      CITIZEN_PHONE: citizen?.phone || '',
      TIME: s.time,
      STATUS: s.status || 'Pending',
      ACTION_NOTES: s.actionNotes || '',
      ACTED_AT: s.actedAt,
    });
  }
  list.sort((a, b) => (String(a.TIME) < String(b.TIME) ? 1 : -1));
  return list;
}

function actOnSOS({ sosId, actionNotes }) {
  const s = state.sosById.get(Number(sosId));
  if (!s) return false;
  s.status = 'Action Taken';
  s.actionNotes = actionNotes || '';
  s.actedAt = new Date().toISOString();
  return true;
}

// Admin: Stations
function addStation({ name, location }) {
  const stationId = state.nextStationId++;
  state.stationsById.set(stationId, { stationId, name, location });
  return stationId;
}

function listStations() {
  return Array.from(state.stationsById.values()).sort((a, b) => a.stationId - b.stationId);
}

function updateStation({ stationId, name, location }) {
  const s = state.stationsById.get(Number(stationId));
  if (!s) return false;
  s.name = name;
  s.location = location;
  return true;
}

function deleteStation(stationId) {
  const id = Number(stationId);
  for (const o of state.officersById.values()) {
    if (o.stationId === id) o.stationId = null;
  }
  return state.stationsById.delete(id);
}

// Admin: Officers
async function addOfficer({ name, rank, stationId, phone, password }) {
  const passwordHash = await bcrypt.hash(password, 10);
  const officerId = state.nextOfficerId++;
  const o = {
    officerId,
    name,
    rank,
    stationId: stationId ? Number(stationId) : null,
    phone,
    passwordHash,
  };
  state.officersById.set(officerId, o);
  return officerId;
}

async function loginOfficer(phone, password) {
  for (const o of state.officersById.values()) {
    if (o.phone === phone) {
      const ok = await bcrypt.compare(password, o.passwordHash);
      if (ok) return o;
      return null;
    }
  }
  return null;
}

function listOfficers() {
  return Array.from(state.officersById.values()).sort((a, b) => a.officerId - b.officerId);
}

async function updateOfficer({ officerId, name, rank, stationId, phone, password }) {
  const o = state.officersById.get(Number(officerId));
  if (!o) return false;
  o.name = name;
  o.rank = rank;
  o.stationId = stationId ? Number(stationId) : null;
  o.phone = phone;
  if (password && password.trim()) {
    o.passwordHash = await bcrypt.hash(password, 10);
  }
  return true;
}

function deleteOfficer(officerId) {
  const id = Number(officerId);
  for (const f of state.firsById.values()) {
    if (f.officerId === id) f.officerId = null;
  }
  return state.officersById.delete(id);
}

// Admin: Reports & lists
function getReports() {
  const complaints = [];
  const byStatus = new Map();
  for (const c of state.complaintsById.values()) {
    byStatus.set(c.status, (byStatus.get(c.status) || 0) + 1);
  }
  for (const [status, count] of byStatus) {
    complaints.push({ STATUS: status, COUNT: count });
  }

  const firs = [];
  const byOfficer = new Map();
  for (const f of state.firsById.values()) {
    const oid = f.officerId || 0;
    byOfficer.set(oid, (byOfficer.get(oid) || 0) + 1);
  }
  for (const [officerId, fir_count] of byOfficer) {
    firs.push({ OFFICER_ID: officerId, FIR_COUNT: fir_count });
  }

  let pending = 0;
  let resolved = 0;
  for (const c of state.complaintsById.values()) {
    if (c.status === 'Pending') pending++;
    else if (['Resolved', 'Closed'].includes(c.status)) resolved++;
  }

  return {
    complaints,
    firs,
    metrics: {
      total_complaints: state.complaintsById.size,
      pending_cases: pending,
      resolved_cases: resolved,
      officers_count: state.officersById.size,
    },
  };
}

function listAllComplaints() {
  const list = [];
  for (const c of state.complaintsById.values()) {
    const citizen = state.citizensById.get(c.citizenId);
    list.push({
      COMPLAINT_ID: c.complaintId,
      CITIZEN_ID: c.citizenId,
      CITIZEN_NAME: citizen?.name || 'Unknown',
      COMPLAINT_TYPE: c.complaintType,
      STATUS: c.status,
      DETAILS: c.details,
      CREATED_AT: c.createdAt,
    });
  }
  list.sort((a, b) => (a.CREATED_AT < b.CREATED_AT ? 1 : -1));
  return list;
}

function listAllFirs() {
  const list = [];
  for (const f of state.firsById.values()) {
    const c = state.complaintsById.get(f.complaintId);
    const citizen = c ? state.citizensById.get(c.citizenId) : null;
    const officer = f.officerId ? state.officersById.get(f.officerId) : null;
    list.push({
      FIR_ID: f.firId,
      COMPLAINT_ID: f.complaintId,
      CITIZEN_ID: c?.citizenId,
      CITIZEN_NAME: citizen?.name || 'Unknown',
      COMPLAINT_TYPE: c?.complaintType,
      COMPLAINT_STATUS: c?.status,
      OFFICER_ID: f.officerId,
      OFFICER_NAME: officer?.name || 'Unknown',
      FIR_DATE: f.firDate,
      FIR_DETAILS: f.details,
    });
  }
  list.sort((a, b) => (String(a.FIR_DATE || '') < String(b.FIR_DATE || '') ? 1 : -1));
  return list;
}

// Police: list complaints with citizen info and FIR_ID
function listComplaintsForPolice() {
  const list = [];
  for (const c of state.complaintsById.values()) {
    const citizen = state.citizensById.get(c.citizenId);
    const fir = Array.from(state.firsById.values()).find(
      (f) => f.complaintId === c.complaintId
    );
    list.push({
      COMPLAINT_ID: c.complaintId,
      COMPLAINT_TYPE: c.complaintType,
      STATUS: c.status,
      DETAILS: c.details,
      CITIZEN_NAME: citizen?.name || 'Unknown',
      CITIZEN_PHONE: citizen?.phone || '',
      FIR_ID: fir?.firId || null,
    });
  }
  list.sort((a, b) => {
    const ca = state.complaintsById.get(a.COMPLAINT_ID);
    const cb = state.complaintsById.get(b.COMPLAINT_ID);
    return (ca?.createdAt || '') < (cb?.createdAt || '') ? 1 : -1;
  });
  return list;
}

// Police: create FIR (updates complaint status)
function createFir({ complaintId, officerId, details }) {
  const c = state.complaintsById.get(Number(complaintId));
  if (!c) return null;
  const firId = state.nextFirId++;
  const firDate = new Date().toISOString();
  state.firsById.set(firId, {
    firId,
    complaintId: Number(complaintId),
    officerId: officerId ? Number(officerId) : null,
    firDate,
    details,
  });
  c.status = 'FIR Registered';
  return firId;
}

// Police: update FIR status (update complaint status)
function updateFirStatus({ firId, officerId, status }) {
  const f = state.firsById.get(Number(firId));
  if (!f || (officerId && f.officerId !== Number(officerId))) return false;
  const c = state.complaintsById.get(f.complaintId);
  if (!c) return false;
  c.status = status;
  return true;
}

module.exports = {
  registerCitizen,
  loginCitizen,
  listCitizens,
  deleteCitizen,
  createComplaint,
  listComplaintsByCitizenId,
  sendSOS,
  listSOSByCitizenId,
  addStation,
  listStations,
  updateStation,
  deleteStation,
  addOfficer,
  loginOfficer,
  listOfficers,
  updateOfficer,
  deleteOfficer,
  getReports,
  listAllComplaints,
  listAllFirs,
  listComplaintsForPolice,
  createFir,
  updateFirStatus,
  listSOSForPolice,
  actOnSOS,
};

