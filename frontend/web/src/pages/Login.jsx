import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { postJson } from '../api.js';

// Doctors and the admin sign in here. Patients only book, so they have no login.
export default function Login() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [status, setStatus] = useState({ submitting: false, error: false });

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setStatus({ submitting: true, error: false });
    const response = await postJson('/api/doctors/login', form);
    if (response.ok && response.data.redirect) {
      navigate(response.data.role === 'admin' ? '/admin' : '/dashboard');
      return;
    }
    setStatus({ submitting: false, error: true });
  };

  return (
    <section className="container section narrow">
      <header className="page-header">
        <h1>{t('login.title')}</h1>
        <p className="lead">{t('login.lead')}</p>
      </header>

      {status.error && <p className="alert" role="alert">{t('login.error')}</p>}

      <form className="card booking-form" onSubmit={submit}>
        <label>
          {t('login.email')}
          <input type="email" name="email" autoComplete="username" value={form.email} onChange={update} required />
        </label>
        <label>
          {t('login.password')}
          <input type="password" name="password" autoComplete="current-password" value={form.password} onChange={update} required />
        </label>
        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={status.submitting}>
          {status.submitting ? t('login.submitting') : t('login.submit')}
        </button>
      </form>
    </section>
  );
}
