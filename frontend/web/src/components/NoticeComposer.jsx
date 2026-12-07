import { useEffect, useState } from 'react';
import { useLanguage } from '../i18n.jsx';
import { errorText, sendForm, useApi } from '../api.js';

// Lets the doctor edit the Arabic and English WhatsApp message, attach a picture, then opens WhatsApp with it.
// decision is 'accept' or 'decline' for a fresh decision, or undefined for a plain update message.
export default function NoticeComposer({ appointmentId, patientName, decision, onClose }) {
  const { t } = useLanguage();
  const gallery = useApi('/api/public/hospital-photos');
  const [draft, setDraft] = useState({ loading: true, ar: '', en: '', error: false });
  const [photoId, setPhotoId] = useState('');
  const [file, setFile] = useState(null);
  const [state, setState] = useState({ sending: false, error: '', result: null });

  useEffect(() => {
    let active = true;
    const query = decision ? `?decision=${decision}` : '';
    fetch(`/api/appointments/${appointmentId}/whatsapp-draft${query}`, { credentials: 'same-origin', headers: { Accept: 'application/json' } })
      .then((response) => {
        if (!response.ok) throw new Error('draft');
        return response.json();
      })
      .then((data) => active && setDraft({ loading: false, ar: data.ar, en: data.en, error: false }))
      .catch(() => active && setDraft({ loading: false, ar: '', en: '', error: true }));
    return () => {
      active = false;
    };
  }, [appointmentId, decision]);

  const submit = async (event) => {
    event.preventDefault();
    setState({ sending: true, error: '', result: null });
    const form = new FormData();
    form.append('message_ar', draft.ar);
    form.append('message_en', draft.en);
    if (file) form.append('image', file);
    else if (photoId) form.append('gallery_photo_id', photoId);
    const response = await sendForm('POST', `/api/appointments/${appointmentId}/whatsapp`, form);
    if (response.ok) setState({ sending: false, error: '', result: response.data });
    else setState({ sending: false, error: errorText(response.data, t('notice.error')), result: null });
  };

  const photos = gallery.data ?? [];

  return (
    <form className="card notice-composer" onSubmit={submit}>
      <div className="notice-head">
        <h3>{t('notice.title')} {patientName}</h3>
        <button type="button" className="btn btn-secondary btn-sm" onClick={onClose}>{t('notice.close')}</button>
      </div>
      <p className="muted small">{t('notice.lead')}</p>
      {draft.error && <p className="alert" role="alert">{t('notice.draftError')}</p>}
      <label>
        {t('notice.arabic')}
        <textarea dir="rtl" rows="3" maxLength="1000" value={draft.ar} onChange={(e) => setDraft({ ...draft, ar: e.target.value })} />
      </label>
      <label>
        {t('notice.english')}
        <textarea dir="ltr" rows="3" maxLength="1000" value={draft.en} onChange={(e) => setDraft({ ...draft, en: e.target.value })} />
      </label>

      <fieldset className="notice-image">
        <legend>{t('notice.image')}</legend>
        <label className="inline-option">
          <input type="radio" name={`img-${appointmentId}`} checked={!photoId && !file} onChange={() => { setPhotoId(''); setFile(null); }} />
          {t('notice.noImage')}
        </label>
        {photos.length > 0 && (
          <div className="notice-gallery">
            {photos.slice(0, 8).map((photo) => (
              <button
                type="button"
                key={photo.id}
                className={`notice-thumb${String(photo.id) === photoId && !file ? ' is-selected' : ''}`}
                aria-pressed={String(photo.id) === photoId && !file}
                onClick={() => { setPhotoId(String(photo.id)); setFile(null); }}
              >
                <img src={photo.url} alt={photo.caption || t('home.photoAlt')} />
              </button>
            ))}
          </div>
        )}
        <label>
          {t('notice.upload')}
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => { setFile(e.target.files?.[0] ?? null); setPhotoId(''); }} />
        </label>
      </fieldset>

      {state.error && <p className="alert" role="alert">{state.error}</p>}
      {state.result ? (
        <div className="notice-done" role="status">
          <p>{t('notice.ready')}</p>
          <a className="btn btn-primary" href={state.result.link} target="_blank" rel="noopener noreferrer">{t('notice.openWhatsapp')}</a>
        </div>
      ) : (
        <button type="submit" className="btn btn-primary" disabled={state.sending || draft.loading}>
          {state.sending ? t('booking.submitting') : t('notice.prepare')}
        </button>
      )}
    </form>
  );
}
