import React, { useEffect, useState } from 'react';
import axios from 'axios';
import Card from '../../components/Card.jsx';
import Spinner from '../../components/Spinner.jsx';
import Alert from '../../components/Alert.jsx';

function statusKey(status) {
  return String(status || '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '');
}

function PoliceDashboard() {
  const [complaints, setComplaints] = useState([]);
  const [sosRequests, setSosRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: 'success', text: '' });
  const [search, setSearch] = useState('');

  const token = localStorage.getItem('token');
  const authHeaders = { headers: { Authorization: `Bearer ${token}` } };

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/police/complaints', authHeaders);
      setComplaints(res.data);
      const sosRes = await axios.get('/api/police/sos', authHeaders);
      setSosRequests(sosRes.data);
    } catch (err) {
      setMessage({
        type: 'danger',
        text: err.response?.data?.message || 'Could not load complaints',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchComplaints();
  }, []);

  const createFir = async (complaintId) => {
    const details = prompt('Enter FIR details:');
    if (!details) return;
    setLoading(true);
    try {
      await axios.post(
        '/api/police/fir',
        { complaintId, details },
        authHeaders
      );
      setMessage({ type: 'success', text: 'FIR created successfully' });
      fetchComplaints();
    } catch (err) {
      setMessage({
        type: 'danger',
        text: err.response?.data?.message || 'Could not create FIR',
      });
    } finally {
      setLoading(false);
    }
  };

  const updateFirStatus = async (firId, status) => {
    setLoading(true);
    setMessage({ type: 'success', text: '' });
    try {
      await axios.put(`/api/police/fir/${firId}`, { status }, authHeaders);
      setMessage({ type: 'success', text: 'FIR status updated' });
      fetchComplaints();
    } catch (err) {
      setMessage({
        type: 'danger',
        text: err.response?.data?.message || 'Could not update status',
      });
    } finally {
      setLoading(false);
    }
  };

  const filtered = complaints.filter((c) =>
    search
      ? c.COMPLAINT_TYPE.toLowerCase().includes(search.toLowerCase()) ||
        c.CITIZEN_NAME.toLowerCase().includes(search.toLowerCase())
      : true
  );

  const takeSosAction = async (sosId) => {
    const actionNotes = prompt('Enter action taken for this SOS:');
    if (!actionNotes) return;
    setLoading(true);
    try {
      await axios.put(`/api/police/sos/${sosId}`, { actionNotes }, authHeaders);
      setMessage({ type: 'success', text: 'SOS action recorded' });
      fetchComplaints();
    } catch (err) {
      setMessage({
        type: 'danger',
        text: err.response?.data?.message || 'Could not update SOS action',
      });
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <Card
        title="SOS Alerts"
        subtitle="Emergency requests from citizens"
        accent="SOS"
      >
        <div className="table">
          <div className="table-header">
            <span>SOS ID</span>
            <span>Citizen</span>
            <span>Phone</span>
            <span>Status</span>
            <span>Action</span>
          </div>
          {sosRequests.map((s) => (
            <div key={s.SOS_ID} className="table-row">
              <span>{s.SOS_ID}</span>
              <span>{s.CITIZEN_NAME}</span>
              <span>{s.CITIZEN_PHONE}</span>
              <span className={`status-pill status-${statusKey(s.STATUS)}`}>{s.STATUS}</span>
              <span className="action-cell">
                {String(s.STATUS).toLowerCase() === 'pending' ? (
                  <button
                    className="danger-btn"
                    type="button"
                    onClick={() => takeSosAction(s.SOS_ID)}
                    disabled={loading}
                  >
                    Take Action
                  </button>
                ) : (
                  <span className="muted-text">Done</span>
                )}
              </span>
            </div>
          ))}
          {sosRequests.length === 0 && !loading && (
            <p className="muted-text">No SOS alerts.</p>
          )}
        </div>
      </Card>

      <Card
        title="Complaints Inbox"
        subtitle="Review and convert complaints into FIRs"
        accent="Police"
      >
        <Alert type={message.type} message={message.text} />
        <div className="toolbar">
          <input
            className="input"
            placeholder="Search by citizen or type..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        {loading && <Spinner />}
        <div className="table">
          <div className="table-header">
            <span>ID</span>
            <span>Citizen</span>
            <span>Type</span>
            <span>Status</span>
            <span>Action</span>
          </div>
          {filtered.map((c) => (
            <div key={c.COMPLAINT_ID} className="table-row">
              <span>{c.COMPLAINT_ID}</span>
              <span>{c.CITIZEN_NAME}</span>
              <span>{c.COMPLAINT_TYPE}</span>
              <span className={`status-pill status-${statusKey(c.STATUS)}`}>{c.STATUS}</span>
              <span className="action-cell">
                {!c.FIR_ID ? (
                  <button
                    className="secondary-btn"
                    type="button"
                    onClick={() => createFir(c.COMPLAINT_ID)}
                    disabled={loading}
                  >
                    Convert to FIR
                  </button>
                ) : (
                  <>
                    <button
                      className="secondary-btn"
                      type="button"
                      onClick={() => updateFirStatus(c.FIR_ID, 'Resolved')}
                      disabled={loading}
                    >
                      Mark Resolved
                    </button>
                    <button
                      className="danger-btn"
                      type="button"
                      onClick={() => updateFirStatus(c.FIR_ID, 'Closed')}
                      disabled={loading}
                    >
                      Close
                    </button>
                  </>
                )}
              </span>
            </div>
          ))}
          {filtered.length === 0 && !loading && (
            <p className="muted-text">No complaints at the moment.</p>
          )}
        </div>
      </Card>
    </div>
  );
}

export default PoliceDashboard;

