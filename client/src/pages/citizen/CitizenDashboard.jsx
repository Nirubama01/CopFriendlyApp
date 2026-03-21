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

function decodeJwt(token) {
  try {
    const payload = token.split('.')[1] || '';
    // JWT uses base64url; convert to base64 for `atob`.
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + (4 - (base64.length % 4)) % 4, '=');
    return JSON.parse(atob(padded));
  } catch {
    return null;
  }
}

function CitizenDashboard() {
  const [complaints, setComplaints] = useState([]);
  const [sosHistory, setSosHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: 'success', text: '' });
  const [form, setForm] = useState({ complaintType: '', details: '' });

  const token = localStorage.getItem('token');

  const authHeaders = {
    headers: { Authorization: `Bearer ${token}` },
  };

  const fetchComplaints = async () => {
    setLoading(true);
    try {
      const payload = decodeJwt(token);
      const citizenId = payload?.id;
      if (!citizenId) throw new Error('Invalid session');
      const [compRes, sosRes] = await Promise.all([
        axios.get(`/api/complaints/${citizenId}`, authHeaders),
        axios.get('/api/complaints/sos/history', authHeaders)
      ]);
      setComplaints(compRes.data);
      setSosHistory(sosRes.data);
    } catch (err) {
      setMessage({
        type: 'danger',
        text: err.response?.data?.message || 'Failed to load complaints',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) fetchComplaints();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: 'success', text: '' });
    try {
      await axios.post('/api/complaints', form, authHeaders);
      setMessage({ type: 'success', text: 'Complaint submitted' });
      setForm({ complaintType: '', details: '' });
      fetchComplaints();
    } catch (err) {
      setMessage({
        type: 'danger',
        text: err.response?.data?.message || 'Could not submit complaint',
      });
    } finally {
      setLoading(false);
    }
  };

  const sendSOS = async () => {
    setLoading(true);
    try {
      await axios.post('/api/complaints/sos', {}, authHeaders);
      setMessage({ type: 'success', text: 'SOS sent successfully' });
      fetchComplaints();
    } catch (err) {
      setMessage({
        type: 'danger',
        text: err.response?.data?.message || 'Could not send SOS',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-grid">
      <Card
        title="Your Complaints"
        subtitle="Track the status of your cases"
        accent="Status"
      >
        {loading && <Spinner />}
        <Alert type={message.type} message={message.text} />
        <div className="table">
          <div className="table-header">
            <span>ID</span>
            <span>Type</span>
            <span>Status</span>
          </div>
          {complaints.map((c) => (
            <div key={c.COMPLAINT_ID} className="table-row">
              <span>{c.COMPLAINT_ID}</span>
              <span>{c.COMPLAINT_TYPE}</span>
              <span className={`status-pill status-${statusKey(c.STATUS)}`}>{c.STATUS}</span>
            </div>
          ))}
          {complaints.length === 0 && !loading && (
            <p className="muted-text">No complaints yet.</p>
          )}
        </div>
      </Card>

      <Card
        title="File New Complaint"
        subtitle="Describe your issue clearly for faster action"
        accent="New"
      >
        <form className="form" onSubmit={handleSubmit}>
          <label>
            Complaint Type
            <input
              name="complaintType"
              value={form.complaintType}
              onChange={handleChange}
              required
            />
          </label>
          <label>
            Details
            <textarea
              name="details"
              value={form.details}
              onChange={handleChange}
              rows={3}
              required
            />
          </label>
          <button className="primary-btn" type="submit" disabled={loading}>
            {loading ? <Spinner /> : 'Submit Complaint'}
          </button>
        </form>
        <div className="sos-container">
          <button className="sos-button" type="button" onClick={sendSOS} disabled={loading}>
            SOS EMERGENCY
          </button>
          <p className="muted-text">This sends an instant alert to the nearest station.</p>
        </div>
      </Card>

      <Card
        title="SOS History"
        subtitle="Track responses and police actions for your alerts"
        accent="History"
      >
        <div className="table">
          <div className="table-header" style={{ gridTemplateColumns: '0.8fr 1.2fr 1fr 2fr' }}>
            <span>SOS ID</span>
            <span>Alert Time</span>
            <span>Status</span>
            <span>Police Action</span>
          </div>
          {sosHistory.map((s) => {
            const time = s.TIME || s.Time;
            const status = s.STATUS || s.Status;
            const notes = s.ACTION_NOTES || s.Action_Notes;
            return (
              <div key={s.SOS_ID} className="table-row" style={{ gridTemplateColumns: '0.8fr 1.2fr 1fr 2fr' }}>
                <span>{s.SOS_ID}</span>
                <span>{time ? new Date(time).toLocaleString() : ''}</span>
                <span className={`status-pill status-${statusKey(status)}`}>{status}</span>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={notes}>
                  {notes || '-'}
                </span>
              </div>
            );
          })}
          {sosHistory.length === 0 && !loading && (
            <p className="muted-text">No SOS history recorded.</p>
          )}
        </div>
      </Card>
    </div>
  );
}

export default CitizenDashboard;

