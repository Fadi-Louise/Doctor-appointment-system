import { useState } from 'react';
import { useLanguage } from '../i18n.jsx';
import { postJson } from '../api.js';

export default function ReviewForm({ patientId, doctorId }) {
  const { t } = useLanguage();
  const [rating, setRating] = useState('5');
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);
    const result = await postJson('/api/reviews/createReview', {
      patient_id: patientId,
      doctor_id: doctorId,
      rating: Number(rating),
      comment: comment.trim() || undefined,
    });
    setSaving(false);

    if (result.ok) {
      setComment('');
      setFeedback({ type: 'ok', text: t('review.saved') });
      return;
    }
    const message = result.data.error || result.data.message || result.data.errors?.[0]?.msg || t('review.error');
    setFeedback({ type: 'error', text: message });
  };

  return (
    <form className="booking-form" onSubmit={submit}>
      <h2 className="dash-heading">{t('review.title')}</h2>
      <label>
        {t('review.rating')}
        <select name="rating" value={rating} onChange={(event) => setRating(event.target.value)}>
          {[5, 4, 3, 2, 1].map((value) => <option key={value} value={value}>{value} / 5</option>)}
        </select>
      </label>
      <label>
        {t('review.comment')}
        <textarea name="comment" rows="3" value={comment} onChange={(event) => setComment(event.target.value)} />
      </label>
      {feedback && (
        <p className={feedback.type === 'ok' ? 'lead' : 'alert'} role={feedback.type === 'ok' ? 'status' : 'alert'}>
          {feedback.text}
        </p>
      )}
      <button type="submit" className="btn btn-gold" disabled={saving}>{t('review.submit')}</button>
    </form>
  );
}
