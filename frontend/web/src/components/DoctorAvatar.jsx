import { useState } from 'react';
import { useLanguage } from '../i18n.jsx';
import { personName } from '../localize.js';

// "Dr. First Last" in the current language, using the Arabic name when one is set
export function doctorName(doctor, lang) {
  return `${lang === 'ar' ? 'د. ' : 'Dr. '}${personName(doctor, lang)}`;
}

// Shows the doctor's photo, or initials when there is no photo or it fails to load
export default function DoctorAvatar({ doctor, src, size = 'md' }) {
  const { lang } = useLanguage();
  const [failedSrc, setFailedSrc] = useState(null);
  const name = personName(doctor, lang);
  const initials = name.split(' ').map((part) => part[0] ?? '').join('').slice(0, 2);

  if (src && failedSrc !== src) {
    return (
      <img
        className={`avatar avatar-${size}`}
        src={src}
        alt={name}
        onError={() => setFailedSrc(src)}
      />
    );
  }

  return (
    <div className={`avatar avatar-${size} avatar-initials`} aria-hidden="true">{initials}</div>
  );
}
