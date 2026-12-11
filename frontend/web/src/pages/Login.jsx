import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { postJson } from '../api.js';
import PasswordInput from '../components/PasswordInput.jsx';

// Hospital staff sign in here. Patients only book, so they have no login.
export default function Login() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '' });
  const [status, setStatus] = useState({ submitting: false, error: false });

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setStatus({ submitting: true, error: false });
    const response = await postJson('/api/doctors/login', form);
    if (response.ok && response.data.redirect) {
      const destination = response.data.role === 'admin'
        ? '/admin'
        : response.data.role === 'secretary'
          ? '/secretary'
          : '/dashboard';
      navigate(destination);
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
          {t('login.username')}
          <input type="text" name="username" autoComplete="username" autoCapitalize="none" spellCheck="false" dir="ltr" value={form.username} onChange={update} required />
        </label>
        <label>
          {t('login.password')}
          <PasswordInput name="password" autoComplete="current-password" value={form.password} onChange={update} required />
        </label>
        <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={status.submitting}>
          {status.submitting ? t('login.submitting') : t('login.submit')}
        </button>
      </form>
    </section>
  );
}
