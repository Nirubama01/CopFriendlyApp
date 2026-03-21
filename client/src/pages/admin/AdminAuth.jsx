import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import Card from '../../components/Card.jsx';
import Spinner from '../../components/Spinner.jsx';
import Alert from '../../components/Alert.jsx';
import PasswordInput from '../../components/PasswordInput.jsx';

function AdminAuth() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: 'success', text: '' });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage({ type: 'success', text: '' });
    try {
      const res = await axios.post('/api/auth/login', {
        phone: form.username,
        password: form.password,
        role: 'admin',
      });
      localStorage.setItem('token', res.data.token);
      localStorage.setItem('role', 'admin');
      navigate('/admin/dashboard');
    } catch (err) {
      setMessage({
        type: 'danger',
        text: err.response?.data?.message || 'Login failed',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <Card title="Admin Login" subtitle="Manage stations, officers and reports" accent="Admin">
        <Alert type={message.type} message={message.text} />
        <form className="form" onSubmit={handleSubmit}>
          <label>
            Username
            <input
              name="username"
              value={form.username}
              onChange={handleChange}
              required
            />
          </label>
          <label>
            Password
            <PasswordInput
              name="password"
              value={form.password}
              onChange={handleChange}
              required
            />
          </label>
          <button className="primary-btn" type="submit" disabled={loading}>
            {loading ? <Spinner /> : 'Login'}
          </button>
        </form>
      </Card>
    </div>
  );
}

export default AdminAuth;

