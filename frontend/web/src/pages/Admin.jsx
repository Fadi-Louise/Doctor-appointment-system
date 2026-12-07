import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { sendJson } from '../api.js';

const EMPTY_DOCTOR = {
  first_name: '',
  last_name: '',
  email: '',
  phone_number: '',
  date_of_birth: '',
  password: '',
  clinic_address_id: '',
  specialty: '',
};

// Shows the first validation message when the server sends a list of errors
const errorMessage = (data, fallback) => data?.error || data?.errors?.[0]?.msg || fallback;

export default function Admin() {
  const { t } = useLanguage();
  const [state, setState] = useState({ data: null, loading: true, denied: false, error: false });
  const [notice, setNotice] = useState(null);

  const load = useCallback(async () => {
    const response = await sendJson('GET', '/api/admin/overview');
    if (response.status === 401 || response.status === 403) {
      setState({ data: null, loading: false, denied: true, error: false });
    } else if (!response.ok) {
      setState({ data: null, loading: false, denied: false, error: true });
    } else {
      setState({ data: response.data, loading: false, denied: false, error: false });
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Runs an admin action, shows its result, and reloads the overview on success
  const run = async (method, path, body, successKey) => {
    const response = await sendJson(method, path, body);
    if (response.ok) {
      setNotice({ type: 'success', text: successKey ? t(successKey) : '' });
      await load();
      return true;
    }
    setNotice({ type: 'error', text: errorMessage(response.data, t('admin.failed')) });
    return false;
  };

  if (state.loading) return <section className="container section"><p className="lead">{t('admin.loading')}</p></section>;

  if (state.denied) {
    return (
      <section className="container section narrow">
        <p className="alert" role="alert">{t('admin.denied')}</p>
        <Link to="/login" className="btn btn-outline">{t('nav.signIn')}</Link>
      </section>
    );
  }

  if (state.error || !state.data) {
    return <section className="container section"><p className="alert" role="alert">{t('admin.loadError')}</p></section>;
  }

  const { doctors, patients, appointments, specialties, addresses } = state.data;

  return (
    <section className="container section">
      <h1 className="section-title">{t('admin.title')}</h1>
      <p className="lead">{t('admin.lead')}</p>

      {notice && (
        <p className={notice.type === 'error' ? 'alert' : 'alert alert-success'} role="alert">{notice.text}</p>
      )}

      <div className="stat-grid">
        <StatCard label={t('admin.statDoctors')} value={doctors.length} />
        <StatCard label={t('admin.statPatients')} value={patients.length} />
        <StatCard label={t('admin.statAppointments')} value={appointments.length} />
        <StatCard label={t('admin.statClinics')} value={addresses.length} />
      </div>

      <div className="admin-grid">
        <CreateDoctorForm
          addresses={addresses}
          specialties={specialties}
          onCreate={(body) => run('POST', '/api/admin/doctors', body, 'admin.created')}
        />

        <div className="card">
          <SpecialtyManager
            specialties={specialties}
            onAdd={(name) => run('POST', '/api/specialties/create/', { name }, 'admin.specialtyAdded')}
            onRemove={(item) => {
              if (!window.confirm(t('admin.confirmRemoveSpecialty'))) return;
              run('DELETE', `/api/specialties/id/${item.id}`, undefined, 'admin.specialtyRemoved');
            }}
          />

          <h2>{t('admin.clinicsTitle')}</h2>
          {addresses.length ? (
            <ul className="chip-list">
              {addresses.map((item) => <li key={item.id}>{[item.street_address, item.city].filter(Boolean).join(', ')}</li>)}
            </ul>
          ) : <p className="muted">{t('admin.noClinics')}</p>}
        </div>
      </div>

      <h2 className="dash-heading">{t('admin.doctorsTitle')}</h2>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('admin.name')}</th>
              <th>{t('admin.email')}</th>
              <th>{t('admin.clinic')}</th>
              <th>{t('admin.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {doctors.length === 0 && <tr><td colSpan={4} className="empty-cell">{t('admin.noDoctors')}</td></tr>}
            {doctors.map((doctor) => (
              <DoctorRow
                key={doctor.id}
                doctor={doctor}
                onPassword={(password) => run('POST', `/api/admin/doctors/${doctor.id}/password`, { password }, 'admin.passwordUpdated')}
                onRemove={() => {
                  if (!window.confirm(t('admin.confirmRemove'))) return;
                  run('DELETE', `/api/admin/doctors/${doctor.id}`, undefined, 'admin.removed');
                }}
              />
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="dash-heading">{t('admin.patientsTitle')}</h2>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('admin.name')}</th>
              <th>{t('admin.email')}</th>
              <th>{t('admin.phone')}</th>
            </tr>
          </thead>
          <tbody>
            {patients.length === 0 && <tr><td colSpan={3} className="empty-cell">{t('admin.noPatients')}</td></tr>}
            {patients.map((patient) => (
              <tr key={patient.id}>
                <td>{patient.first_name} {patient.last_name}</td>
                <td>{patient.email}</td>
                <td>{patient.phone_number}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="dash-heading">{t('admin.appointmentsTitle')}</h2>
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>{t('dash.when')}</th>
              <th>{t('dash.doctor')}</th>
              <th>{t('dash.patient')}</th>
              <th>{t('dash.status')}</th>
            </tr>
          </thead>
          <tbody>
            {appointments.length === 0 && <tr><td colSpan={4} className="empty-cell">{t('admin.noAppointments')}</td></tr>}
            {appointments.map((appointment) => (
              <tr key={appointment.id}>
                <td>{new Date(appointment.appointment_datetime).toLocaleString()}</td>
                <td>#{appointment.doctor_id}</td>
                <td>#{appointment.patient_id}</td>
                <td>{appointment.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function StatCard({ label, value }) {
  return (
    <div className="stat-card">
      <span className="stat-value">{value}</span>
      <span>{label}</span>
    </div>
  );
}

function SpecialtyManager({ specialties, onAdd, onRemove }) {
  const { t } = useLanguage();
  const [name, setName] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    if (await onAdd(name.trim())) setName('');
  };

  return (
    <>
      <h2>{t('admin.specialtiesTitle')}</h2>
      {specialties.length ? (
        <ul className="chip-list">
          {specialties.map((item) => (
            <li key={item.id}>
              {item.name}{' '}
              <button type="button" className="chip-remove" aria-label={`${t('admin.remove')} ${item.name}`} onClick={() => onRemove(item)}>×</button>
            </li>
          ))}
        </ul>
      ) : <p className="muted">{t('admin.noSpecialties')}</p>}
      <form className="admin-inline" onSubmit={submit}>
        <input
          aria-label={t('admin.specialtyName')}
          placeholder={t('admin.specialtyName')}
          value={name}
          onChange={(event) => setName(event.target.value)}
          minLength={3}
          pattern="[a-zA-Z][a-zA-Z \-]*"
          required
        />
        <button type="submit" className="btn btn-sm btn-outline">{t('admin.addSpecialty')}</button>
      </form>
    </>
  );
}

function CreateDoctorForm({ addresses, specialties, onCreate }) {
  const { t } = useLanguage();
  const [form, setForm] = useState(EMPTY_DOCTOR);
  const [submitting, setSubmitting] = useState(false);

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    const body = { ...form, clinic_address_id: Number(form.clinic_address_id) };
    const ok = await onCreate(body);
    setSubmitting(false);
    if (ok) setForm(EMPTY_DOCTOR);
  };

  return (
    <form className="card booking-form" onSubmit={submit}>
      <h2>{t('admin.createTitle')}</h2>
      <p className="muted">{t('admin.createLead')}</p>
      <div className="form-row">
        <label>
          {t('admin.firstName')}
          <input name="first_name" value={form.first_name} onChange={update} minLength={3} required />
        </label>
        <label>
          {t('admin.lastName')}
          <input name="last_name" value={form.last_name} onChange={update} minLength={3} required />
        </label>
      </div>
      <div className="form-row">
        <label>
          {t('admin.email')}
          <input type="email" name="email" value={form.email} onChange={update} required />
        </label>
        <label>
          {t('admin.phone')}
          <input name="phone_number" value={form.phone_number} onChange={update} placeholder="+963 949273589" pattern="\+[1-9][\d\s-]{7,20}" required />
        </label>
      </div>
      <div className="form-row">
        <label>
          {t('admin.dob')}
          <input type="date" name="date_of_birth" value={form.date_of_birth} onChange={update} required />
        </label>
        <label>
          {t('login.password')}
          <input type="password" name="password" autoComplete="new-password" value={form.password} onChange={update} minLength={8} required />
        </label>
      </div>
      <div className="form-row">
        <label>
          {t('admin.clinic')}
          <select name="clinic_address_id" value={form.clinic_address_id} onChange={update} required>
            <option value="">{t('admin.chooseClinic')}</option>
            {addresses.map((item) => (
              <option key={item.id} value={item.id}>{[item.street_address, item.city].filter(Boolean).join(', ')}</option>
            ))}
          </select>
        </label>
        <label>
          {t('admin.specialty')}
          <input name="specialty" value={form.specialty} onChange={update} list="specialty-options" />
          <datalist id="specialty-options">
            {specialties.map((item) => <option key={item.id} value={item.name} />)}
          </datalist>
        </label>
      </div>
      <button type="submit" className="btn btn-gold" disabled={submitting}>
        {submitting ? t('admin.creating') : t('admin.create')}
      </button>
    </form>
  );
}

function DoctorRow({ doctor, onPassword, onRemove }) {
  const { t } = useLanguage();
  const [password, setPassword] = useState('');
  const clinic = doctor.Address ? [doctor.Address.street_address, doctor.Address.city].filter(Boolean).join(', ') : '';

  const submitPassword = async (event) => {
    event.preventDefault();
    if (await onPassword(password)) setPassword('');
  };

  return (
    <tr>
      <td>{doctor.first_name} {doctor.last_name}</td>
      <td>{doctor.email}</td>
      <td>{clinic}</td>
      <td className="admin-actions">
        <form className="admin-inline" onSubmit={submitPassword}>
          <input
            type="password"
            aria-label={t('admin.newPassword')}
            placeholder={t('admin.newPassword')}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            required
          />
          <button type="submit" className="btn btn-sm btn-outline">{t('admin.setPassword')}</button>
        </form>
        <button type="button" className="btn btn-sm btn-danger" onClick={onRemove}>{t('admin.remove')}</button>
      </td>
    </tr>
  );
}
