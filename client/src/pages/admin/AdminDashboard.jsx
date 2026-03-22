import React, { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from 'chart.js';
import Card from '../../components/Card.jsx';
import Spinner from '../../components/Spinner.jsx';
import Alert from '../../components/Alert.jsx';
import PasswordInput from '../../components/PasswordInput.jsx';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

function statusKey(status) {
  return String(status || '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

function AdminDashboard() {
  const token = localStorage.getItem('token');
  const authHeaders = useMemo(
    () => ({ headers: { Authorization: `Bearer ${token}` } }),
    [token]
  );

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: 'success', text: '' });

  const [reports, setReports] = useState({
    complaints: [],
    firs: [],
    metrics: {
      total_complaints: 0,
      pending_cases: 0,
      resolved_cases: 0,
      officers_count: 0,
    },
  });

  const [stations, setStations] = useState([]);
  const [officers, setOfficers] = useState([]);
  const [complaints, setComplaints] = useState([]);
  const [firs, setFirs] = useState([]);
  const [citizens, setCitizens] = useState([]);

  const [stationForm, setStationForm] = useState({
    mode: 'add', // 'add' | 'edit'
    stationId: null,
    name: '',
    location: '',
  });

  const [officerForm, setOfficerForm] = useState({
    mode: 'add', // 'add' | 'edit'
    officerId: null,
    name: '',
    rank: '',
    stationId: '',
    phone: '',
    password: '',
  });

  const [complaintsSearch, setComplaintsSearch] = useState('');
  const [firsSearch, setFirsSearch] = useState('');

  const fetchAll = async () => {
    if (!token) return;
    setLoading(true);
    setMessage({ type: 'success', text: '' });
    try {
      const [
        officersRes,
        stationsRes,
        reportsRes,
        complaintsRes,
        firsRes,
        citizensRes,
      ] = await Promise.all([
        axios.get('/api/admin/officers', authHeaders),
        axios.get('/api/admin/stations', authHeaders),
        axios.get('/api/admin/reports', authHeaders),
        axios.get('/api/admin/complaints', authHeaders),
        axios.get('/api/admin/firs', authHeaders),
        axios.get('/api/admin/citizens', authHeaders),
      ]);

      setOfficers(officersRes.data);
      setStations(stationsRes.data);
      setReports(reportsRes.data);
      setComplaints(complaintsRes.data);
      setFirs(firsRes.data);
      setCitizens(citizensRes.data);
    } catch (err) {
      setMessage({
        type: 'danger',
        text: err.response?.data?.message || 'Failed to load admin data',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const complaintsChartData = {
    labels: reports.complaints.map((c) => c.STATUS),
    datasets: [
      {
        label: 'Complaints by Status',
        data: reports.complaints.map((c) => c.COUNT),
        backgroundColor: 'rgba(92,58,33,0.6)',
      },
    ],
  };

  const firChartData = {
    labels: reports.firs.map((f) => `Officer ${f.OFFICER_ID}`),
    datasets: [
      {
        label: 'FIRs per Officer',
        data: reports.firs.map((f) => f.FIR_COUNT),
        backgroundColor: 'rgba(131,56,236,0.6)',
      },
    ],
  };

  const submitStation = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: 'success', text: '' });
    try {
      if (stationForm.mode === 'edit') {
        await axios.put(
          `/api/admin/station/${stationForm.stationId}`,
          { name: stationForm.name, location: stationForm.location },
          authHeaders
        );
        setMessage({ type: 'success', text: 'Station updated' });
      } else {
        await axios.post('/api/admin/station', { name: stationForm.name, location: stationForm.location }, authHeaders);
        setMessage({ type: 'success', text: 'Station added' });
      }
      setStationForm({ mode: 'add', stationId: null, name: '', location: '' });
      fetchAll();
    } catch (err) {
      setMessage({
        type: 'danger',
        text: err.response?.data?.message || 'Could not save station',
      });
    } finally {
      setLoading(false);
    }
  };

  const submitOfficer = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: 'success', text: '' });
    try {
      if (officerForm.mode === 'edit') {
        await axios.put(
          `/api/admin/officer/${officerForm.officerId}`,
          {
            name: officerForm.name,
            rank: officerForm.rank,
            stationId: officerForm.stationId,
            phone: officerForm.phone,
            password: officerForm.password, // optional for edit
          },
          authHeaders
        );
        setMessage({ type: 'success', text: 'Officer updated' });
      } else {
        await axios.post('/api/admin/officer', officerForm, authHeaders);
        setMessage({ type: 'success', text: 'Officer added' });
      }
      setOfficerForm({
        mode: 'add',
        officerId: null,
        name: '',
        rank: '',
        stationId: '',
        phone: '',
        password: '',
      });
      fetchAll();
    } catch (err) {
      setMessage({
        type: 'danger',
        text: err.response?.data?.message || 'Could not save officer',
      });
    } finally {
      setLoading(false);
    }
  };

  const deleteStation = async (id) => {
    if (!confirm('Delete this station? Officers will be detached.')) return;
    setLoading(true);
    try {
      await axios.delete(`/api/admin/station/${id}`, authHeaders);
      setMessage({ type: 'success', text: 'Station deleted' });
      fetchAll();
    } catch (err) {
      setMessage({
        type: 'danger',
        text: err.response?.data?.message || 'Could not delete station',
      });
      setLoading(false);
    }
  };

  const deleteOfficer = async (id) => {
    if (!confirm('Delete this officer?')) return;
    setLoading(true);
    try {
      await axios.delete(`/api/admin/officer/${id}`, authHeaders);
      setMessage({ type: 'success', text: 'Officer deleted' });
      fetchAll();
    } catch (err) {
      setMessage({
        type: 'danger',
        text: err.response?.data?.message || 'Could not delete officer',
      });
      setLoading(false);
    }
  };

  const deleteCitizen = async (id) => {
    if (!confirm('Are you sure you want to delete this citizen? Their complaints and SOS requests will lose the associated name.')) return;
    setLoading(true);
    try {
      await axios.delete(`/api/admin/citizen/${id}`, authHeaders);
      setMessage({ type: 'success', text: 'Citizen deleted successfully' });
      fetchAll();
    } catch (err) {
      setMessage({
        type: 'danger',
        text: err.response?.data?.message || 'Could not delete citizen',
      });
      setLoading(false);
    }
  };

  const stationEditClick = (s) => {
    setStationForm({
      mode: 'edit',
      stationId: s.STATION_ID,
      name: s.NAME || '',
      location: s.LOCATION || '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const officerEditClick = (o) => {
    setOfficerForm({
      mode: 'edit',
      officerId: o.OFFICER_ID,
      name: o.NAME || '',
      rank: o.RANK || '',
      stationId: o.STATION_ID || '',
      phone: o.PHONE || '',
      password: '',
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const filteredComplaints = complaints.filter((c) => {
    const q = complaintsSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      String(c.COMPLAINT_ID).includes(q) ||
      String(c.CITIZEN_ID).includes(q) ||
      String(c.CITIZEN_NAME || '').toLowerCase().includes(q) ||
      String(c.COMPLAINT_TYPE || '').toLowerCase().includes(q) ||
      String(c.STATUS || '').toLowerCase().includes(q)
    );
  });

  const filteredFirs = firs.filter((f) => {
    const q = firsSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      String(f.FIR_ID).includes(q) ||
      String(f.CITIZEN_NAME || '').toLowerCase().includes(q) ||
      String(f.OFFICER_NAME || '').toLowerCase().includes(q) ||
      String(f.COMPLAINT_STATUS || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="page-grid">
      <Card
        title="Admin Dashboard"
        subtitle="Total, pending, resolved cases + officer count"
        accent="Reports"
      >
        <Alert type={message.type} message={message.text} />
        {loading && <Spinner />}

        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-label">Total Complaints</div>
            <div className="metric-value">{reports.metrics.total_complaints}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Pending Cases</div>
            <div className="metric-value">{reports.metrics.pending_cases}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Resolved Cases</div>
            <div className="metric-value">{reports.metrics.resolved_cases}</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Officers</div>
            <div className="metric-value">{reports.metrics.officers_count}</div>
          </div>
        </div>

        <div className="charts-grid">
          <div className="chart-card">
            <Bar data={complaintsChartData} />
          </div>
          <div className="chart-card">
            <Bar data={firChartData} />
          </div>
        </div>
      </Card>

      <Card
        title="Manage Police Stations"
        subtitle="Add, update and delete stations"
        accent="Stations"
      >
        <form className="form inline-form" onSubmit={submitStation}>
          <label>
            Name
            <input
              name="name"
              value={stationForm.name}
              onChange={(e) =>
                setStationForm({ ...stationForm, name: e.target.value })
              }
              required
            />
          </label>
          <label>
            Location
            <input
              name="location"
              value={stationForm.location}
              onChange={(e) =>
                setStationForm({ ...stationForm, location: e.target.value })
              }
              required
            />
          </label>
          <button className="primary-btn" type="submit" disabled={loading}>
            {stationForm.mode === 'edit' ? 'Update Station' : 'Add Station'}
          </button>
          {stationForm.mode === 'edit' && (
            <button
              className="secondary-btn"
              type="button"
              disabled={loading}
              onClick={() =>
                setStationForm({
                  mode: 'add',
                  stationId: null,
                  name: '',
                  location: '',
                })
              }
            >
              Cancel
            </button>
          )}
        </form>

        <div className="table">
          <div className="table-header">
            <span>ID</span>
            <span>Name</span>
            <span>Location</span>
            <span>Officers</span>
            <span>Actions</span>
          </div>
          {stations.map((s) => {
            const officersCount = officers.filter(
              (o) => String(o.STATION_ID) === String(s.STATION_ID)
            ).length;
            return (
              <div key={s.STATION_ID} className="table-row">
                <span>{s.STATION_ID}</span>
                <span>{s.NAME}</span>
                <span>{s.LOCATION}</span>
                <span>{officersCount}</span>
                <span className="action-cell">
                  <button
                    className="secondary-btn"
                    type="button"
                    onClick={() => stationEditClick(s)}
                    disabled={loading}
                  >
                    Edit
                  </button>
                  <button
                    className="danger-btn"
                    type="button"
                    onClick={() => deleteStation(s.STATION_ID)}
                    disabled={loading}
                  >
                    Delete
                  </button>
                </span>
              </div>
            );
          })}
          {stations.length === 0 && !loading && <p className="muted-text">No stations yet.</p>}
        </div>
      </Card>

      <Card
        title="Manage Police Officers"
        subtitle="Add, update/delete and assign to stations"
        accent="Officers"
      >
        <form className="form inline-form" onSubmit={submitOfficer}>
          <label>
            Name
            <input
              name="name"
              value={officerForm.name}
              onChange={(e) =>
                setOfficerForm({ ...officerForm, name: e.target.value })
              }
              required
            />
          </label>
          <label>
            Rank
            <input
              name="rank"
              value={officerForm.rank}
              onChange={(e) =>
                setOfficerForm({ ...officerForm, rank: e.target.value })
              }
              required
            />
          </label>
          <label>
            Station ID (add station first, then enter its ID)
            <input
              name="stationId"
              value={officerForm.stationId}
              onChange={(e) =>
                setOfficerForm({ ...officerForm, stationId: e.target.value })
              }
              placeholder="e.g. 1"
            />
          </label>
          <label>
            Phone
            <input
              name="phone"
              value={officerForm.phone}
              onChange={(e) =>
                setOfficerForm({ ...officerForm, phone: e.target.value })
              }
              required
            />
          </label>
          <label>
            {officerForm.mode === 'edit' ? 'New Password (optional)' : 'Temp Password'}
            <PasswordInput
              name="password"
              value={officerForm.password}
              onChange={(e) =>
                setOfficerForm({ ...officerForm, password: e.target.value })
              }
              required={officerForm.mode === 'add'}
            />
          </label>
          <button className="primary-btn" type="submit" disabled={loading}>
            {officerForm.mode === 'edit' ? 'Update Officer' : 'Add Officer'}
          </button>
          {officerForm.mode === 'edit' && (
            <button
              className="secondary-btn"
              type="button"
              disabled={loading}
              onClick={() =>
                setOfficerForm({
                  mode: 'add',
                  officerId: null,
                  name: '',
                  rank: '',
                  stationId: '',
                  phone: '',
                  password: '',
                })
              }
            >
              Cancel
            </button>
          )}
        </form>

        <div className="table">
          <div className="table-header">
            <span>ID</span>
            <span>Name</span>
            <span>Rank</span>
            <span>Station</span>
            <span>Actions</span>
          </div>
          {officers.map((o) => (
            <div key={o.OFFICER_ID} className="table-row">
              <span>{o.OFFICER_ID}</span>
              <span>{o.NAME}</span>
              <span>{o.RANK}</span>
              <span>{o.STATION_ID}</span>
              <span className="action-cell">
                <button
                  className="secondary-btn"
                  type="button"
                  onClick={() => officerEditClick(o)}
                  disabled={loading}
                >
                  Edit
                </button>
                <button
                  className="danger-btn"
                  type="button"
                  onClick={() => deleteOfficer(o.OFFICER_ID)}
                  disabled={loading}
                >
                  Delete
                </button>
              </span>
            </div>
          ))}
          {officers.length === 0 && !loading && <p className="muted-text">No officers yet.</p>}
        </div>
      </Card>

      <Card title="All Complaints" subtitle="View complaints and current status" accent="Complaints">
        <div className="toolbar">
          <input
            className="input"
            placeholder="Search complaints..."
            value={complaintsSearch}
            onChange={(e) => setComplaintsSearch(e.target.value)}
          />
        </div>

        <div className="table">
          <div className="table-header">
            <span>ID</span>
            <span>Citizen</span>
            <span>Type</span>
            <span>Status</span>
            <span>Details</span>
          </div>
          {filteredComplaints.map((c) => (
            <div key={c.COMPLAINT_ID} className="table-row">
              <span>{c.COMPLAINT_ID}</span>
              <span>
                {c.CITIZEN_NAME}
              </span>
              <span>{c.COMPLAINT_TYPE}</span>
              <span className={`status-pill status-${statusKey(c.STATUS)}`}>{c.STATUS}</span>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {c.DETAILS}
              </span>
            </div>
          ))}
          {filteredComplaints.length === 0 && !loading && <p className="muted-text">No matching complaints.</p>}
        </div>
      </Card>

      <Card title="All FIR Records" subtitle="View FIRs across all officers" accent="FIR">
        <div className="toolbar">
          <input
            className="input"
            placeholder="Search FIRs..."
            value={firsSearch}
            onChange={(e) => setFirsSearch(e.target.value)}
          />
        </div>

        <div className="table">
          <div className="table-header">
            <span>FIR ID</span>
            <span>Citizen</span>
            <span>Officer</span>
            <span>Date</span>
            <span>Status</span>
          </div>
          {filteredFirs.map((f) => (
            <div key={f.FIR_ID} className="table-row">
              <span>{f.FIR_ID}</span>
              <span>
                {f.CITIZEN_NAME}
              </span>
              <span>{f.OFFICER_NAME}</span>
              <span>{f.FIR_DATE ? String(f.FIR_DATE).slice(0, 10) : ''}</span>
              <span className={`status-pill status-${statusKey(f.COMPLAINT_STATUS)}`}>{f.COMPLAINT_STATUS}</span>
            </div>
          ))}
          {filteredFirs.length === 0 && !loading && <p className="muted-text">No matching FIR records.</p>}
        </div>
      </Card>

      <Card title="Manage Citizens" subtitle="View and delete registered citizens" accent="Danger">
        <div className="table">
          <div className="table-header">
            <span>ID</span>
            <span>Name</span>
            <span>Phone</span>
            <span>Address</span>
            <span>Actions</span>
          </div>
          {citizens.map((c) => (
            <div key={c.CITIZEN_ID || c.id} className="table-row">
              <span>{c.CITIZEN_ID || c.id}</span>
              <span>{c.NAME || c.name}</span>
              <span>{c.PHONE || c.phone}</span>
              <span>{c.ADDRESS || c.address}</span>
              <span className="action-cell">
                <button
                  className="danger-btn"
                  type="button"
                  onClick={() => deleteCitizen(c.CITIZEN_ID || c.id)}
                  disabled={loading}
                >
                  Delete
                </button>
              </span>
            </div>
          ))}
          {citizens.length === 0 && !loading && <p className="muted-text">No citizens registered.</p>}
        </div>
      </Card>
    </div>
  );
}

export default AdminDashboard;

