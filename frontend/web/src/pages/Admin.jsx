import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n.jsx';
import { errorText, sendJson } from '../api.js';
import { personName, specialtyName } from '../localize.js';
import PasswordInput from '../components/PasswordInput.jsx';

// 12 random letters and digits that always satisfy the password rule
function generatePassword() {
  const sets = ['ABCDEFGHJKLMNPQRSTUVWXYZ', 'abcdefghijkmnpqrstuvwxyz', '23456789'];
  const all = sets.join('');
  const pick = (chars) => chars[crypto.getRandomValues(new Uint32Array(1))[0] % chars.length];
  const result = [...sets.map(pick), ...Array.from({ length: 9 }, () => pick(all))];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = crypto.getRandomValues(new Uint32Array(1))[0] % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result.join('');
}
import HospitalPhotosPanel from './HospitalPhotosPanel.jsx';
import { AppointmentsPanel, LogsPanel, PatientsAdminPanel, SurgeriesAdminPanel } from './AdminPanels.jsx';

const ADMIN_TABS = ['doctors', 'secretaries', 'appointments', 'patients', 'surgeries', 'photos', 'logs'];

const EMPTY_DOCTOR = {
  first_name: '',
  last_name: '',
  first_name_ar: '',
  last_name_ar: '',
  email: '',
  username: '',
  phone_number: '',
  date_of_birth: '',
  password: '',
  clinic_address_id: '',
  specialty: '',
  specialty_ar: '',
};

export default function Admin() {
  const { t, lang } = useLanguage();
  const [state, setState] = useState({ data: null, loading: true, denied: false, error: false });
  const [notice, setNotice] = useState(null);
  const [tab, setTab] = useState('doctors');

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
    setNotice({ type: 'error', text: errorText(response.data, t('admin.failed')) });
    return false;
  };

  if (state.loading) return <section className="container section"><p className="lead">{t('admin.loading')}</p></section>;

  if (state.denied) {
    return (
      <section className="container section narrow">
        <p className="alert" role="alert">{t('admin.denied')}</p>
        <Link to="/login" className="btn btn-secondary">{t('nav.signIn')}</Link>
      </section>
    );
  }

  if (state.error || !state.data) {
    return <section className="container section"><p className="alert" role="alert">{t('admin.loadError')}</p></section>;
  }

  const { doctors, appointments, specialties, addresses, patients, surgeryTypes, secretaries } = state.data;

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

      <nav className="tabs no-print" role="tablist" aria-label={t('dash.sections')}>
        {ADMIN_TABS.map((name) => (
          <button type="button" role="tab" key={name} aria-selected={tab === name} className={tab === name ? 'is-active' : ''} onClick={() => setTab(name)}>
            {t(`admin.tab.${name}`)}
          </button>
        ))}
      </nav>

      {tab === 'doctors' && (
        <>
          <div className="admin-grid">
            <CreateDoctorForm
              addresses={addresses}
              specialties={specialties}
              onCreate={(body) => run('POST', '/api/admin/doctors', body, 'admin.created')}
            />

            <div className="card">
              <SpecialtyManager
                specialties={specialties}
                onAdd={(name, name_ar) => run('POST', '/api/specialties/create/', { name, name_ar }, 'admin.specialtyAdded')}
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
                  <th>{t('admin.username')}</th>
                  <th>{t('admin.email')}</th>
                  <th>{t('admin.clinic')}</th>
                  <th>{t('admin.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {doctors.length === 0 && <tr><td colSpan={5} className="empty-cell">{t('admin.noDoctors')}</td></tr>}
                {doctors.map((doctor) => (
                  <DoctorRow
                    key={doctor.id}
                    doctor={doctor}
                    addresses={addresses}
                    onSave={(body) => run('PUT', `/api/admin/doctors/${doctor.id}`, body, 'admin.saved')}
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
        </>
      )}

      {tab === 'secretaries' && (
        <SecretariesPanel
          secretaries={secretaries}
          onCreate={(body) => run('POST', '/api/admin/secretaries', body, 'admin.secretaryCreated')}
          onSave={(secretary, body) => run('PUT', `/api/admin/secretaries/${secretary.id}`, body, 'admin.secretarySaved')}
          onPassword={(secretary, password) => run('POST', `/api/admin/secretaries/${secretary.id}/password`, { password }, 'admin.secretaryPasswordUpdated')}
          onRemove={(secretary) => {
            if (!window.confirm(t('admin.secretaryRemoveConfirm'))) return;
            run('DELETE', `/api/admin/secretaries/${secretary.id}`, undefined, 'admin.secretaryRemoved');
          }}
        />
      )}

      {tab === 'appointments' && <AppointmentsPanel appointments={appointments} run={run} />}
      {tab === 'patients' && <PatientsAdminPanel patients={patients} run={run} />}
      {tab === 'surgeries' && <SurgeriesAdminPanel surgeryTypes={surgeryTypes} run={run} />}
      {tab === 'photos' && <HospitalPhotosPanel />}
      {tab === 'logs' && <LogsPanel />}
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
  const { t, lang } = useLanguage();
  const [name, setName] = useState('');
  const [nameAr, setNameAr] = useState('');

  const submit = async (event) => {
    event.preventDefault();
    if (await onAdd(name.trim(), nameAr.trim())) {
      setName('');
      setNameAr('');
    }
  };

  return (
    <>
      <h2>{t('admin.specialtiesTitle')}</h2>
      {specialties.length ? (
        <ul className="chip-list">
          {specialties.map((item) => (
            <li key={item.id}>
              {specialtyName(item, lang)}{' '}
              <button type="button" className="chip-remove" aria-label={`${t('admin.remove')} ${specialtyName(item, lang)}`} onClick={() => onRemove(item)}>×</button>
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
        <input
          dir="rtl"
          aria-label={t('admin.specialtyNameAr')}
          placeholder={t('admin.specialtyNameAr')}
          value={nameAr}
          onChange={(event) => setNameAr(event.target.value)}
        />
        <button type="submit" className="btn btn-sm btn-secondary">{t('admin.addSpecialty')}</button>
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
          {t('admin.firstNameAr')}
          <input name="first_name_ar" dir="rtl" value={form.first_name_ar} onChange={update} />
        </label>
        <label>
          {t('admin.lastNameAr')}
          <input name="last_name_ar" dir="rtl" value={form.last_name_ar} onChange={update} />
        </label>
      </div>
      <div className="form-row">
        <label>
          {t('admin.email')}
          <input type="email" name="email" value={form.email} onChange={update} required />
        </label>
        <label>
          {t('admin.username')}
          <input name="username" dir="ltr" autoCapitalize="none" value={form.username} onChange={update} placeholder="first.last" pattern="[A-Za-z0-9][A-Za-z0-9._\-]{2,39}" />
          <small className="muted">{t('admin.usernameHint')}</small>
        </label>
      </div>
      <div className="form-row">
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
          <PasswordInput name="password" autoComplete="new-password" value={form.password} onChange={update} minLength={8} required />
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
      <div className="form-row">
        <label>
          {t('admin.specialtyAr')}
          <input name="specialty_ar" dir="rtl" value={form.specialty_ar} onChange={update} />
        </label>
      </div>
      <button type="submit" className="btn btn-primary" disabled={submitting}>
        {submitting ? t('admin.creating') : t('admin.create')}
      </button>
    </form>
  );
}

function DoctorRow({ doctor, addresses, onSave, onPassword, onRemove }) {
  const { t, lang } = useLanguage();
  const [password, setPassword] = useState('');
  const [resetting, setResetting] = useState(false);
  const [edit, setEdit] = useState(null);
  const clinic = doctor.Address ? [doctor.Address.street_address, doctor.Address.city].filter(Boolean).join(', ') : '';

  const submitPassword = async (event) => {
    event.preventDefault();
    if (await onPassword(password)) {
      setPassword('');
      setResetting(false);
    }
  };

  const submitEdit = async (event) => {
    event.preventDefault();
    if (await onSave({ ...edit, clinic_address_id: Number(edit.clinic_address_id) })) setEdit(null);
  };

  if (edit) {
    const update = (event) => setEdit({ ...edit, [event.target.name]: event.target.value });
    return (
      <tr>
        <td colSpan={5}>
          <form className="admin-edit-row" onSubmit={submitEdit}>
            <input name="first_name" aria-label={t('admin.firstName')} value={edit.first_name} onChange={update} required />
            <input name="last_name" aria-label={t('admin.lastName')} value={edit.last_name} onChange={update} required />
            <input name="first_name_ar" dir="rtl" aria-label={t('admin.firstNameAr')} placeholder={t('admin.firstNameAr')} value={edit.first_name_ar} onChange={update} />
            <input name="last_name_ar" dir="rtl" aria-label={t('admin.lastNameAr')} placeholder={t('admin.lastNameAr')} value={edit.last_name_ar} onChange={update} />
            <input name="username" dir="ltr" autoCapitalize="none" aria-label={t('admin.username')} placeholder={t('admin.username')} value={edit.username} onChange={update} pattern="[A-Za-z0-9][A-Za-z0-9._\-]{2,39}" required />
            <input name="phone_number" aria-label={t('admin.phone')} value={edit.phone_number} onChange={update} dir="ltr" placeholder="+963 949273589" pattern="\+[1-9][\d\s-]{7,20}" required />
            <select name="clinic_address_id" aria-label={t('admin.clinic')} value={edit.clinic_address_id} onChange={update} required>
              {addresses.map((item) => (
                <option key={item.id} value={item.id}>{[item.street_address, item.city].filter(Boolean).join(', ')}</option>
              ))}
            </select>
            <button type="submit" className="btn btn-sm btn-primary">{t('admin.save')}</button>
            <button type="button" className="btn btn-sm btn-secondary" onClick={() => setEdit(null)}>{t('admin.cancel')}</button>
          </form>
        </td>
      </tr>
    );
  }

  function SecretariesPanel({ secretaries, onCreate, onSave, onPassword, onRemove }) {
    const { t, lang } = useLanguage();
    const [form, setForm] = useState({ first_name: '', last_name: '', username: '', password: '' });
    const [submitting, setSubmitting] = useState(false);

    const update = (event) => setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
    const submit = async (event) => {
      event.preventDefault();
      setSubmitting(true);
      if (await onCreate(form)) setForm({ first_name: '', last_name: '', username: '', password: '' });
      setSubmitting(false);
    };

    return (
      <>
        <form className="card booking-form admin-secretary-create" onSubmit={submit}>
          <h2>{t('admin.secretaryCreateTitle')}</h2>
          <p className="muted">{t('admin.secretaryLead')}</p>
          <div className="form-row">
            <label>
              {t('admin.firstName')}
              <input name="first_name" value={form.first_name} onChange={update} maxLength={200} required />
            </label>
            <label>
              {t('admin.lastName')}
              <input name="last_name" value={form.last_name} onChange={update} maxLength={200} required />
            </label>
          </div>
          <div className="form-row">
            <label>
              {t('admin.username')}
              <input
                name="username"
                dir="ltr"
                autoCapitalize="none"
                autoComplete="username"
                value={form.username}
                onChange={update}
                minLength={3}
                maxLength={40}
                pattern="[A-Za-z0-9][A-Za-z0-9._\-]{2,39}"
                required
              />
            </label>
            <label>
              {t('login.password')}
              <PasswordInput
                name="password"
                autoComplete="new-password"
                value={form.password}
                onChange={update}
                minLength={8}
                pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]{8,}"
                title={t('admin.passwordRules')}
                required
              />
            </label>
          </div>
          <small className="muted">{t('admin.passwordRules')} {t('admin.secretaryPasswordShare')}</small>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? t('admin.creating') : t('admin.secretaryCreate')}
          </button>
        </form>

        <h2 className="dash-heading">{t('admin.secretariesTitle')}</h2>
        {secretaries.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>{t('admin.name')}</th>
                  <th>{t('admin.username')}</th>
                  <th>{t('admin.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {secretaries.map((secretary) => (
                  <SecretaryRow
                    key={secretary.id}
                    secretary={secretary}
                    lang={lang}
                    onSave={(body) => onSave(secretary, body)}
                    onPassword={(password) => onPassword(secretary, password)}
                    onRemove={() => onRemove(secretary)}
                  />
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="muted">{t('admin.secretaryNoAccounts')}</p>}
      </>
    );
  }

  function SecretaryRow({ secretary, lang, onSave, onPassword, onRemove }) {
    const { t } = useLanguage();
    const [edit, setEdit] = useState(null);
    const [resetting, setResetting] = useState(false);
    const [password, setPassword] = useState('');
    const [saving, setSaving] = useState(false);

    const submitEdit = async (event) => {
      event.preventDefault();
      setSaving(true);
      if (await onSave(edit)) setEdit(null);
      setSaving(false);
    };

    const submitPassword = async (event) => {
      event.preventDefault();
      setSaving(true);
      if (await onPassword(password)) {
        setPassword('');
        setResetting(false);
      }
      setSaving(false);
    };

    if (edit) {
      const update = (event) => setEdit((current) => ({ ...current, [event.target.name]: event.target.value }));
      return (
        <tr>
          <td colSpan={3}>
            <form className="admin-edit-row" onSubmit={submitEdit}>
              <input name="first_name" aria-label={t('admin.firstName')} value={edit.first_name} onChange={update} maxLength={200} required />
              <input name="last_name" aria-label={t('admin.lastName')} value={edit.last_name} onChange={update} maxLength={200} required />
              <input name="username" dir="ltr" aria-label={t('admin.username')} value={edit.username} onChange={update} minLength={3} maxLength={40} pattern="[A-Za-z0-9][A-Za-z0-9._\-]{2,39}" required />
              <button type="submit" className="btn btn-sm btn-primary" disabled={saving}>{t('admin.save')}</button>
              <button type="button" className="btn btn-sm btn-secondary" onClick={() => setEdit(null)}>{t('admin.cancel')}</button>
            </form>
          </td>
        </tr>
      );
    }

    return (
      <>
        <tr>
          <td>{personName(secretary, lang)}</td>
          <td dir="ltr"><code>{secretary.username}</code></td>
          <td className="admin-actions">
            <button type="button" className="btn btn-sm btn-secondary" aria-expanded={resetting} onClick={() => setResetting((value) => !value)}>
              {t('admin.resetPassword')}
            </button>
            <button
              type="button"
              className="btn btn-sm btn-secondary"
              onClick={() => setEdit({ first_name: secretary.first_name, last_name: secretary.last_name, username: secretary.username })}
            >
              {t('admin.edit')}
            </button>
            <button type="button" className="btn btn-sm btn-danger" onClick={onRemove}>{t('admin.remove')}</button>
          </td>
        </tr>
        {resetting && (
          <tr>
            <td colSpan={3}>
              <form className="reset-panel" onSubmit={submitPassword}>
                <strong>{t('admin.secretaryResetFor')} {personName(secretary, lang)}</strong>
                <div className="reset-controls">
                  <PasswordInput
                    aria-label={t('admin.newPassword')}
                    placeholder={t('admin.newPassword')}
                    autoComplete="new-password"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    minLength={8}
                    pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]{8,}"
                    title={t('admin.passwordRules')}
                    required
                  />
                  <button type="button" className="btn btn-sm btn-secondary" onClick={() => setPassword(generatePassword())}>{t('admin.generate')}</button>
                  <button type="submit" className="btn btn-sm btn-primary" disabled={saving}>{t('admin.setPassword')}</button>
                  <button type="button" className="btn btn-sm btn-secondary" onClick={() => { setResetting(false); setPassword(''); }}>{t('admin.cancel')}</button>
                </div>
                <small className="muted">{t('admin.passwordRules')} {t('admin.secretaryPasswordShare')}</small>
              </form>
            </td>
          </tr>
        )}
      </>
    );
  }

  return (
    <>
      <tr>
        <td>{personName(doctor, lang)}</td>
        <td dir="ltr"><code>{doctor.username}</code></td>
        <td>{doctor.email}</td>
        <td>{clinic}</td>
        <td className="admin-actions">
          <button type="button" className="btn btn-sm btn-secondary" aria-expanded={resetting} onClick={() => setResetting((value) => !value)}>
            {t('admin.resetPassword')}
          </button>
          <button
            type="button"
            className="btn btn-sm btn-secondary"
            onClick={() => setEdit({
              first_name: doctor.first_name,
              last_name: doctor.last_name,
              first_name_ar: doctor.first_name_ar || '',
              last_name_ar: doctor.last_name_ar || '',
              username: doctor.username || '',
              phone_number: doctor.phone_number || '',
              clinic_address_id: doctor.clinic_address_id,
            })}
          >
            {t('admin.edit')}
          </button>
          <button type="button" className="btn btn-sm btn-danger" onClick={onRemove}>{t('admin.remove')}</button>
        </td>
      </tr>
      {resetting && (
        <tr>
          <td colSpan={5}>
            <form className="reset-panel" onSubmit={submitPassword}>
              <strong>{t('admin.resetFor')} {personName(doctor, lang)}</strong>
              <span>{t('admin.signInAs')} <code dir="ltr">{doctor.username}</code></span>
              <div className="reset-controls">
                <PasswordInput
                  aria-label={t('admin.newPassword')}
                  placeholder={t('admin.newPassword')}
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={8}
                  pattern="(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d]{8,}"
                  title={t('admin.passwordRules')}
                  required
                />
                <button type="button" className="btn btn-sm btn-secondary" onClick={() => setPassword(generatePassword())}>{t('admin.generate')}</button>
                <button type="submit" className="btn btn-sm btn-primary">{t('admin.setPassword')}</button>
                <button type="button" className="btn btn-sm btn-secondary" onClick={() => { setResetting(false); setPassword(''); }}>{t('admin.cancel')}</button>
              </div>
              <small className="muted">{t('admin.passwordRules')} {t('admin.passwordShare')}</small>
            </form>
          </td>
        </tr>
      )}
    </>
  );
}
