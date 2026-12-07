import { useLanguage } from '../i18n.jsx';

export const EMPTY_PATIENT = {
  first_name: '',
  last_name: '',
  email: '',
  phone_number: '',
  date_of_birth: '',
  reason: '',
};

// The patient's own details, shared by the visit and surgery booking forms
export default function PatientFields({ form, onChange }) {
  const { t } = useLanguage();
  return (
    <>
      <div className="form-row">
        <label>
          {t('booking.firstName')}
          <input name="first_name" value={form.first_name} onChange={onChange} required />
        </label>
        <label>
          {t('booking.lastName')}
          <input name="last_name" value={form.last_name} onChange={onChange} required />
        </label>
      </div>
      <label>
        {t('booking.email')}
        <input type="email" name="email" value={form.email} onChange={onChange} />
      </label>
      <label>
        {t('booking.phone')}
        <input type="tel" name="phone_number" placeholder="+963 *******" value={form.phone_number} onChange={onChange} required />
      </label>
      <div className="form-row">
        <label>
          {t('booking.dob')}
          <input type="date" name="date_of_birth" value={form.date_of_birth} onChange={onChange} required />
        </label>
      </div>
    </>
  );
}
