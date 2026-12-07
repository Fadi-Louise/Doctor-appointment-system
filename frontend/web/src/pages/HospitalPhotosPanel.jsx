import { useEffect, useState } from 'react';
import { useLanguage } from '../i18n.jsx';
import { errorText, sendForm, sendJson } from '../api.js';
import { PHOTO_ACCEPT, photoProblem } from '../photo.js';

// Admin panel to add and remove the photos shown in the home page gallery
export default function HospitalPhotosPanel() {
  const { t } = useLanguage();
  const [photos, setPhotos] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [file, setFile] = useState(null);
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState(null);

  const load = async () => {
    const response = await sendJson('GET', '/api/public/hospital-photos');
    if (response.ok) {
      setPhotos(response.data);
      setLoadError(false);
    } else {
      setLoadError(true);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const chooseFile = (event) => {
    const chosen = event.target.files?.[0];
    event.target.value = '';
    setNotice(null);
    if (!chosen) return;
    const problem = photoProblem(chosen);
    if (problem) {
      setFile(null);
      setNotice({ type: 'error', text: t(problem) });
      return;
    }
    setFile(chosen);
  };

  const upload = async (event) => {
    event.preventDefault();
    if (!file) {
      setNotice({ type: 'error', text: t('hospitalPhotos.noFile') });
      return;
    }
    setUploading(true);
    setNotice(null);
    const body = new FormData();
    body.append('photo', file);
    if (caption.trim()) body.append('caption', caption.trim());
    const response = await sendForm('POST', '/api/admin/hospital-photos', body);
    setUploading(false);
    if (!response.ok) {
      setNotice({ type: 'error', text: errorText(response.data, t('hospitalPhotos.uploadError')) });
      return;
    }
    setFile(null);
    setCaption('');
    setNotice({ type: 'success', text: t('hospitalPhotos.uploaded') });
    load();
  };

  const remove = async (photo) => {
    if (!window.confirm(t('hospitalPhotos.confirmDelete'))) return;
    setNotice(null);
    const response = await sendJson('DELETE', `/api/admin/hospital-photos/${photo.id}`);
    if (response.ok) {
      setNotice({ type: 'success', text: t('hospitalPhotos.deleted') });
      load();
    } else {
      setNotice({ type: 'error', text: errorText(response.data, t('admin.failed')) });
    }
  };

  return (
    <section className="card hospital-photos">
      <h2>{t('hospitalPhotos.title')}</h2>
      <p className="muted">{t('hospitalPhotos.lead')}</p>

      <form className="admin-upload" onSubmit={upload}>
        <div className="admin-upload-fields">
          <label>
            {t('hospitalPhotos.file')}
            <input type="file" accept={PHOTO_ACCEPT} onChange={chooseFile} />
            <span className="muted small">{file ? file.name : t('photo.hint')}</span>
          </label>
          <label>
            {t('hospitalPhotos.caption')}
            <input value={caption} maxLength={255} onChange={(event) => setCaption(event.target.value)} />
          </label>
        </div>
        <button type="submit" className="btn btn-primary" disabled={uploading}>
          {uploading ? t('hospitalPhotos.uploading') : t('hospitalPhotos.upload')}
        </button>
      </form>

      {notice && (
        <p className={notice.type === 'error' ? 'alert' : 'alert alert-success'} role={notice.type === 'error' ? 'alert' : 'status'}>
          {notice.text}
        </p>
      )}

      {loadError && <p className="alert" role="alert">{t('hospitalPhotos.loadError')}</p>}
      {!loadError && photos && photos.length === 0 && <p className="muted">{t('hospitalPhotos.empty')}</p>}

      {photos && photos.length > 0 && (
        <ul className="photo-grid">
          {photos.map((photo) => (
            <li key={photo.id} className="photo-tile">
              <img src={photo.url} alt={photo.caption || t('home.photoAlt')} loading="lazy" />
              <div className="photo-tile-body">
                <span className="small">{photo.caption || '—'}</span>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(photo)}>
                  {t('hospitalPhotos.delete')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
