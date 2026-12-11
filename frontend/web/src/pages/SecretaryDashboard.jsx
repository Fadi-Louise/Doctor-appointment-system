import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { errorText, sendJson, useApi } from '../api.js';
import { useLanguage } from '../i18n.jsx';
import { personName, specialtyName } from '../localize.js';

const EMPTY_FORM = {
  doctor_id: '',
  patient_id: '',
  first_name: '',
  last_name: '',
  email: '',
  phone_number: '',
  date_of_birth: '',
  type: 'consultation',
  surgery_type_id: '',
  appointment_datetime: '',
};

function localDateToday() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function clinicLabel(address) {
  return [address?.street_address, address?.city, address?.country].filter(Boolean).join(', ');
}

function displayDate(value, lang) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString(lang === 'ar' ? 'ar-SY' : 'en-US');
}

function AppointmentTimes({ doctor, date, value, onChange, t }) {
  const availability = useApi(`/api/public/doctors/${encodeURIComponent(doctor.slug)}/availability?date=${encodeURIComponent(date)}`);
  if (availability.loading) return <p className="muted">{t('secretary.loadingTimes')}</p>;
  if (availability.error) return <p className="alert" role="alert">{t('booking.availabilityError')}</p>;
  if (!availability.data?.scheduled) return <p className="muted">{t('secretary.closed')}</p>;

  const booked = availability.data.booked ?? [];
  const passed = availability.data.passed ?? [];
  const available = (availability.data.slots ?? []).filter((slot) => !booked.includes(slot) && !passed.includes(slot));

  return (
    <label>
      {t('secretary.visitTime')}
      <select value={value} onChange={(event) => onChange(event.target.value)} required>
        <option value="">{t('secretary.visitTime')}</option>
        {available.map((slot) => (
          <option key={slot} value={`${date}T${slot}:00`}>{slot}</option>
        ))}
      </select>
      {available.length === 0 && <span className="muted small">{t('secretary.noTimes')}</span>}
    </label>
  );
}

function BookingForm({ data, onBooked, setNotice }) {
  const { t, lang } = useLanguage();
  const [form, setForm] = useState(EMPTY_FORM);
  const [visitDate, setVisitDate] = useState(localDateToday);
  const [submitting, setSubmitting] = useState(false);
  const doctors = data.doctors ?? [];
  const patients = data.patients ?? [];
  const procedures = (data.surgeryTypes ?? []).filter((item) => {
    const doctor = doctors.find((entry) => String(entry.id) === form.doctor_id);
    return doctor?.specialty_ids?.includes(item.specialty_id);
  });
  const selectedDoctor = doctors.find((doctor) => String(doctor.id) === form.doctor_id);

  const update = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value, ...(name === 'doctor_id' ? { appointment_datetime: '', surgery_type_id: '' } : {}) }));
  };

  const updateType = (event) => {
    const type = event.target.value;
    setForm((current) => ({ ...current, type, surgery_type_id: '' }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setNotice(null);
    const response = await sendJson('POST', '/api/secretary/appointments', {
      doctor_id: form.doctor_id,
      patient_id: form.patient_id || null,
      patient: form.patient_id ? undefined : {
        first_name: form.first_name,
        last_name: form.last_name,
        email: form.email,
        phone_number: form.phone_number,
        date_of_birth: form.date_of_birth,
      },
      type: form.type,
      surgery_type_id: form.type === 'surgery' ? form.surgery_type_id : null,
      appointment_datetime: form.appointment_datetime,
    });
    setSubmitting(false);
    if (!response.ok) {
      setNotice({ type: 'error', text: errorText(response.data, t('secretary.bookingError')) });
      return;
    }

    setForm(EMPTY_FORM);
    setVisitDate(localDateToday());
    await onBooked();
  };

  return (
    <form className="card booking-form secretary-booking-form" onSubmit={submit}>
      <label>
        {t('secretary.doctor')}
        <select name="doctor_id" value={form.doctor_id} onChange={update} required>
          <option value="">{t('secretary.selectDoctor')}</option>
          {doctors.map((doctor) => (
            <option key={doctor.id} value={doctor.id}>{personName(doctor, lang)}</option>
          ))}
        </select>
      </label>

      <label>
        {t('secretary.type')}
        <select name="type" value={form.type} onChange={update}>
          <option value="consultation">{t('secretary.consultation')}</option>
          <option value="surgery">{t('secretary.surgery')}</option>
        </select>
      </label>

      {form.type === 'surgery' && (
        <label>
          {t('secretary.procedure')}
          <select name="surgery_type_id" value={form.surgery_type_id} onChange={update} required>
            <option value="">{t('secretary.selectProcedure')}</option>
            {procedures.map((procedure) => (
              <option key={procedure.id} value={procedure.id}>
                {lang === 'ar' ? procedure.name_ar : procedure.name_en}
                {' — '}
                {specialtyName(procedure.Specialty, lang)}
              </option>
            ))}
          </select>
          {selectedDoctor && procedures.length === 0 && <span className="muted small">{t('surgery.noSurgeon')}</span>}
        </label>
      )}

      <label>
        {t('secretary.patient')}
        <select name="patient_id" value={form.patient_id} onChange={update}>
          <option value="">{t('secretary.newPatient')}</option>
          {patients.map((patient) => (
            <option key={patient.id} value={patient.id}>
              {personName(patient, lang)} — {patient.phone_number}
            </option>
          ))}
        </select>
      </label>

      {!form.patient_id && (
        <>
          <label>
            {t('secretary.firstName')}
            <input name="first_name" autoComplete="given-name" value={form.first_name} onChange={update} required />
          </label>
          <label>
            {t('secretary.lastName')}
            <input name="last_name" autoComplete="family-name" value={form.last_name} onChange={update} required />
          </label>
          <label>
            {t('secretary.phone')}
            <input name="phone_number" type="tel" autoComplete="tel" value={form.phone_number} onChange={update} required />
          </label>
          <label>
            {t('secretary.email')}
            <input name="email" type="email" autoComplete="email" value={form.email} onChange={update} />
          </label>
          <label>
            {t('secretary.patientDob')}
            <input name="date_of_birth" type="date" value={form.date_of_birth} onChange={update} required />
          </label>
        </>
      )}

      <label>
        {t('secretary.visitDate')}
        <input
          type="date"
          min={localDateToday()}
          value={visitDate}
          onChange={(event) => {
            setVisitDate(event.target.value);
            setForm((current) => ({ ...current, appointment_datetime: '' }));
          }}
          required
        />
      </label>

      {selectedDoctor && visitDate ? (
        <AppointmentTimes
          key={`${selectedDoctor.id}-${visitDate}`}
          doctor={selectedDoctor}
          date={visitDate}
          value={form.appointment_datetime}
          onChange={(value) => setForm((current) => ({ ...current, appointment_datetime: value }))}
          t={t}
        />
      ) : (
        <p className="muted">{t('secretary.selectDateDoctor')}</p>
      )}

      <button type="submit" className="btn btn-primary" disabled={submitting || (form.type === 'surgery' && !form.surgery_type_id)}>
        {submitting ? t('secretary.booking') : t('secretary.book')}
      </button>
    </form>
  );
}

export default function SecretaryDashboard() {
  const { t, lang } = useLanguage();
  const [state, setState] = useState({ data: null, loading: true, denied: false, error: false });
  const [tab, setTab] = useState('appointments');
  const [statusFilter, setStatusFilter] = useState('');
  const [doctorFilter, setDoctorFilter] = useState('');
  const [clinicFilter, setClinicFilter] = useState('');
  const [search, setSearch] = useState('');
  const [notice, setNotice] = useState(null);
  const [actingId, setActingId] = useState(null);

  const load = useCallback(async () => {
    const response = await sendJson('GET', '/api/secretary/overview');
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

  const clinics = useMemo(() => {
    const unique = new Map();
    (state.data?.doctors ?? []).forEach((doctor) => {
      if (doctor.Address?.id) unique.set(doctor.Address.id, doctor.Address);
    });
    return [...unique.values()];
  }, [state.data]);

  const decide = async (appointment, decision) => {
    setActingId(appointment.id);
    setNotice(null);
    const response = await sendJson('PUT', `/api/secretary/appointments/${appointment.id}/decision`, { decision });
    setActingId(null);
    if (!response.ok) {
      setNotice({ type: 'error', text: errorText(response.data, t('dash.decisionFailed')) });
      return;
    }
    await load();
  };

  if (state.loading) return <section className="container section"><p className="lead">{t('secretary.loading')}</p></section>;
  if (state.denied) {
    return (
      <section className="container section narrow">
        <p className="alert" role="alert">{t('secretary.denied')}</p>
        <Link to="/login" className="btn btn-secondary">{t('nav.signIn')}</Link>
      </section>
    );
  }
  if (state.error || !state.data) {
    return <section className="container section"><p className="alert" role="alert">{t('secretary.loadError')}</p></section>;
  }

  const { doctors, patients, appointments } = state.data;
  const query = search.trim().toLocaleLowerCase();
  const visibleAppointments = appointments.filter((appointment) => {
    const patientName = personName(appointment.Patient, lang).toLocaleLowerCase();
    const patientPhone = String(appointment.Patient?.phone_number ?? '').toLocaleLowerCase();
    return (!statusFilter || appointment.status === statusFilter)
      && (!doctorFilter || String(appointment.doctor_id) === doctorFilter)
      && (!clinicFilter || String(appointment.Doctor?.clinic_address_id) === clinicFilter)
      && (!query || patientName.includes(query) || patientPhone.includes(query));
  });

  return (
    <section className="container section secretary-dashboard">
      <header className="page-header">
        <p className="eyebrow">{t('secretary.title')}</p>
        <h1>{t('secretary.title')}</h1>
        <p className="lead">{t('secretary.lead')}</p>
      </header>

      {notice && <p className={notice.type === 'error' ? 'alert' : 'alert alert-success'} role="alert">{notice.text}</p>}

      <div className="stat-grid">
        <div className="card stat-card"><span>{t('secretary.statDoctors')}</span><strong>{doctors.length}</strong></div>
        <div className="card stat-card"><span>{t('secretary.statPatients')}</span><strong>{patients.length}</strong></div>
        <div className="card stat-card"><span>{t('secretary.statAppointments')}</span><strong>{appointments.length}</strong></div>
      </div>

      <nav className="tabs" role="tablist" aria-label={t('secretary.title')}>
        {['appointments', 'booking'].map((name) => (
          <button type="button" role="tab" key={name} aria-selected={tab === name} className={tab === name ? 'is-active' : ''} onClick={() => setTab(name)}>
            {t(`secretary.tab${name === 'booking' ? 'Booking' : 'Appointments'}`)}
          </button>
        ))}
      </nav>

      {tab === 'booking' ? (
        <div className="secretary-booking-section">
          <h2 className="section-title">{t('secretary.tabBooking')}</h2>
          <BookingForm
            data={state.data}
            setNotice={setNotice}
            onBooked={async () => {
              setNotice({ type: 'success', text: t('secretary.booked') });
              setTab('appointments');
              await load();
            }}
          />
        </div>
      ) : (
        <>
          <div className="secretary-filters">
            <label>
              <span className="sr-only">{t('secretary.search')}</span>
              <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={t('secretary.search')} />
            </label>
            <label>
              <span className="sr-only">{t('secretary.doctor')}</span>
              <select value={doctorFilter} onChange={(event) => setDoctorFilter(event.target.value)}>
                <option value="">{t('secretary.filterDoctor')}</option>
                {doctors.map((doctor) => <option key={doctor.id} value={doctor.id}>{personName(doctor, lang)}</option>)}
              </select>
            </label>
            <label>
              <span className="sr-only">{t('secretary.clinic')}</span>
              <select value={clinicFilter} onChange={(event) => setClinicFilter(event.target.value)}>
                <option value="">{t('secretary.filterClinic')}</option>
                {clinics.map((clinic) => <option key={clinic.id} value={clinic.id}>{clinicLabel(clinic)}</option>)}
              </select>
            </label>
            <label>
              <span className="sr-only">{t('secretary.status')}</span>
              <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
                <option value="">{t('secretary.filterStatus')}</option>
                {['pending', 'scheduled', 'completed', 'canceled'].map((status) => <option key={status} value={status}>{t(`status.${status}`)}</option>)}
              </select>
            </label>
            <button type="button" className="btn btn-secondary btn-sm" onClick={load}>{t('secretary.refresh')}</button>
          </div>

          {visibleAppointments.length === 0 ? (
            <p className="muted">{t('secretary.noAppointments')}</p>
          ) : (
            <div className="table-scroll">
              <table className="secretary-appointments-table">
                <thead>
                  <tr>
                    <th>{t('secretary.when')}</th>
                    <th>{t('secretary.patient')}</th>
                    <th>{t('secretary.contact')}</th>
                    <th>{t('secretary.doctor')}</th>
                    <th>{t('secretary.clinic')}</th>
                    <th>{t('secretary.type')}</th>
                    <th>{t('secretary.status')}</th>
                    <th>{t('dash.actions')}</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleAppointments.map((appointment) => (
                    <tr key={appointment.id}>
                      <td>{displayDate(appointment.appointment_datetime, lang)}</td>
                      <td>
                        <strong>{personName(appointment.Patient, lang)}</strong>
                        <span className="small muted">{t('secretary.dob')}: {appointment.Patient?.date_of_birth || '—'}</span>
                      </td>
                      <td>
                        <a href={`tel:${appointment.Patient?.phone_number}`}>{appointment.Patient?.phone_number || '—'}</a>
                        {appointment.Patient?.email && <a href={`mailto:${appointment.Patient.email}`}>{appointment.Patient.email}</a>}
                      </td>
                      <td>{personName(appointment.Doctor, lang)}</td>
                      <td>{clinicLabel(appointment.Doctor?.Address) || '—'}</td>
                      <td>
                        {appointment.type === 'surgery'
                          ? (lang === 'ar' ? appointment.SurgeryType?.name_ar : appointment.SurgeryType?.name_en) || t('secretary.surgery')
                          : t('secretary.consultation')}
                      </td>
                      <td><span className={`status-badge status-${appointment.status}`}>{t(`status.${appointment.status}`)}</span></td>
                      <td className="secretary-row-actions">
                        {appointment.status === 'pending' ? (
                          <>
                            <button type="button" className="btn btn-primary btn-sm" disabled={actingId === appointment.id} onClick={() => decide(appointment, 'accept')}>{t('dash.accept')}</button>
                            <button type="button" className="btn btn-secondary btn-sm" disabled={actingId === appointment.id} onClick={() => decide(appointment, 'decline')}>{t('dash.decline')}</button>
                          </>
                        ) : <span className="muted">—</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  );
}
