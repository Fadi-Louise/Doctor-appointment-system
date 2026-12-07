import { useState } from 'react';

// "Dr. First Last" in the current language
export function doctorName(doctor, lang) {
  return `${lang === 'ar' ? 'د. ' : 'Dr. '}${doctor.first_name} ${doctor.last_name}`;
}

// Shows the doctor's photo, or initials when there is no photo or it fails to load
export default function DoctorAvatar({ doctor, src, size = 'md' }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const initials = `${doctor.first_name?.[0] ?? ''}${doctor.last_name?.[0] ?? ''}`;

  if (src && failedSrc !== src) {
    return (
      <img
        className={`avatar avatar-${size}`}
        src={src}
        alt={`${doctor.first_name} ${doctor.last_name}`}
        onError={() => setFailedSrc(src)}
      />
    );
  }

  return (
    <div className={`avatar avatar-${size} avatar-initials`} aria-hidden="true">{initials}</div>
  );
}
