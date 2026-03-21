import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import Card from '../../components/Card.jsx';
import Spinner from '../../components/Spinner.jsx';
import Alert from '../../components/Alert.jsx';
import PasswordInput from '../../components/PasswordInput.jsx';

function CitizenAuth({ mode }) {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', phone: '', address: '', password: '' });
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
      if (mode === 'register') {
        await axios.post('/api/auth/register', {
          name: form.name,
          phone: form.phone,
          address: form.address,
          password: form.password,
        });
        setMessage({ type: 'success', text: 'Registered! You can login now.' });
      } else {
        const res = await axios.post('/api/auth/login', {
          phone: form.phone,
          password: form.password,
          role: 'citizen',
        });
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('role', 'citizen');
        navigate('/citizen/dashboard');
      }
    } catch (err) {
      setMessage({
        type: 'danger',
        text: err.response?.data?.message || 'Something went wrong',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-container">
      <Card
        title={mode === 'register' ? 'Citizen Register' : 'Citizen Login'}
        subtitle="Access public safety services digitally"
        accent="Citizen"
      >
        <Alert type={message.type} message={message.text} />
        <form className="form" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <label>
                Name
                <input name="name" value={form.name} onChange={handleChange} required />
              </label>
              <label>
                Address
                <input
                  name="address"
                  value={form.address}
                  onChange={handleChange}
                  required
                />
              </label>
            </>
          )}
          <label>
            Phone
            <input
              name="phone"
              value={form.phone}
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
            {loading ? <Spinner /> : mode === 'register' ? 'Register' : 'Login'}
          </button>
        </form>
        {mode === 'register' ? (
          <p className="muted-text">
            Already have an account? <Link to="/citizen/login">Login</Link>
          </p>
        ) : (
          <p className="muted-text">
            New user? <Link to="/citizen/register">Register</Link>
          </p>
        )}
      </Card>
    </div>
  );
}

export default CitizenAuth;

