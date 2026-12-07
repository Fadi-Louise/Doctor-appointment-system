import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../i18n.jsx';
import { errorText, sendForm, sendJson } from '../api.js';
import { PHOTO_ACCEPT, photoProblem } from '../photo.js';
import DoctorAvatar, { doctorName } from '../components/DoctorAvatar.jsx';

const DEGREES_MAX = 255;
const BIO_MAX = 2000;

const profileForm = (doctor) => ({
  degrees: doctor.degrees || '',
  bio: doctor.bio || '',
  degrees_ar: doctor.degrees_ar || '',
  bio_ar: doctor.bio_ar || '',
});

// Doctor-only profile: name (read-only), degrees and bio, and the public photo
export default function DoctorProfile({ doctorId }) {
  const { t, lang } = useLanguage();
  const fileInput = useRef(null);
  const [account, setAccount] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [form, setForm] = useState({ degrees: '', bio: '', degrees_ar: '', bio_ar: '' });
  const [profileFeedback, setProfileFeedback] = useState(null);
  const [saving, setSaving] = useState(false);
  const [photoUrl, setPhotoUrl] = useState(null);
  const [selected, setSelected] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [photoFeedback, setPhotoFeedback] = useState(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    let active = true;
    sendJson('GET', `/api/doctors/account/${doctorId}`).then((response) => {
      if (!active) return;
      if (!response.ok) {
        setLoadError(true);
        return;
      }
      const doctor = response.data;
      setAccount(doctor);
      setForm(profileForm(doctor));
      setPhotoUrl(doctor.photo_name ? `/api/public/doctors/${doctor.slug}/photo` : null);
    });
    return () => {
      active = false;
    };
  }, [doctorId]);

  useEffect(() => {
    if (!selected) {
      setPreviewUrl(null);
      return undefined;
    }
    const url = URL.createObjectURL(selected);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [selected]);

  if (loadError) return <p className="alert" role="alert">{t('profile.loadError')}</p>;
  if (!account) return <p className="muted">{t('profile.loading')}</p>;

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setProfileFeedback(null);
    const response = await sendJson('PUT', `/api/doctors/account/${doctorId}/profile`, {
      degrees: form.degrees.trim() || null,
      bio: form.bio.trim() || null,
      degrees_ar: form.degrees_ar.trim() || null,
      bio_ar: form.bio_ar.trim() || null,
    });
    setSaving(false);
    if (!response.ok) {
      setProfileFeedback({ type: 'error', text: errorText(response.data, t('profile.saveError')) });
      return;
    }
    setAccount({ ...account, ...response.data });
    setForm(profileForm(response.data));
    setProfileFeedback({ type: 'ok', text: t('profile.saved') });
  };

  const chooseFile = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    setPhotoFeedback(null);
    if (!file) return;
    const problem = photoProblem(file);
    if (problem) {
      setSelected(null);
      setPhotoFeedback({ type: 'error', text: t(problem) });
      return;
    }
    setSelected(file);
  };

  const uploadPhoto = async () => {
    if (!selected) return;
    setUploading(true);
    setPhotoFeedback(null);
    const body = new FormData();
    body.append('photo', selected);
    const response = await sendForm('POST', `/api/doctors/account/${doctorId}/photo`, body);
    setUploading(false);
    if (!response.ok) {
      setPhotoFeedback({ type: 'error', text: errorText(response.data, t('profile.photoError')) });
      return;
    }
    setPhotoUrl(`${response.data.photo_url}?v=${Date.now()}`);
    setSelected(null);
    setPhotoFeedback({ type: 'ok', text: t('profile.photoSaved') });
  };

  const bioCount = form.bio.length;
  const name = doctorName(account, lang);

  return (
    <div className="profile-layout">
      <section className="card profile-photo">
        <h2>{t('profile.photoTitle')}</h2>
        <div className="photo-preview">
          <DoctorAvatar doctor={account} src={previewUrl || photoUrl} size="xl" />
          {!previewUrl && !photoUrl && <span className="muted">{t('profile.noPhoto')}</span>}
          {previewUrl && <span className="muted">{t('profile.preview')}</span>}
        </div>
        <p className="muted small">{t('photo.hint')}</p>
        <input
          ref={fileInput}
          type="file"
          accept={PHOTO_ACCEPT}
          onChange={chooseFile}
          hidden
          aria-label={t('profile.choosePhoto')}
        />
        <div className="photo-actions">
          <button type="button" className="btn btn-secondary" onClick={() => fileInput.current?.click()} disabled={uploading}>
            {t('profile.choosePhoto')}
          </button>
          {selected && (
            <>
              <button type="button" className="btn btn-primary" onClick={uploadPhoto} disabled={uploading}>
                {uploading ? t('profile.uploading') : t('profile.uploadPhoto')}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => setSelected(null)} disabled={uploading}>
                {t('profile.cancelPhoto')}
              </button>
            </>
          )}
        </div>
        {photoFeedback && (
          <p className={photoFeedback.type === 'ok' ? 'alert alert-success' : 'alert'} role={photoFeedback.type === 'ok' ? 'status' : 'alert'}>
            {photoFeedback.text}
          </p>
        )}
      </section>

      <form className="card booking-form profile-form" onSubmit={saveProfile}>
        <h2>{t('profile.title')}</h2>
        <p className="muted">{t('profile.lead')}</p>
        <label>
          {t('profile.name')}
          <input value={name} readOnly disabled />
        </label>
        <label>
          {t('profile.degrees')}
          <input
            name="degrees"
            value={form.degrees}
            onChange={update}
            maxLength={DEGREES_MAX}
            placeholder={t('profile.degreesPlaceholder')}
          />
        </label>
        <label>
          {t('profile.bio')}
          <textarea
            name="bio"
            rows="5"
            value={form.bio}
            onChange={update}
            maxLength={BIO_MAX}
            placeholder={t('profile.bioPlaceholder')}
            aria-describedby="bio-count"
          />
          <span id="bio-count" className={`char-count ${bioCount >= BIO_MAX * 0.9 ? 'char-count-near' : ''}`}>
            {bioCount}/{BIO_MAX}
          </span>
        </label>
        <label>
          {t('profile.degreesAr')}
          <input name="degrees_ar" dir="rtl" value={form.degrees_ar} onChange={update} maxLength={DEGREES_MAX} />
        </label>
        <label>
          {t('profile.bioAr')}
          <textarea name="bio_ar" dir="rtl" rows="4" value={form.bio_ar} onChange={update} maxLength={BIO_MAX} />
        </label>
        {profileFeedback && (
          <p className={profileFeedback.type === 'ok' ? 'alert alert-success' : 'alert'} role={profileFeedback.type === 'ok' ? 'status' : 'alert'}>
            {profileFeedback.text}
          </p>
        )}
        <button type="submit" className="btn btn-primary" disabled={saving}>
          {saving ? t('profile.saving') : t('profile.save')}
        </button>
      </form>
    </div>
  );
}
