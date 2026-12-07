// Date and time without seconds, in the page language
export function formatDateTime(value, lang) {
  return new Date(value).toLocaleString(lang === 'ar' ? 'ar' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}
