import { useEffect, useState } from 'react';
import { useLanguage } from '../i18n.jsx';

const ACCEPTED = '.jpg,.jpeg,.png,.webp,.pdf,.doc,.docx';

const formatSize = (bytes) => (bytes < 1024 * 1024
  ? `${Math.max(1, Math.round(bytes / 1024))} KB`
  : `${(bytes / (1024 * 1024)).toFixed(1)} MB`);

// Doctor-only panel for the medical files attached to one appointment
export default function RecordsPanel({ appointmentId }) {
  const { t, lang } = useLanguage();
  const [records, setRecords] = useState([]);
  const [error, setError] = useState(null);
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    const response = await fetch(`/api/records/appointment/${appointmentId}`, {
      headers: { Accept: 'application/json' },
      credentials: 'same-origin',
    });
    if (!response.ok) {
      setError(t('records.error'));
      return;
    }
    setRecords(await response.json());
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appointmentId]);

  const upload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setUploading(true);
    setError(null);
    const body = new FormData();
    body.append('file', file);
    const response = await fetch(`/api/records/appointment/${appointmentId}`, {
      method: 'POST',
      body,
      credentials: 'same-origin',
    });
    setUploading(false);

    if (!response.ok) {
      const data = await response.json().catch(() => ({}));
      setError(data.error || t('records.error'));
      return;
    }
    load();
  };

  const remove = async (id) => {
    const response = await fetch(`/api/records/${id}`, {
      method: 'DELETE',
      headers: { Accept: 'application/json' },
      credentials: 'same-origin',
    });
    if (response.ok) {
      load();
    } else {
      setError(t('records.error'));
    }
  };

  return (
    <section className="card records-panel">
      <h2 className="dash-heading">{t('records.title')}</h2>
      <p className="muted">{t('records.hint')}</p>

      <label className="upload-btn">
        {uploading ? t('records.uploading') : t('records.upload')}
        <input type="file" accept={ACCEPTED} onChange={upload} disabled={uploading} hidden />
      </label>

      {error && <p className="alert" role="alert">{error}</p>}

      {records.length === 0 ? (
        <p className="muted">{t('records.none')}</p>
      ) : (
        <ul className="record-list">
          {records.map((record) => (
            <li key={record.id} className="record-item">
              <span className="record-name">{record.original_name}</span>
              <span className="muted">
                {formatSize(record.size)} · {new Date(record.uploaded_at).toLocaleDateString(lang === 'ar' ? 'ar' : 'en-GB')}
              </span>
              <a className="btn btn-secondary btn-sm" href={`/api/records/${record.id}/download`}>{t('records.download')}</a>
              <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(record.id)}>
                {t('records.delete')}
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
