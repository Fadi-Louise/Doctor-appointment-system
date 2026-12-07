import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { postJson } from '../api.js';

const EMPTY_FORM = {
  first_name: '',
  last_name: '',
  email: '',
  phone_number: '',
  date_of_birth: '',
  password: '',
  address_id: '',
};

export default function SignupForm() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [addresses, setAddresses] = useState([]);
  const [status, setStatus] = useState({ submitting: false, error: null });

  useEffect(() => {
    let active = true;
    fetch('/api/addresses', { headers: { Accept: 'application/json' }, credentials: 'same-origin' })
      .then((response) => (response.ok ? response.json() : []))
      .then((data) => {
        if (active && Array.isArray(data)) setAddresses(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setStatus({ submitting: true, error: null });
    const result = await postJson('/api/patients/signup', { ...form, address_id: Number(form.address_id) });
    if (result.ok && result.data.redirect) {
      navigate('/dashboard');
      return;
    }
    const message = result.data.error || result.data.errors?.[0]?.msg || t('login.signupError');
    setStatus({ submitting: false, error: message });
  };

  return (
    <>
      {status.error && <p className="alert" role="alert">{status.error}</p>}
      <form className="booking-form" onSubmit={submit}>
        <h2 className="dash-heading">{t('login.signupTitle')}</h2>
        <div className="form-row">
          <label>
            {t('login.first')}
            <input name="first_name" autoComplete="given-name" value={form.first_name} onChange={update} required />
          </label>
          <label>
            {t('login.last')}
            <input name="last_name" autoComplete="family-name" value={form.last_name} onChange={update} required />
          </label>
        </div>
        <label>
          {t('login.email')}
          <input type="email" name="email" autoComplete="email" value={form.email} onChange={update} required />
        </label>
        <div className="form-row">
          <label>
            {t('login.phone')}
            <input name="phone_number" inputMode="numeric" maxLength={8} pattern="[0-9]{8}" value={form.phone_number} onChange={update} required />
          </label>
          <label>
            {t('login.dob')}
            <input type="date" name="date_of_birth" value={form.date_of_birth} onChange={update} required />
          </label>
        </div>
        <label>
          {t('login.newPassword')}
          <input type="password" name="password" autoComplete="new-password" minLength={8} value={form.password} onChange={update} required />
        </label>
        <label>
          {t('login.address')}
          <select name="address_id" value={form.address_id} onChange={update} required>
            <option value="">{t('login.chooseAddress')}</option>
            {addresses.map((address) => (
              <option key={address.id} value={address.id}>
                {address.street_address}, {address.city}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn btn-gold" disabled={status.submitting}>
          {status.submitting ? t('login.submitting') : t('login.createAccount')}
        </button>
      </form>
    </>
  );
}
