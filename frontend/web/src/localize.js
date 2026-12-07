// Returns the Arabic value (`<key>_ar`) in Arabic mode when one exists, otherwise the base value
export function arabicOr(record, key, lang) {
  if (!record) return '';
  return (lang === 'ar' && record[`${key}_ar`]) || record[key] || '';
}

// "First Last" in the current language; falls back to the English name when no Arabic one is set
export function personName(person, lang) {
  if (!person) return '-';
  return `${arabicOr(person, 'first_name', lang)} ${arabicOr(person, 'last_name', lang)}`.trim();
}

// Specialty name in the current language
export function specialtyName(specialty, lang) {
  return arabicOr(specialty, 'name', lang);
}
