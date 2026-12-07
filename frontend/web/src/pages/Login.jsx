import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { postJson } from '../api.js';
import SignupForm from './SignupForm.jsx';

const ENDPOINTS = {
  patient: '/api/patients/login',
  doctor: '/api/doctors/login',
};

export default function Login() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [role, setRole] = useState('patient');
  const [form, setForm] = useState({ email: '', password: '' });
  const [status, setStatus] = useState({ submitting: false, error: false });

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setStatus({ submitting: true, error: false });
    const response = await postJson(ENDPOINTS[role], form);
    if (response.ok && response.data.redirect) {
      navigate(response.data.role === 'admin' ? '/admin' : '/dashboard');
      return;
    }
    setStatus({ submitting: false, error: true });
  };

  return (
    <section className="container section narrow">
      <h1 className="section-title">{t('login.title')}</h1>
      <p className="lead">{t('login.lead')}</p>

      <div className="tabs" role="tablist">
        {['patient', 'doctor', 'signup'].map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={role === key}
            className={role === key ? 'tab active' : 'tab'}
            onClick={() => setRole(key)}
          >
            {t(key === 'signup' ? 'login.signup' : `login.${key}`)}
          </button>
        ))}
      </div>

      {status.error && <p className="alert" role="alert">{t('login.error')}</p>}

      {role === 'signup' ? <SignupForm /> : (
      <form className="booking-form" onSubmit={submit}>
        <label>
          {t('login.email')}
          <input type="email" name="email" autoComplete="username" value={form.email} onChange={update} required />
        </label>
        <label>
          {t('login.password')}
          <input type="password" name="password" autoComplete="current-password" value={form.password} onChange={update} required />
        </label>
        <button type="submit" className="btn btn-gold" disabled={status.submitting}>
          {status.submitting ? t('login.submitting') : t('login.submit')}
        </button>
      </form>
      )}
    </section>
  );
}
